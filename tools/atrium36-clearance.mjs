import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  const page = await open(browser, '/src/assettrial/courtyard35.html?q=high');
  await page.waitForFunction('!!__world.map.group.userData.courtyard35Ready', { polling: 100 });
  const report = await page.evaluate(async () => {
    await __world.map.group.userData.courtyard35Ready;
    const g = __world.map.group.getObjectByName('courtyard35-sponza');
    if (g.userData.state.status !== 'loaded') throw Error(JSON.stringify(g.userData.state));
    const { THREE } = __three, [x, floor, z] = g.userData.state.origin;
    const extent = () => {
      const box = new THREE.Box3().setFromObject(__dragon.instance.group, true);
      return { size: box.getSize(new THREE.Vector3()).toArray(), bounds: [box.min.toArray(), box.max.toArray()] };
    };
    const dragon = extent(), samples = [];
    for (const h of [3, 5, 8, 12, 18]) for (const dx of [-20, -10, 0, 10, 20]) {
      const origin = new THREE.Vector3(x + dx, floor + h, z), rays = {};
      for (const [name, dir] of Object.entries({ left: [-1,0,0], right: [1,0,0], front: [0,0,1], back: [0,0,-1], up: [0,1,0], down: [0,-1,0] })) {
        const hits = new THREE.Raycaster(origin, new THREE.Vector3(...dir), 0, 100).intersectObject(g, true);
        rays[name] = hits[0]?.distance ?? null;
      }
      samples.push({ local: [dx,h,0], rays });
    }
    __teleport(x, floor + 8, z, Math.PI / 2); __view('three', 28, 45);
    return { scene: g.userData.state, dragon, samples, renderer: 'headless SwiftShader, not native input/GPU/FPS',
      note: 'Ray clearances are samples, not a swept-volume or support acceptance.' };
  });
  writeFileSync(resolve(out, 'clearance.json'), JSON.stringify(report, null, 2));
  await page.screenshot({ path: resolve(out, 'current70m-interior.png') });
  console.log(JSON.stringify(report));
} finally { await browser.close(); }
