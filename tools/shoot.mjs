// Takes the entry's screenshots from the running site with headless Chromium, then re-encodes
// them as JPEG so each stays inside the entry's 256 KiB / 1280 px limits.
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const CHROME = process.env.CHROME || '/data/data/com.termux/files/usr/bin/chromium-browser';
const BASE = process.env.BASE || 'http://localhost:8080';
const DEAL = process.env.DEAL || '0';
const outDir = resolve(process.argv[2] || 'screenshots');
const tmp = resolve('shots_tmp');

mkdirSync(outDir, { recursive: true });
mkdirSync(tmp, { recursive: true });

const views = [
  { name: '1-docket', url: '/', width: 1280, height: 900 },
  { name: '2-filtered', url: '/#cat=TV%20%26%20Audio&min=30&sort=discount', width: 1280, height: 900 },
  { name: '3-evidence', url: '/#deal=' + DEAL, width: 1280, height: 900 },
  { name: '4-phone', url: '/', width: 390, height: 844 },
];

for (const view of views) {
  const png = resolve(tmp, view.name + '.png');
  const run = spawnSync(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--virtual-time-budget=4000',
    '--window-size=' + view.width + ',' + view.height, '--screenshot=' + png,
    BASE + view.url,
  ], { encoding: 'utf8' });
  if (!statSync(png, { throwIfNoEntry: false })) {
    console.error(view.name, 'no screenshot', (run.stderr || '').slice(-300));
    continue;
  }

  const jpg = resolve(outDir, view.name + '.jpg');
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', '-vf', "scale='min(1280,iw)':-2", jpg], { encoding: 'utf8' });
  if (ff.status !== 0) console.error(view.name, 'ffmpeg', (ff.stderr || '').slice(-300));
  const size = statSync(jpg).size;
  console.log(view.name, view.width + 'x' + view.height, (size / 1024).toFixed(0) + ' KiB', size <= 262144 ? 'ok' : 'TOO BIG');
  rmSync(png, { force: true });
}
rmSync(tmp, { recursive: true, force: true });
