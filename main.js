const { app, BrowserWindow, ipcMain, clipboard, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let db;

function getAppDataPath() {
  return path.join(app.getPath('userData'), 'DeepLib');
}

function ensureDirectories() {
  const base = getAppDataPath();
  ['thumbnails', 'videos', 'articles'].forEach(dir => {
    fs.mkdirSync(path.join(base, dir), { recursive: true });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0f0f0f',
    frame: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false, // allow local file loading
    },
    titleBarStyle: 'default',
    title: 'DeepLib',
  });

  const indexPath = path.join(__dirname, 'public', 'index.html');
  mainWindow.loadFile(indexPath);

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  ensureDirectories();

  // Initialize database
  const { initDatabase } = require('./src/db/database');
  db = initDatabase(getAppDataPath());

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ─── IPC Handlers ─────────────────────────────────────────────────────────────

// Folders
ipcMain.handle('db:getFolders', () => {
  return db.prepare('SELECT *, (SELECT COUNT(*) FROM items WHERE folder_id = folders.id) as item_count FROM folders ORDER BY name').all();
});

ipcMain.handle('db:createFolder', (_, name) => {
  const stmt = db.prepare('INSERT INTO folders (name, created_at) VALUES (?, datetime("now"))');
  const result = stmt.run(name);
  return db.prepare('SELECT * FROM folders WHERE id = ?').get(result.lastInsertRowid);
});

ipcMain.handle('db:deleteFolder', (_, id) => {
  db.prepare('DELETE FROM items WHERE folder_id = ?').run(id);
  db.prepare('DELETE FROM folders WHERE id = ?').run(id);
  return true;
});

ipcMain.handle('db:renameFolder', (_, { id, name }) => {
  db.prepare('UPDATE folders SET name = ? WHERE id = ?').run(name, id);
  return db.prepare('SELECT * FROM folders WHERE id = ?').get(id);
});

// Items
ipcMain.handle('db:getItems', (_, { folderId, type, search } = {}) => {
  let query = 'SELECT items.*, folders.name as folder_name FROM items LEFT JOIN folders ON items.folder_id = folders.id WHERE 1=1';
  const params = [];
  if (folderId) { query += ' AND items.folder_id = ?'; params.push(folderId); }
  if (type && type !== 'all') { query += ' AND items.type = ?'; params.push(type); }
  if (search) {
    query += ' AND (items.title LIKE ? OR items.tags LIKE ? OR items.transcript LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  query += ' ORDER BY items.created_at DESC';
  return db.prepare(query).all(...params);
});

ipcMain.handle('db:getItem', (_, id) => {
  return db.prepare('SELECT items.*, folders.name as folder_name FROM items LEFT JOIN folders ON items.folder_id = folders.id WHERE items.id = ?').get(id);
});

ipcMain.handle('db:getRecentItems', () => {
  const inProgress = db.prepare(`
    SELECT items.*, folders.name as folder_name FROM items
    LEFT JOIN folders ON items.folder_id = folders.id
    WHERE items.progress > 0 AND items.progress < 1
    ORDER BY items.created_at DESC LIMIT 10
  `).all();
  const recent = db.prepare(`
    SELECT items.*, folders.name as folder_name FROM items
    LEFT JOIN folders ON items.folder_id = folders.id
    ORDER BY items.created_at DESC LIMIT 20
  `).all();
  return { inProgress, recent };
});

ipcMain.handle('db:updateProgress', (_, { id, progress }) => {
  db.prepare('UPDATE items SET progress = ? WHERE id = ?').run(progress, id);
  return true;
});

ipcMain.handle('db:deleteItem', (_, id) => {
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  if (item) {
    if (item.content_path && fs.existsSync(item.content_path)) fs.unlinkSync(item.content_path);
    if (item.thumbnail_path && fs.existsSync(item.thumbnail_path)) fs.unlinkSync(item.thumbnail_path);
    db.prepare('DELETE FROM highlights WHERE item_id = ?').run(id);
    db.prepare('DELETE FROM items WHERE id = ?').run(id);
  }
  return true;
});

// Save content (article or video)
ipcMain.handle('content:save', async (event, { url, title, folderId, tags }) => {
  const isYouTube = /youtube\.com|youtu\.be/.test(url);
  const appDataPath = getAppDataPath();

  if (isYouTube) {
    const { downloadVideo } = require('./src/utils/downloader');
    return downloadVideo({ url, title, folderId, tags, appDataPath, db, event });
  } else {
    const { scrapeArticle } = require('./src/utils/scraper');
    return scrapeArticle({ url, title, folderId, tags, appDataPath, db, event });
  }
});

ipcMain.handle('content:fetchMeta', async (_, url) => {
  const isYouTube = /youtube\.com|youtu\.be/.test(url);
  if (isYouTube) {
    const { fetchYouTubeMeta } = require('./src/utils/downloader');
    return fetchYouTubeMeta(url);
  } else {
    const { fetchArticleMeta } = require('./src/utils/scraper');
    return fetchArticleMeta(url);
  }
});

// Highlights
ipcMain.handle('db:getHighlights', (_, itemId) => {
  return db.prepare('SELECT * FROM highlights WHERE item_id = ? ORDER BY created_at ASC').all(itemId);
});

ipcMain.handle('db:addHighlight', (_, highlight) => {
  const stmt = db.prepare(`
    INSERT INTO highlights (item_id, type, text, colour, timestamp_seconds, char_offset_start, char_offset_end, created_at)
    VALUES (@item_id, @type, @text, @colour, @timestamp_seconds, @char_offset_start, @char_offset_end, datetime("now"))
  `);
  const result = stmt.run(highlight);
  return db.prepare('SELECT * FROM highlights WHERE id = ?').get(result.lastInsertRowid);
});

ipcMain.handle('db:deleteHighlight', (_, id) => {
  db.prepare('DELETE FROM highlights WHERE id = ?').run(id);
  return true;
});

// Clipboard
ipcMain.handle('clipboard:write', (_, text) => {
  clipboard.writeText(text);
  return true;
});

// Read local file as data URL for video playback
ipcMain.handle('file:readAsDataUrl', (_, filePath) => {
  if (!fs.existsSync(filePath)) return null;
  const ext = path.extname(filePath).slice(1) || 'mp4';
  const mimeTypes = { mp4: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska' };
  const mime = mimeTypes[ext] || 'video/mp4';
  const data = fs.readFileSync(filePath);
  return `data:${mime};base64,${data.toString('base64')}`;
});

ipcMain.handle('file:readText', (_, filePath) => {
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, 'utf-8');
});

ipcMain.handle('file:exists', (_, filePath) => {
  return fs.existsSync(filePath);
});
