/**
 * World-collision reproduction / regression harness.
 *
 *   node tools/C-collide-repro.mjs /abs/out/dir --phase baseline [--port 5183]
 *   node tools/C-collide-repro.mjs /abs/out/dir --phase fixed --expect-clear
 *
 * Drives the real production flight path: fixed-step `__setTime` through the
 * page's own `step()`, real `__travel` arrival, real held-key input through
 * the production input layer. The harness pins the flight state vector
 * (position/heading/pitch/speed/turn-rate) exactly like `__teleport` pins
 * position and heading; every metre of the measured path is then produced by
 * the untouched production `FlightController.update`.
 *
 * Penetration is measured page-side against the actual solid world meshes
 * (the 13 merged `landmark-*` batches and every spire inside the `rocks`
 * group). Foliage (trees), surf, ocean, clouds, eggs and beams are not
 * collected. `inside` is a winding-agnostic +Y ray parity test.
 *
 * Scenarios:
 *   travel-embed  — real `__travel('glacier')` arrival, deposited below the
 *                   ice palace's central spire crown; baseline stays embedded.
 *   palace-cross  — held-W production dive line through the ice citadel.
 *   stack-cross   — held-W production dive line through the tallest sea stack.
 *
 * Exit code 1 when --expect-clear is given and any scenario penetrates.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const outDir = resolve(args[0] ?? 'shots/c-collide');
const phase = args.includes('--phase') ? args[args.indexOf('--phase') + 1] : 'run';
const port = Number(args.includes('--port') ? args[args.indexOf('--port') + 1] : 5183);
const expectClear = args.includes('--expect-clear');
mkdirSync(outDir, { recursive: true });

const R = 3.4; // body-sphere radius for the penetration metric

async function ensureServer() {
  const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
  if (await ping()) return null;
  const child = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', () => {});
  child.stderr.on('data', (d) => process.stderr.write(`[vite] ${d}`));
  for (let i = 0; i < 160; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await ping()) return child;
  }
  throw new Error('vite did not come up');
}
const server = await ensureServer();

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
    '--use-angle=metal', '--hide-scrollbars', '--mute-audio', '--no-first-run',
    '--disable-features=DialuaMediaRouteProvider', '--window-size=1280,760'],
  protocolTimeout: 300000,
});

const logs = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 760, deviceScaleFactor: 1 });
  page.on('console', (m) => logs.push(`console.${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 90000 });

  // ---- page-side solid-world probe ------------------------------------
  const tris = await page.evaluate(() => {
    const CELL = 24;
    const cells = new Map();
    let nTri = 0;
    const addTri = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const nl = Math.hypot(nx, ny, nz) || 1;
      const rec = { ax, ay, az, bx, by, bz, cx, cy, cz, nx: nx / nl, ny: ny / nl, nz: nz / nl };
      const x0 = Math.floor(Math.min(ax, bx, cx) / CELL), x1 = Math.floor(Math.max(ax, bx, cx) / CELL);
      const z0 = Math.floor(Math.min(az, bz, cz) / CELL), z1 = Math.floor(Math.max(az, bz, cz) / CELL);
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
        const k = gx * 100000 + gz;
        let a = cells.get(k); if (!a) { a = []; cells.set(k, a); }
        a.push(rec);
      }
      nTri++;
    };
    const scene = window.__three.scene;
    scene.updateMatrixWorld(true);
    const v = new window.__three.THREE.Vector3();
    const collect = (pred) => scene.traverseVisible((o) => {
      if (!o.isMesh || !pred(o)) return;
      const p = o.geometry.attributes.position;
      const idx = o.geometry.index;
      const m = o.matrixWorld;
      const n = idx ? idx.count : p.count;
      for (let i = 0; i < n; i += 3) {
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        v.fromBufferAttribute(p, i0).applyMatrix4(m); const ax = v.x, ay = v.y, az = v.z;
        v.fromBufferAttribute(p, i1).applyMatrix4(m); const bx = v.x, by = v.y, bz = v.z;
        v.fromBufferAttribute(p, i2).applyMatrix4(m); const cx = v.x, cy = v.y, cz = v.z;
        addTri(ax, ay, az, bx, by, bz, cx, cy, cz);
      }
    });
    collect((o) => typeof o.name === 'string' && o.name.startsWith('landmark-'));
    collect((o) => { let p = o.parent; while (p) { if (p.name === 'rocks') return true; p = p.parent; } return false; });

    const candCell = (x, z, r) => {
      const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
      const z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
      const out = [];
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
        const a = cells.get(gx * 100000 + gz); if (a) out.push(a);
      }
      return out;
    };
    // closest point on triangle (Ericson), scalar
    const closest = (t, px, py, pz) => {
      const abx = t.bx - t.ax, aby = t.by - t.ay, abz = t.bz - t.az;
      const acx = t.cx - t.ax, acy = t.cy - t.ay, acz = t.cz - t.az;
      const apx = px - t.ax, apy = py - t.ay, apz = pz - t.az;
      const d1 = abx * apx + aby * apy + abz * apz;
      const d2 = acx * apx + acy * apy + acz * apz;
      if (d1 <= 0 && d2 <= 0) return [t.ax, t.ay, t.az];
      const bpx = px - t.bx, bpy = py - t.by, bpz = pz - t.bz;
      const d3 = abx * bpx + aby * bpy + abz * bpz;
      const d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) return [t.bx, t.by, t.bz];
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const w = d1 / (d1 - d3); return [t.ax + abx * w, t.ay + aby * w, t.az + abz * w]; }
      const cpx = px - t.cx, cpy = py - t.cy, cpz = pz - t.cz;
      const d5 = abx * cpx + aby * cpy + abz * cpz;
      const d6 = acx * cpx + acy * cpy + acz * cpz;
      if (d6 >= 0 && d5 <= d6) return [t.cx, t.cy, t.cz];
      const vb = d5 * d2 - d1 * d6;
      if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [t.ax + acx * w, t.ay + acy * w, t.az + acz * w]; }
      const va = d3 * d6 - d5 * d4;
      if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
        const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
        return [t.bx + (t.cx - t.bx) * w, t.by + (t.cy - t.by) * w, t.bz + (t.cz - t.bz) * w];
      }
      const den = 1 / (va + vb + vc);
      const v2 = vb * den, w2 = vc * den;
      return [t.ax + abx * v2 + acx * w2, t.ay + aby * v2 + acy * w2, t.az + abz * v2 + acz * w2];
    };
    const nearest = (px, py, pz, maxD) => {
      const arrs = candCell(px, pz, maxD);
      let best = null, bd = maxD;
      for (const a of arrs) for (const t of a) {
        if (py < Math.min(t.ay, t.by, t.cy) - 4 || py > Math.max(t.ay, t.by, t.cy) + 4) continue;
        const c = closest(t, px, py, pz);
        const d = Math.hypot(c[0] - px, c[1] - py, c[2] - pz);
        if (d < bd) { bd = d; best = { d, p: c, n: [t.nx, t.ny, t.nz] }; }
      }
      return best;
    };
    // winding-agnostic +Y ray parity above the point
    const inside = (px, py, pz) => {
      const arrs = candCell(px, pz, 6);
      let cross = 0;
      for (const a of arrs) for (const t of a) {
        if (Math.max(t.ay, t.by, t.cy) <= py) continue;
        const e0 = (t.bx - t.ax) * (pz - t.az) - (t.bz - t.az) * (px - t.ax);
        const e1 = (t.cx - t.bx) * (pz - t.bz) - (t.cz - t.bz) * (px - t.bx);
        const e2 = (t.ax - t.cx) * (pz - t.cz) - (t.az - t.cz) * (px - t.cx);
        if ((e0 >= 0 && e1 >= 0 && e2 >= 0) || (e0 <= 0 && e1 <= 0 && e2 <= 0)) cross++;
      }
      return (cross & 1) === 1;
    };
    window.__probe = { nearest, inside, tris: nTri };
    window.__pen = (R) => {
      const p = window.__dragon.state.position;
      const hit = nearest(p.x, p.y, p.z, 150);
      if (!hit) return { pos: [p.x, p.y, p.z], dist: 150, inside: false, pen: 0 };
      const ins = inside(p.x, p.y, p.z);
      return { pos: [p.x, p.y, p.z], dist: hit.d, inside: ins, pen: ins ? R + hit.d : Math.max(0, R - hit.d) };
    };
    return nTri;
  });

  await page.evaluate(() => {
    window.__pause(true);
    window.__base = window.__setTime(0); // freeze the clock at its current value
  });

  const results = { phase, R, tris, scenarios: [], logs };

  const runScenario = async (name, setup, times) => {
    const sc = { name, samples: [], maxPen: 0, contactSteps: 0, shots: [] };
    await setup();
    await page.evaluate(() => { window.__base = window.__setTime(0); });
    for (const t of times) {
      const m = await page.evaluate((t, R) => { window.__setTime(window.__base + t); return window.__pen(R); }, t, R);
      sc.samples.push({ t, pos: m.pos.map((v) => +v.toFixed(1)), dist: +m.dist.toFixed(2), inside: m.inside, pen: +m.pen.toFixed(2) });
      if (m.pen > sc.maxPen) sc.maxPen = m.pen;
      if (m.pen > 0.05) sc.contactSteps++;
    }
    // ordered captures around first and deepest contact
    const first = sc.samples.find((s) => s.pen > 0.05);
    const deep = sc.samples.reduce((a, b) => (b.pen > (a?.pen ?? -1) ? b : a), null);
    for (const [label, s] of [['first', first], ['deep', deep]]) {
      if (!s) continue;
      await page.evaluate((t) => { window.__setTime(window.__base + t); }, s.t);
      await new Promise((r) => setTimeout(r, 250));
      const file = `${outDir}/${phase}-${name}-${label}-t${s.t.toFixed(2)}.png`;
      await page.screenshot({ path: file });
      sc.shots.push(file);
    }
    results.scenarios.push(sc);
    console.log(`[${name}] maxPen=${sc.maxPen.toFixed(2)}m contactSteps=${sc.contactSteps}/${sc.samples.length}`);
  };

  // -- S1: real production fast-travel arrival (atlas travel path) --
  await runScenario('travel-embed',
    () => page.evaluate(() => { window.__travel('glacier'); window.__pause(true); }),
    [0.1, 0.5, 1.0, 2.0, 4.0]);

  // -- S2: held-W production dive through the ice citadel --
  const palace = await page.evaluate(() => {
    const p = window.__world.places.find((q) => q.id === 'glacier');
    return { x: p.x, z: p.z, g: window.__ground(p.x, p.z) };
  });
  await runScenario('palace-cross', async () => {
    await page.evaluate((palace) => {
      window.__key('w', true);
      window.__setTime(window.__base + 1.6);          // saturate manualBlend
      const f = window.__dragon.instance.flight;
      const startX = palace.x - 220, startZ = palace.z;
      const startY = palace.g + 95;
      window.__teleport(startX, startY, startZ, Math.PI / 2);  // fly +X into the citadel
      // pin the state vector; the path itself is pure FlightController.update
      f.turnRate = 0; f.roll = 0; f.pitch = -0.41; f.speed = 22;
      f.targetAlt = f.position.y; f.manualClimb = -1.15;
      window.__pause(true);
    }, palace);
  }, [0.25, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17]);

  // -- S3: held-W production dive through the tallest sea stack --
  const stack = await page.evaluate(() => {
    const g = window.__world.rocks.mesh;
    let best = null;
    // widest solid spire within the 1500 m world boundary and over open water
    for (const grp of g.children) {
      for (const m of grp.children) {
        if (!m.isMesh) continue;
        if (Math.hypot(m.position.x, m.position.z) > 1200) continue;
        if (window.__ground(m.position.x, m.position.z) > 0) continue;
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const bs = m.geometry.boundingSphere;
        const top = m.position.y + (bs.center.y + bs.radius) * m.scale.y;
        const width = bs.radius * m.scale.x;
        if (!best || width > best.width) best = { x: m.position.x, z: m.position.z, top, width, mid: top / 2 };
      }
    }
    return best;
  });
  await runScenario('stack-cross', async () => {
    await page.evaluate((rock) => {
      window.__key('w', true);
      window.__setTime(window.__base + 1.6);
      const f = window.__dragon.instance.flight;
      const d = 180;
      window.__teleport(rock.x - d, rock.mid + d * 0.44, rock.z, Math.PI / 2);
      f.turnRate = 0; f.roll = 0; f.pitch = -0.41; f.speed = 22;
      f.targetAlt = f.position.y; f.manualClimb = -1.15;
      window.__pause(true);
    }, stack);
  }, [0.25, 1, 2, 4, 6, 8, 10, 11, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 17, 17.5, 18, 19, 20, 22, 24]);

  writeFileSync(resolve(outDir, `${phase}-collide.json`), JSON.stringify({ ...results, palace, stack }, null, 2));
  const worst = Math.max(...results.scenarios.map((s) => s.maxPen));
  console.log(`tris=${tris} worstPen=${worst.toFixed(2)}m phase=${phase}`);
  if (logs.length) console.log(logs.slice(-12).join('\n'));
  if (expectClear) {
    if (worst > 0.05) { console.error(`FAIL: penetration ${worst.toFixed(2)}m with --expect-clear`); process.exitCode = 1; }
    else console.log('PASS: no world penetration');
  } else {
    console.log(worst > 0.05 ? `reproduced: worstPen=${worst.toFixed(2)}m` : 'NOTE: no penetration measured on this run');
  }
} finally {
  await browser.close();
  if (server) server.kill('SIGTERM');
}
