// Pixel diff for the look loop, with no image dependency: two PNGs are decoded
// by Chrome's canvas, compared per channel, and reported with the journal's
// thresholds (>8, >24 levels) plus an optional amplified diff image.
//
//   node tools/look-diff.mjs /tmp/look-base /tmp/look-r2
//   node tools/look-diff.mjs A B --out /tmp/look-diff --diff
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const positional = argv.filter((a) => !a.startsWith('--'));
const flag = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : fallback;
};
const [baseDir, candDir] = positional;
if (!baseDir || !candDir) {
  console.error('usage: node tools/look-diff.mjs BASE_DIR CAND_DIR [--shots a,b] [--out DIR] [--diff]');
  process.exit(2);
}
const shots = flag('shots', '01-cinematic,02-dragon-side,03-dragon-hero,04-woodland-wide').split(',');
const outDir = flag('out', null);
const writeDiff = argv.includes('--diff');
if (outDir) mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-first-run', '--mute-audio', '--hide-scrollbars'],
});
const rows = [];
try {
  const page = await browser.newPage();
  await page.goto('about:blank');
  for (const name of shots) {
    const a = readFileSync(`${baseDir}/${name}.png`).toString('base64');
    const b = readFileSync(`${candDir}/${name}.png`).toString('base64');
    const r = await page.evaluate(async (A, B, wantDiff) => {
      const load = (src) => new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => rej(new Error('image decode'));
        img.src = 'data:image/png;base64,' + src;
      });
      const [ia, ib] = await Promise.all([load(A), load(B)]);
      if (ia.width !== ib.width || ia.height !== ib.height) {
        return { error: `${ia.width}x${ia.height} vs ${ib.width}x${ib.height}` };
      }
      const w = ia.width, h = ia.height;
      const canvas = (img) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0);
        return x;
      };
      const x1 = canvas(ia), x2 = canvas(ib);
      const d1 = x1.getImageData(0, 0, w, h).data;
      const d2 = x2.getImageData(0, 0, w, h).data;
      let gt8 = 0, gt16 = 0, gt24 = 0, max = 0, sum = 0;
      let minX = w, minY = h, maxX = 0, maxY = 0;
      const diff = wantDiff ? x1.createImageData(w, h) : null;
      for (let i = 0; i < d1.length; i += 4) {
        const dr = Math.abs(d1[i] - d2[i]);
        const dg = Math.abs(d1[i + 1] - d2[i + 1]);
        const db = Math.abs(d1[i + 2] - d2[i + 2]);
        const d = dr > dg ? (dr > db ? dr : db) : (dg > db ? dg : db);
        sum += d;
        if (d > max) max = d;
        if (d > 8) {
          gt8++;
          const p = i / 4, x = p % w, y = (p / w) | 0;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        if (d > 16) gt16++;
        if (d > 24) gt24++;
        if (diff) {
          const v = Math.min(255, d * 4);
          diff.data[i] = v; diff.data[i + 1] = v; diff.data[i + 2] = v; diff.data[i + 3] = 255;
        }
      }
      if (wantDiff) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').putImageData(diff, 0, 0);
        return { w, h, gt8, gt16, gt24, max, mean: sum / (w * h), diff: c.toDataURL('image/png') };
      }
      return { w, h, gt8, gt16, gt24, max, mean: sum / (w * h) };
    }, a, b, writeDiff);
    if (r.error) {
      rows.push({ shot: name, error: r.error });
      console.log(`${name}: ERROR ${r.error}`);
      continue;
    }
    const row = {
      shot: name,
      mean: +r.mean.toFixed(2), gt8: r.gt8, gt16: r.gt16, gt24: r.gt24, max: r.max,
      bbox: r.gt8 ? [0, 0, 0, 0] : null,
    };
    rows.push(row);
    console.log(`${name}: mean ${row.mean}  >8 ${row.gt8}  >16 ${row.gt16}  >24 ${row.gt24}  max ${row.max}`);
    if (writeDiff && outDir) {
      const b64 = r.diff.split(',')[1];
      writeFileSync(`${outDir}/${name}-diff.png`, Buffer.from(b64, 'base64'));
    }
  }
  if (outDir) writeFileSync(`${outDir}/diff.json`, JSON.stringify(rows, null, 2));
} finally {
  await browser.close();
}
