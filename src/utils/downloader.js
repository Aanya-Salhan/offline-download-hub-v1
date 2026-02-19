const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

function getYtDlpPath() {
  // In packaged app, yt-dlp is in resources
  if (process.resourcesPath) {
    const packed = path.join(process.resourcesPath, 'yt-dlp.exe');
    if (fs.existsSync(packed)) return packed;
  }
  // In development, look in /resources
  return path.join(__dirname, '..', '..', 'resources', 'yt-dlp.exe');
}

function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    const ytdlp = getYtDlpPath();
    const proc = spawn(ytdlp, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr || `yt-dlp exited with code ${code}`));
    });
    proc.on('error', reject);
  });
}

async function fetchYouTubeMeta(url) {
  try {
    const json = await runYtDlp(['--dump-json', '--no-playlist', url]);
    const meta = JSON.parse(json.trim());
    return {
      title: meta.title || 'Untitled',
      thumbnail: meta.thumbnail || null,
      type: 'video',
    };
  } catch {
    return { title: 'YouTube Video', thumbnail: null, type: 'video' };
  }
}

async function downloadVideo({ url, title, folderId, tags, appDataPath, db, event }) {
  const videosDir = path.join(appDataPath, 'videos');
  const thumbsDir = path.join(appDataPath, 'thumbnails');
  const safeTitle = title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  const timestamp = Date.now();
  const videoId = `${safeTitle}_${timestamp}`;
  const videoPath = path.join(videosDir, `${videoId}.mp4`);
  const thumbPath = path.join(thumbsDir, `${videoId}.jpg`);
  const transcriptBase = path.join(videosDir, videoId);

  // Notify progress
  const sendProgress = (msg) => {
    if (event && event.sender) {
      event.sender.send('save:progress', { message: msg });
    }
  };

  sendProgress('Downloading video...');

  // Download video as mp4
  await runYtDlp([
    '--no-playlist',
    '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
    '--merge-output-format', 'mp4',
    '-o', videoPath,
    url,
  ]);

  sendProgress('Downloading thumbnail...');
  // Download thumbnail
  try {
    await runYtDlp([
      '--no-playlist',
      '--write-thumbnail',
      '--convert-thumbnails', 'jpg',
      '--skip-download',
      '-o', path.join(thumbsDir, `${videoId}`),
      url,
    ]);
  } catch {
    // thumbnail is optional
  }

  sendProgress('Downloading transcript...');
  // Download transcript (auto-subs)
  let transcript = [];
  try {
    await runYtDlp([
      '--no-playlist',
      '--write-auto-sub',
      '--sub-format', 'json3',
      '--skip-download',
      '-o', transcriptBase,
      url,
    ]);

    // Find the subtitle file
    const files = fs.readdirSync(videosDir);
    const subFile = files.find(f => f.startsWith(videoId) && (f.endsWith('.json3') || f.endsWith('.vtt') || f.endsWith('.srt')));
    if (subFile) {
      transcript = parseTranscript(path.join(videosDir, subFile));
      // clean up subtitle file
      fs.unlinkSync(path.join(videosDir, subFile));
    }
  } catch {
    // transcript is optional
  }

  // Find thumbnail file
  let actualThumbPath = null;
  if (fs.existsSync(thumbPath)) {
    actualThumbPath = thumbPath;
  } else {
    const files = fs.readdirSync(thumbsDir);
    const tf = files.find(f => f.startsWith(videoId));
    if (tf) actualThumbPath = path.join(thumbsDir, tf);
  }

  sendProgress('Saving to library...');
  const stmt = db.prepare(`
    INSERT INTO items (type, url, title, folder_id, tags, thumbnail_path, content_path, transcript, progress, created_at)
    VALUES ('video', ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))
  `);
  const result = stmt.run(
    url,
    title,
    folderId || null,
    tags || '',
    actualThumbPath || null,
    videoPath,
    JSON.stringify(transcript),
  );

  return db.prepare('SELECT items.*, folders.name as folder_name FROM items LEFT JOIN folders ON items.folder_id = folders.id WHERE items.id = ?').get(result.lastInsertRowid);
}

function parseTranscript(filePath) {
  const ext = path.extname(filePath);
  const content = fs.readFileSync(filePath, 'utf-8');

  if (ext === '.json3') {
    return parseJson3Transcript(content);
  } else if (ext === '.vtt') {
    return parseVttTranscript(content);
  } else if (ext === '.srt') {
    return parseSrtTranscript(content);
  }
  return [];
}

function parseJson3Transcript(json) {
  try {
    const data = JSON.parse(json);
    const events = data.events || [];
    const lines = [];
    for (const event of events) {
      if (!event.segs) continue;
      const text = event.segs.map(s => s.utf8 || '').join('').trim();
      if (!text || text === '\n') continue;
      lines.push({
        timestamp_seconds: (event.tStartMs || 0) / 1000,
        text: text,
      });
    }
    return lines;
  } catch {
    return [];
  }
}

function parseVttTranscript(vtt) {
  const lines = [];
  const blocks = vtt.split('\n\n');
  for (const block of blocks) {
    const bLines = block.trim().split('\n');
    const timeLine = bLines.find(l => l.includes('-->'));
    if (!timeLine) continue;
    const timeMatch = timeLine.match(/(\d+):(\d+):(\d+)\.(\d+)/);
    if (!timeMatch) continue;
    const seconds = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]);
    const textLines = bLines.filter(l => !l.includes('-->') && !l.match(/^\d+$/) && l.trim());
    const text = textLines.join(' ').replace(/<[^>]+>/g, '').trim();
    if (text) lines.push({ timestamp_seconds: seconds, text });
  }
  return lines;
}

function parseSrtTranscript(srt) {
  const lines = [];
  const blocks = srt.split('\n\n');
  for (const block of blocks) {
    const bLines = block.trim().split('\n');
    if (bLines.length < 2) continue;
    const timeLine = bLines.find(l => l.includes('-->'));
    if (!timeLine) continue;
    const timeMatch = timeLine.match(/(\d+):(\d+):(\d+),(\d+)/);
    if (!timeMatch) continue;
    const seconds = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]);
    const textLines = bLines.filter(l => !l.includes('-->') && !l.match(/^\d+$/) && l.trim());
    const text = textLines.join(' ').trim();
    if (text) lines.push({ timestamp_seconds: seconds, text });
  }
  return lines;
}

module.exports = { downloadVideo, fetchYouTubeMeta };
