const path = require('path');
const Database = require('better-sqlite3');

let db;

function initDatabase(appDataPath) {
  const dbPath = path.join(appDataPath, 'deeplib.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  createSchema();
  return db;
}

function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('article', 'video')),
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      folder_id INTEGER REFERENCES folders(id) ON DELETE SET NULL,
      tags TEXT DEFAULT '',
      thumbnail_path TEXT,
      content_path TEXT,
      transcript TEXT DEFAULT '[]',
      progress REAL DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS highlights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('article', 'transcript')),
      text TEXT NOT NULL,
      colour TEXT NOT NULL DEFAULT '#f5c842',
      timestamp_seconds REAL,
      char_offset_start INTEGER,
      char_offset_end INTEGER,
      created_at DATETIME DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_items_folder ON items(folder_id);
    CREATE INDEX IF NOT EXISTS idx_highlights_item ON highlights(item_id);
  `);
}

module.exports = { initDatabase };
