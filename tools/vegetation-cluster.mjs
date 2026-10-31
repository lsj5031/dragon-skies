import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]);
const origin = 'http://127.0.0.1:5211';
const base = 'ae862f7a5b24b59913da38e3a0faebe79baa37d1';
mkdirSync(out, { recursive: true });
const report = { base, mutation: process.env.MUTATION || null, checks: [], captures: [], errors: [], modes: {},
  environment: 'Actual game; headless Chrome ANGLE/Metal, 1600x900. CPU submission is not GPU time or FPS.' };
const save = stage => {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
};
const check = (name, ok) => { report.checks.push({ name, passed: !!ok }); save(name); assert(ok, name); };
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 180000,
});
const old = execFileSync('git', ['-C', root, 'show', `${base}:src/world/coastal-vegetation.js`], { encoding: 'utf8' });
async function open(mode, csm = false) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => { report.errors.push({ mode, csm, error: e.message }); save(`pageerror-${mode}`); });
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });' });
    if (mode === 'before' && new URL(r.url()).pathname === '/src/world/coastal-vegetation.js') {
      const transformed = await (await fetch(r.url())).text();
      const imports = transformed.match(/^import .*;$/gm);
      let index = 0;
      return r.respond({ status: 200, contentType: 'application/javascript',
        body: old.replace(/^import .*;$/gm, () => imports[index++]) });
    }
    if (process.env.MUTATION === 'omit-fourth-trunk' && new URL(r.url()).pathname === '/src/world/coastal-vegetation.js') {
      const body = await (await fetch(r.url())).text();
      assert(body.includes('rebuild(trunks);'));
      return r.respond({ status: 200, contentType: 'application/javascript',
        body: body.replace('rebuild(trunks);', 'rebuild(trunks.slice(0, -1));') });
    }
    if (r.url().includes('fir_tree_01_c_lod.bin') && ['fallback', 'timeout', 'cancel'].includes(mode)) {
      if (mode === 'fallback') return r.abort();
      setTimeout(() => r.continue().catch(() => {}), 6000); return;
    }
    return r.continue();
  });
  const vegetation = mode.startsWith('sapling-') ? mode.slice(8) : 'mature';
  await page.goto(`${origin}/?q=high&vegetation=${vegetation}${csm ? '&shadows=trial' : ''}`, { waitUntil: 'domcontentloaded' });
  save(`navigated-${mode}-${csm}`);
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  save(`ready-${mode}-${csm}`);
  await page.evaluate(async cancel => {
    __pause(true);
    if (cancel) {
      while (!__world.map.group.getObjectByName('coastal-vegetation-trial')) await new Promise(r => setTimeout(r, 10));
      __world.map.group.getObjectByName('coastal-vegetation-trial').userData.dispose();
    }
    await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady;
    await window.__renderingReadyPromise;
    __setTime(4.5); __pause(true);
    __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
    window.__forestSnapshot = () => {
      const rows = [];
      const fingerprint = array => {
        let h = 2166136261;
        for (const b of new Uint8Array(array.buffer, array.byteOffset, array.byteLength)) h = Math.imul(h ^ b, 16777619) >>> 0;
        return h;
      };
      __world.map.group.traverse(o => {
        if (o.isInstancedMesh && ['forest', 'csmForestBatch'].includes(o.name)) rows.push({
          name: o.name, count: o.count, matrix: fingerprint(o.instanceMatrix.array),
          color: o.instanceColor && fingerprint(o.instanceColor.array),
        });
      });
      return rows;
    };
    window.__clusterResources = () => {
      const group = __world.map.group.getObjectByName('coastal-vegetation-trial');
      const geometries = new Set(), materials = new Set(), textures = new Set();
      let triangles = 0, meshes = 0;
      group.traverse(o => {
        if (o.geometry) { geometries.add(o.geometry); meshes++; triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }
        for (const m of [o.material].flat().filter(Boolean)) {
          materials.add(m);
          for (const t of Object.values(m)) if (t?.isTexture) textures.add(t);
        }
      });
      return { group, geometries, materials, textures, triangles, meshes };
    };
  }, mode === 'cancel');
  return page;
}
try {
  for (const csm of [false, true]) {
    for (const mode of ['before', 'after']) {
      const id = `${mode}-${csm ? 'csm' : 'normal'}`;
      save(`start-${id}`);
      const page = await open(mode, csm);
      const data = await page.evaluate(() => {
        const r = __clusterResources(), { renderer } = __three;
        return { state: structuredClone(r.group.userData.state), forest: __forestSnapshot(),
          collision: __world.collision.triCount,
          resources: { geometries: r.geometries.size, materials: r.materials.size, textures: r.textures.size,
            meshes: r.meshes, triangles: r.triangles,
            geometryBytes: [...r.geometries].reduce((n, g) => n + Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) + (g.index?.array.byteLength ?? 0), 0),
            textureImages: [...new Set([...r.textures].map(t => t.image))].map(i => [i.width, i.height]) },
          memory: { ...renderer.info.memory } };
      });
      report.modes[id] = data; save(`loaded-${id}`);
      const shot = async (name, pos, target) => {
        const meta = await page.evaluate(({ pos, target }) => {
          if (pos) __cam(pos, target);
          else { __coastShadows?.update(); __three.renderer.render(__three.scene, __three.camera); }
          const { camera, scene, renderer } = __three;
          renderer.info.autoReset = false; renderer.info.reset();
          __coastShadows?.update(); renderer.render(scene, camera);
          const allPasses = { ...renderer.info.render }; renderer.info.autoReset = true;
          return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
            camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
            lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray(), l.visible]),
            allPasses, memory: { ...renderer.info.memory },
            failedShaders: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length };
        }, { pos, target });
        const path = resolve(out, `${id}-${name}.png`);
        await page.screenshot({ path });
        report.captures.push({ id, name, path, hash: hash(path), meta }); save(`${id}-${name}`);
        check(`${id}-${name} shaders compile`, meta.failedShaders === 0);
        if (mode === 'after') {
          const prior = report.captures.find(c => c.id === `before-${csm ? 'csm' : 'normal'}` && c.name === name);
          for (const k of ['time', 'dragon', 'camera', 'lights']) assert.deepEqual(meta[k], prior.meta[k], `${name} matched ${k}`);
        }
      };
      for (const [name, pos, target] of [
        ['coast', [0, 41, 654], [30, 17, 584]],
        ['fulltree', [0, 26, 614], [22, 17, 584]],
        ['dragon', [55, 34, 639], [39, 22, 607]],
        ['orbit-0', [-8, 25, 600], [22, 17, 584]],
        ['orbit-1', [8, 28, 554], [22, 17, 584]],
        ['orbit-2', [54, 26, 575], [22, 17, 584]],
        ['orbit-3', [-8, 25, 600], [22, 17, 584]],
      ]) await shot(name, pos, target);
      const orbit = report.captures.filter(c => c.id === id && ['orbit-0', 'orbit-3'].includes(c.name));
      check(`${id} exact orbit return pixels`, orbit[0].hash === orbit[1].hash);
      // Normal flight, away from both versions' trunks, so matched input retains
      // an exact time/pose/camera comparison instead of hiding collision changes.
      await page.evaluate(() => { __key('shift', true); __cam([70, 44, 657], [40, 20, 602]); });
      for (let i = 0; i < 4; i++) {
        if (i) await page.evaluate(() => { __pause(false); __advanceFrame(.1); __pause(true); });
        await shot(`flight-${i}`);
      }
      await page.evaluate(() => __key('shift', false));
      data.submission = await page.evaluate(() => {
        const { renderer, scene, camera } = __three, samples = [];
        for (let i = 0; i < 35; i++) {
          __coastShadows?.update();
          const start = performance.now(); renderer.render(scene, camera);
          if (i >= 5) samples.push(performance.now() - start);
        }
        samples.sort((a, b) => a - b);
        return { n: samples.length, medianMs: samples[15], p95Ms: samples[28] };
      });
      if (mode === 'after') {
        check(`${id} four native firs plus four native saplings`, data.state.placements.length === 8 &&
          data.state.placements.every(p => p.scale === 1) && data.state.placements.filter(p => p.kind === 'fir').length === 4);
        check(`${id} shared mature geometry`, data.resources.geometries <= 12);
        data.collisionProof = await page.evaluate(async () => {
          const { createCollision } = await import('/src/world/collision.js');
          const { THREE } = __three, r = __clusterResources(), rows = [];
          r.group.updateWorldMatrix(true, true);
          for (const wrapper of r.group.children.slice(0, 4)) {
            let trunk; wrapper.traverse(o => { if (o.material?.name === 'fir_tree_01_trunk_c') trunk = o; });
            const isolated = createCollision({ sources: [trunk] }), v = new THREE.Vector3();
            let maxDistance = 0, vertices = 0;
            const p = trunk.geometry.attributes.position;
            for (let i = 0; i < p.count; i += 37) {
              v.fromBufferAttribute(p, i).applyMatrix4(trunk.matrixWorld);
              const d = __world.collision.nearest(v, .01);
              if (d < 0) throw new Error('Missing exact rendered trunk vertex');
              maxDistance = Math.max(maxDistance, d); vertices++;
            }
            const start = performance.now(), samples = [];
            const center = wrapper.position.clone().add(new THREE.Vector3(0, 6, 0));
            for (const offset of [[0,0,0], [1,0,0], [-1,0,0], [0,0,1], [0,0,-1]]) {
              const q = center.clone().add(new THREE.Vector3(...offset));
              isolated.projectSphere(q, 3.4);
              samples.push({ distance: isolated.nearest(q, 12), inside: isolated.insideAbove(q) });
            }
            rows.push({ position: wrapper.position.toArray(), triangles: isolated.triCount,
              maxDistance, vertices, samples, sphereMs: performance.now() - start });
          }
          return rows;
        });
        check(`${id} all four exact trunks and 3.4m clearance`, data.collisionProof.every(r =>
          r.triangles === 12000 && r.maxDistance < 1e-7 && r.vertices > 100 &&
          r.samples.every(s => !s.inside && s.distance >= 3.39)));
        if (!csm) {
          data.flight = [];
          for (let tree = 0; tree < 4; tree++) {
            const maneuver = await page.evaluate(async tree => {
              const { THREE } = __three;
              const r = __clusterResources(), wrapper = r.group.children[tree];
              const { createCollision } = await import('/src/world/collision.js');
              const trunks = [];
              r.group.traverse(o => { if (o.material?.name === 'fir_tree_01_trunk_c') trunks.push(o); });
              const probe = createCollision({ sources: trunks }), f = __dragon.instance.flight;
              const c = __world.collision, protect = c.protectObject, costs = [];
              c.protectObject = (...args) => { const result = protect(...args); costs.push(result); return result; };
              const p = wrapper.position;
              // Approach each outer trunk from outside the cluster. Reusing the
              // lone-tree south lane starts behind another registered trunk for
              // the northern instances, testing an unintended multi-contact pose.
              const outward = new THREE.Vector3(p.x - 19.25, 0, p.z - 580.75).normalize();
              const heading = Math.atan2(-outward.x, -outward.z);
              __teleport(p.x + outward.x * 16, p.y + 6, p.z + outward.z * 16, heading);
              f.speed = 34; f.pitch = 0; f.targetAlt = f.position.y; __key('shift', true);
              __cam([p.x + 27, p.y + 17, p.z + 32], [p.x, p.y + 6, p.z]);
              window.__clusterFlightProbe = probe;
              window.__clusterFlightCosts = costs;
              window.__clusterRestoreProtect = () => { c.protectObject = protect; };
              return { tree, position: p.toArray(), samples: [] };
            }, tree);
            for (let i = 0; i <= 30; i++) {
              const sample = await page.evaluate(i => {
                if (i) { __pause(false); __advanceFrame(1 / 30); __pause(true); }
                const p = __dragon.instance.flight.position;
                return { position: p.toArray(), distance: __clusterFlightProbe.nearest(p, 50), inside: __clusterFlightProbe.insideAbove(p) };
              }, i);
              maneuver.samples.push(sample);
              if ([0, 15, 30].includes(i)) {
                const path = resolve(out, `contact-tree${tree}-${i}.png`);
                await page.screenshot({ path });
              }
            }
            Object.assign(maneuver, await page.evaluate(() => {
              __key('shift', false);
              const settled = __world.collision.protectObject(__dragon.instance.group, __dragon.instance.flight);
              const costs = __clusterFlightCosts; __clusterRestoreProtect();
              return { settled, costs };
            }));
            data.flight.push(maneuver); save(`contact-tree${tree}`);
            check(`tree${tree} actual flight full body and settled animated envelope`, maneuver.samples.every(s =>
              s.position.every(Number.isFinite) && !s.inside && s.distance >= 3.39) &&
              (maneuver.settled.displacement || 0) < .01 && maneuver.costs.some(c => c.pushes));
          }
        }
        data.disposal = await page.evaluate(() => {
          const r = __clusterResources(), resources = new Set([...r.geometries, ...r.materials, ...r.textures]);
          let disposed = 0; resources.forEach(r => r.addEventListener('dispose', () => disposed++));
          const start = performance.now(); r.group.userData.dispose(); r.group.userData.dispose();
          __coastShadows?.update(); __three.renderer.render(__three.scene, __three.camera);
          return { ms: performance.now() - start, state: r.group.userData.state, resources: resources.size, disposed,
            forest: __forestSnapshot(), triangles: __world.collision.triCount, children: r.group.children.length,
            memory: { ...__three.renderer.info.memory } };
        });
        const prior = report.modes[`before-${csm ? 'csm' : 'normal'}`];
        check(`${id} exact forest matrices colors count restoration`, JSON.stringify(data.disposal.forest) === JSON.stringify(prior.forest));
        check(`${id} resources disposed once and no ghost trunks`, data.disposal.resources === data.disposal.disposed &&
          data.disposal.children === 0 && data.disposal.triangles === prior.collision - 12000);
        check(`${id} four trunks registered`, data.collision - data.disposal.triangles === 48000);
      }
      save(`complete-${id}`); await page.close();
    }
  }
  for (const mode of ['fallback', 'timeout', 'cancel', 'sapling-trial', 'sapling-source']) {
    const page = await open(mode);
    const data = await page.evaluate(() => {
      const r = __clusterResources(), before = __forestSnapshot(), triangles = __world.collision.triCount;
      const state = structuredClone(r.group.userData.state);
      r.group.userData.dispose(); r.group.userData.dispose();
      return { state, before, after: __forestSnapshot(), triangles, afterTriangles: __world.collision.triCount, children: r.group.children.length };
    });
    report.modes[mode] = data;
    check(`${mode} retains lifecycle and no forest/collision mutation`, data.state.status ===
      (mode.startsWith('sapling') ? 'loaded' : mode === 'cancel' ? 'disposed' : 'fallback') &&
      JSON.stringify(data.before) === JSON.stringify(data.after) && data.triangles === data.afterTriangles &&
      data.children === 0 && data.triangles === report.modes['after-normal'].disposal.triangles);
    if (mode.startsWith('sapling')) assert.deepEqual(data.state.placements.map(p => p.scale), [1, .9, 1.08, .85]);
    await page.close();
  }
  check('no page errors', !report.errors.length);
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally {
  report.sources = Object.fromEntries(['src/world/coastal-vegetation.js', 'tools/vegetation-cluster.mjs'].map(p => [p, hash(resolve(root, p))]));
  save('finished'); await browser.close();
}
console.log(JSON.stringify({ status: report.status, failure: report.failure, checks: report.checks.length, captures: report.captures.length }));
