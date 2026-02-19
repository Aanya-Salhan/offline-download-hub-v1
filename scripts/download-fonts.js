/**
 * Downloads DM Serif Display and DM Sans fonts from Google Fonts
 * and saves them to /resources/fonts/ for offline use.
 *
 * Run once at build time: node scripts/download-fonts.js
 */
const https = require('https');
const fs = require('fs');
const path = require('path');

const FONTS_DIR = path.join(__dirname, '..', 'resources', 'fonts');
fs.mkdirSync(FONTS_DIR, { recursive: true });

const FONT_FILES = [
  {
    name: 'DMSerifDisplay-Regular.woff2',
    url: 'https://fonts.gstatic.com/s/dmserifdisplay/v15/-nFnOHM81r4j6k0gjALR8uVQeQ.woff2',
  },
  {
    name: 'DMSans-Regular.woff2',
    url: 'https://fonts.gstatic.com/s/dmsans/v15/rP2Hp2ywxg089UriCZa4ET-DAgn8.woff2',
  },
  {
    name: 'DMSans-Medium.woff2',
    url: 'https://fonts.gstatic.com/s/dmsans/v15/rP2Cp2ywxg089UriAQCrOjZg4Lw.woff2',
  },
  {
    name: 'DMSans-SemiBold.woff2',
    url: 'https://fonts.gstatic.com/s/dmsans/v15/rP2Cp2ywxg089UriAQCXOjZg4Lw.woff2',
  },
  {
    name: 'DMSans-Light.woff2',
    url: 'https://fonts.gstatic.com/s/dmsans/v15/rP2Cp2ywxg089UriAQDhOjZg4Lw.woff2',
  },
];

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) {
      console.log(`  Already exists: ${path.basename(dest)}`);
      return resolve();
    }
    const file = fs.createWriteStream(dest);
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close();
        fs.unlink(dest, () => {});
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject);
      }
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  console.log('Downloading fonts to resources/fonts/...\n');
  for (const font of FONT_FILES) {
    const dest = path.join(FONTS_DIR, font.name);
    process.stdout.write(`  Downloading ${font.name}... `);
    try {
      await downloadFile(font.url, dest);
      console.log('✓');
    } catch (err) {
      console.log(`✗ (${err.message})`);
    }
  }
  console.log('\nDone! Fonts saved to resources/fonts/');
}

main();
