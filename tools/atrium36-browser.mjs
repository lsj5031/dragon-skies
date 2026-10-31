import puppeteer from 'puppeteer-core';
export async function launch() {
  return puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, protocolTimeout: 180000,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
}
export async function open(browser, path, fault) {
  const origin = process.env.ORIGIN || 'http://127.0.0.1:5270';
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setCacheEnabled(true);
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().endsWith('/courtyard35/sponza.gltf')) {
      if (fault === 'abort') return void r.abort();
      if (fault === 'decode') return void r.respond({status:200,body:'not glTF'});
      if (fault === 'timeout' || fault === 'cancel') {
        setTimeout(()=>r.continue().catch(()=>{}),16000);return;
      }
    }
    void r.continue();
  });
  await page.goto(origin + '/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
      const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
      if (p.endsWith('.jpg')) { const image = new Image(); image.src = base + p; await image.decode(); }
    }));
  });
  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  page.on('pageerror', error => console.error('pageerror:', error.stack));
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => { __pause(true); await __world.collision.assetsReady; });
  return page;
}
