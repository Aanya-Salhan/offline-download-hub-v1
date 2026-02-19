# DeepLib

**Offline Reading & Watching Desktop App** — save YouTube videos and articles to a personal offline library, organized by topic folders.

Built with Electron + React.

---

## Features

- **Save YouTube videos** — downloads MP4 + transcript via yt-dlp
- **Save articles** — scrapes and stores clean reader-mode HTML via Mozilla Readability
- **Offline playback** — HTML5 video player with synced transcript panel
- **Highlighting** — highlight article text or transcript lines, saved to SQLite
- **Highlights view** — see all highlights per item, copy as Obsidian-ready markdown
- **Folders** — organize content by topic
- **Search** — full-text search across titles, tags, and content

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Download fonts (run once)

```bash
npm run download-fonts
```

### 3. Add yt-dlp

Download [yt-dlp.exe](https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe) and place it at `resources/yt-dlp.exe`.

### 4. Start development

```bash
npm start
```

This runs webpack in watch mode and starts Electron.

### 5. Build for distribution

```bash
npm run build
```

---

## Tech Stack

| | |
|---|---|
| Framework | Electron 29 |
| Frontend | React 18 + Tailwind CSS |
| Database | SQLite via better-sqlite3 |
| Video | yt-dlp (bundled binary) |
| Articles | Mozilla Readability + node-fetch |
| Fonts | DM Serif Display + DM Sans (bundled locally) |

---

## Project Structure

```
deeplib/
  main.js              # Electron main process + IPC handlers
  preload.js           # Context bridge (exposes API to renderer)
  src/
    App.jsx            # Root component + navigation state
    index.jsx          # React entry point
    styles/globals.css # Global CSS + font faces + utility classes
    components/
      Sidebar.jsx
      Dashboard.jsx
      FolderView.jsx
      SaveModal.jsx
      ArticleReader.jsx
      VideoPlayer.jsx
      TranscriptPanel.jsx
      HighlightsView.jsx
      ContentCard.jsx
      SearchBar.jsx
      HighlightPopup.jsx
    db/
      database.js      # SQLite schema init
    utils/
      downloader.js    # yt-dlp wrapper
      scraper.js       # Readability article scraper
      clipboardExport.js
  resources/
    yt-dlp.exe         # (add manually — not in git)
    fonts/             # DM Serif Display + DM Sans (run download-fonts script)
  public/
    index.html
  scripts/
    download-fonts.js  # Downloads font files from Google Fonts
```

---

## Data Storage

All content is saved to `%APPDATA%\DeepLib\`:
- `deeplib.db` — SQLite database
- `videos/` — downloaded MP4 files
- `articles/` — scraped HTML files
- `thumbnails/` — cached thumbnail images
