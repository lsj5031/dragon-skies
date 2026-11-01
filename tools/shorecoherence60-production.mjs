import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve('dist'), out = resolve(process.argv[2]);
const metal = process.argv[3] === 'metal';
mkdirSync(out,{recursive:true});
const report = { errors: [], warnings: [], failed: [], assets: [], remote: [] };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const file = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try { res.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream'); res.end(await readFile(file)); }
  catch { res.writeHead(404).end(); }
});
let browser;
try {
  await new Promise((yes, no) => { server.once('error', no); server.listen({ host: '127.0.0.1', port: 5323 }, yes); });
  report.listener={pid:process.pid,cwd:process.cwd(),proof:execFileSync('lsof',['-nP','-iTCP:5323','-sTCP:LISTEN'],{encoding:'utf8'})};
  browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, args: metal ? ['--enable-gpu', '--use-angle=metal', '--mute-audio'] :
      ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900 });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => { if (['error', 'warn'].includes(m.type())) report.warnings.push(m.text()); });
  page.on('requestfailed', r => report.failed.push(r.url()));
  page.on('response', r => { if (r.url().includes('/assets/')) report.assets.push({ url: r.url(), status: r.status() }); });
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:5323/')) report.remote.push(r.url()); });
  await page.goto('http://127.0.0.1:5323/?q=high&slice=coastal', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: resolve(out, 'production.png') });
  report.hooksAbsent = await page.evaluate(() => !window.__world && !window.__three && !window.__ready);
  assert(report.hooksAbsent);
  assert.equal(report.assets.filter(a => a.url.includes('namaqualand_boulder_02') && a.status === 200).length, 4);
  assert.deepEqual(report.errors, []); assert.deepEqual(report.warnings, []);
  assert.deepEqual(report.failed, []); assert.deepEqual(report.remote, []);
  report.renderer=`Headless Chrome / ${metal?'ANGLE Metal requested':'SwiftShader'}, no native GPU/FPS claim`;
  report.passed = true;
  console.log(JSON.stringify(report));
} catch (error) { report.failure = error.stack; process.exitCode = 1; console.error(error); }
finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); await writeFile(resolve(out, 'production.json'), JSON.stringify(report, null, 2)); }
