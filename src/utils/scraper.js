const fetch = require('node-fetch');
const { Readability } = require('@mozilla/readability');
const { JSDOM } = require('jsdom');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');

async function fetchArticleMeta(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      timeout: 10000,
    });
    const html = await res.text();
    const dom = new JSDOM(html, { url });
    const title = dom.window.document.querySelector('title')?.textContent?.trim() || new URL(url).hostname;
    return { title, type: 'article' };
  } catch {
    return { title: new URL(url).hostname, type: 'article' };
  }
}

async function downloadThumbnail(imageUrl, destPath) {
  return new Promise((resolve) => {
    const proto = imageUrl.startsWith('https') ? https : http;
    const file = fs.createWriteStream(destPath);
    proto.get(imageUrl, (res) => {
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(destPath); });
    }).on('error', () => { fs.unlink(destPath, () => {}); resolve(null); });
  });
}

async function scrapeArticle({ url, title, folderId, tags, appDataPath, db, event }) {
  const articlesDir = path.join(appDataPath, 'articles');
  const thumbsDir = path.join(appDataPath, 'thumbnails');
  const safeTitle = (title || 'article').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  const timestamp = Date.now();
  const articleId = `${safeTitle}_${timestamp}`;
  const articlePath = path.join(articlesDir, `${articleId}.html`);

  const sendProgress = (msg) => {
    if (event && event.sender) {
      event.sender.send('save:progress', { message: msg });
    }
  };

  sendProgress('Fetching article...');

  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    timeout: 15000,
  });
  const html = await res.text();

  sendProgress('Parsing article...');
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document);
  const article = reader.parse();

  if (!article) throw new Error('Could not parse article content');

  const resolvedTitle = title || article.title || new URL(url).hostname;
  const domain = new URL(url).hostname;
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // Build a clean HTML document for storage
  const cleanHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="x-source-url" content="${escapeHtml(url)}">
  <meta name="x-domain" content="${escapeHtml(domain)}">
  <meta name="x-saved-date" content="${escapeHtml(dateStr)}">
  <title>${escapeHtml(resolvedTitle)}</title>
</head>
<body>
  <article>
    ${article.content}
  </article>
</body>
</html>`;

  fs.writeFileSync(articlePath, cleanHtml, 'utf-8');

  sendProgress('Saving thumbnail...');

  // Try to get OG image
  let thumbPath = null;
  try {
    const ogImage = dom.window.document.querySelector('meta[property="og:image"]')?.getAttribute('content');
    if (ogImage) {
      const thumbFile = path.join(thumbsDir, `${articleId}.jpg`);
      const result = await downloadThumbnail(ogImage, thumbFile);
      if (result) thumbPath = result;
    }
  } catch {
    // thumbnail is optional
  }

  sendProgress('Saving to library...');
  const stmt = db.prepare(`
    INSERT INTO items (type, url, title, folder_id, tags, thumbnail_path, content_path, transcript, progress, created_at)
    VALUES ('article', ?, ?, ?, ?, ?, ?, '[]', 0, datetime('now'))
  `);
  const result = stmt.run(
    url,
    resolvedTitle,
    folderId || null,
    tags || '',
    thumbPath,
    articlePath,
  );

  return db.prepare('SELECT items.*, folders.name as folder_name FROM items LEFT JOIN folders ON items.folder_id = folders.id WHERE items.id = ?').get(result.lastInsertRowid);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { scrapeArticle, fetchArticleMeta };
