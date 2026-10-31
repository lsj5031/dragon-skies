import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const base = new URL('../public/courtyard35/', import.meta.url);
const mtl = readFileSync(new URL('original/sponza.mtl', base), 'utf8').replaceAll('\\', '/');
mkdirSync(new URL('textures/', base), { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5268/courtyard35/ATTRIBUTION.md');
  for (const block of mtl.split(/^newmtl /m).slice(1)) {
    const name = block.split(/\r?\n/)[0].trim(), mask = block.match(/^\s*map_d\s+(.+)$/m)?.[1].trim();
    if (!mask) continue;
    const diffuse = block.match(/^\s*map_Kd\s+(.+)$/m)[1].trim();
    const result = await page.evaluate(async ({ diffuse, mask }) => {
      const load = async path => { const i = new Image(); i.src = '/courtyard35/original/' + path; await i.decode(); return i; };
      const [color, alpha] = await Promise.all([load(diffuse), load(mask)]);
      const canvas = document.createElement('canvas'); canvas.width = color.width; canvas.height = color.height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(color, 0, 0); const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      context.clearRect(0, 0, canvas.width, canvas.height); context.drawImage(alpha, 0, 0, canvas.width, canvas.height);
      const masks = context.getImageData(0, 0, canvas.width, canvas.height);
      let clear = 0, opaque = 0;
      for (let i = 0; i < pixels.data.length; i += 4) {
        const a = masks.data[i]; pixels.data[i + 3] = a;
        if (a < 128) clear++; else opaque++;
      }
      context.putImageData(pixels, 0, 0);
      return { png: canvas.toDataURL('image/png').split(',')[1], clear, opaque };
    }, { diffuse, mask });
    if (!result.clear || !result.opaque) throw Error('Mask must contain both coverage classes: ' + name);
    writeFileSync(new URL(`textures/${name}-base-alpha.png`, base), Buffer.from(result.png, 'base64'));
    console.log(name, { clear: result.clear, opaque: result.opaque });
  }
} finally { await browser.close(); }
