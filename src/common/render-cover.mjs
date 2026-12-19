import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser, newViewportPage } from './browser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '..');

const filmId = process.argv.slice(2).find((a) => !a.startsWith('-')) || '';
if (!filmId) {
  console.error('Usage: node src/common/render-cover.mjs <film-id>');
  process.exit(1);
}
const filmDir = path.join(SRC_DIR, filmId);
const coverHtml = path.join(filmDir, 'cover.html');
if (!fs.existsSync(coverHtml)) {
  console.error(`cover.html not found for "${filmId}" in ${filmDir}`);
  process.exit(1);
}
const COVER_URL = pathToFileURL(coverHtml).href;
const OUT_FILE = path.join(filmDir, 'cover.png');

const browser = await launchBrowser();

try {
  const page = await newViewportPage(browser);
  await page.goto(COVER_URL, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT_FILE, type: 'png' });
  console.log('Wrote', path.relative(process.cwd(), OUT_FILE));
} finally {
  await browser.close();
}
