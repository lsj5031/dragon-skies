/**
 * Task B matched before/after CG visual capture suite on headless port 5182.
 * Captures face/eye macro, head profiles, body/hide osteoderms, and wing membrane/bone views
 * at identical deterministic simulation time, pose, and camera parameters.
 *
 * Usage: node tools/B-cg-capture.mjs [baseUrl] [outDir]
 */
import puppeteer from 'puppeteer-core';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:5182';
const out = resolve(process.argv[3] ?? '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/before');
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--no-first-run', '--window-size=1200,700'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 700, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('THREE.WebGLProgram')) {
      errors.push(msg.text());
    }
  });
  await page.goto(`${baseUrl}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });

  await page.evaluate(() => {
    window.__pause(true);
    window.__setTime(7.0);
    for (const id of ['hud', 'mapwrap', 'audio-state', 'toast', 'atlas']) {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    }
  });

  const geoStats = await page.evaluate(() => {
    const d = window.__dragon.instance;
    const renderer = window.__three.renderer;
    const countGeo = (g) => {
      if (!g?.attributes?.position) return { vertices: 0, triangles: 0 };
      const v = g.attributes.position.count;
      const t = g.index ? g.index.count / 3 : v / 3;
      return { vertices: v, triangles: t };
    };
    const sumObj = (obj) => {
      let vertices = 0, triangles = 0, meshes = 0;
      obj?.traverse((c) => {
        if (c.isMesh && c.geometry) {
          const s = countGeo(c.geometry);
          const inst = c.isInstancedMesh ? c.count : 1;
          vertices += s.vertices;
          triangles += s.triangles;
          meshes += inst;
        }
      });
      return { vertices, triangles, meshes };
    };
    const skull = d.headGroup.children[0];
    const jaw = d.jawPivot.children[0];
    const eyes = d.headGroup.getObjectByName('eyes');
    const lids = d.headGroup.getObjectByName('lids');
    return {
      rendererInfo: {
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      },
      dragonTotal: sumObj(d.group),
      headGroupTotal: sumObj(d.headGroup),
      materials: {
        bodyType: d.bodyMesh?.material?.type,
        bodyClearcoat: d.bodyMesh?.material?.clearcoat ?? 0,
        bodySheen: d.bodyMesh?.material?.sheen ?? 0,
        skullType: skull?.material?.type,
        skullClearcoat: skull?.material?.clearcoat ?? 0,
        eyeType: eyes?.material?.type,
        eyeClearcoat: eyes?.material?.clearcoat ?? 0,
        eyeMapSize: eyes?.material?.map?.image ? [eyes.material.map.image.width, eyes.material.map.image.height] : null,
        eyeBumpMap: Boolean(eyes?.material?.bumpMap),
        lidType: lids?.material?.type,
        membraneType: d.wings?.[0]?.mem?.geometry ? d.group.getObjectByName('membrane0')?.material?.type : null,
      },
      parts: {
        skull: countGeo(skull?.geometry),
        jaw: countGeo(jaw?.geometry),
      },
    };
  });
  writeFileSync(`${out}/geometry-stats.json`, JSON.stringify(geoStats, null, 2));

  const meta = [];
  const snap = async (name, setupFn) => {
    const info = await page.evaluate(setupFn);
    await new Promise((r) => setTimeout(r, 80));
    const path = `${out}/${name}.png`;
    await page.screenshot({ path });
    meta.push({ name, path, width: 1200, height: 700, ...info });
  };

  // 1. Canonical hero painting-like view (?q=high)
  await snap('hero', () => {
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.85, flapPhase: 0.45, bank: 0, pitch: 0.04, jaw: 0.55 });
    return { view: 'paint', ...window.__view('paint', 14.5, 36, false) };
  });

  // 2. Head & S-neck pure side profile
  await snap('head-neck-side', () => {
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.45, flapPhase: 0.25, bank: 0, pitch: 0.02, jaw: 0.56 });
    return { view: 'fhSide', ...window.__view('fhSide', 3.55, 29, false) };
  });

  // 3. Head, horns, frill & neck three-quarter close-up
  await snap('head-neck-threequarter', () => {
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.45, flapPhase: 0.25, bank: 0, pitch: 0.02, jaw: 0.56 });
    return { view: 'fh3', ...window.__view('fh3', 3.55, 29, false) };
  });

  // 4. Frontal snout, nostrils, jaw symphysis & neck/chest front
  await snap('head-neck-front', () => {
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.45, flapPhase: 0.25, bank: 0, pitch: 0.02, jaw: 0.46 });
    return { view: 'face', ...window.__view('face', 3.35, 29, false) };
  });

  // 5. Macro close-up of eye cornea, slit iris, palpebral lids, brow ridge & cheek osteoderms
  await snap('eye-muzzle-macro', () => {
    const { THREE: T } = window.__three;
    const d = window.__dragon.instance;
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.45, flapPhase: 0.25, bank: 0, pitch: 0.02, jaw: 0.48 });
    d.group.updateMatrixWorld(true);
    const cam = d.headGroup.localToWorld(new T.Vector3(-1.35, 0.34, 0.92));
    const look = d.headGroup.localToWorld(new T.Vector3(-0.08, 0.14, 0.38));
    window.__cam(cam.toArray(), look.toArray());
    window.__three.camera.fov = 24;
    window.__three.camera.updateProjectionMatrix();
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return { view: 'eye-muzzle-macro', cam: cam.toArray(), target: look.toArray(), fov: 24 };
  });

  // 6. Shoulder girdle, elbow, wrist, wing finger bones & membrane root close-up
  await snap('shoulder-wingbone-close', () => {
    const { THREE: T } = window.__three;
    const d = window.__dragon.instance;
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.72, flapPhase: 0.28, bank: 0, pitch: 0.02, jaw: 0.35 });
    d.group.updateMatrixWorld(true);
    const cam = d.group.localToWorld(new T.Vector3(-4.2, 2.55, 3.65));
    const look = d.group.localToWorld(new T.Vector3(-1.55, 0.42, 0.52));
    window.__cam(cam.toArray(), look.toArray());
    window.__three.camera.fov = 34;
    window.__three.camera.updateProjectionMatrix();
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return { view: 'shoulder-wingbone-close', cam: cam.toArray(), target: look.toArray(), fov: 34 };
  });

  // 7. Backlit wing membrane & bone close-up (subsurface venation + translucency)
  await snap('wing-membrane-backlit', () => {
    const { THREE: T } = window.__three;
    const d = window.__dragon.instance;
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.88, flapPhase: 0.38, bank: 0.06, pitch: 0.04, jaw: 0.40 });
    d.group.updateMatrixWorld(true);
    const cam = d.group.localToWorld(new T.Vector3(-4.8, -1.35, -1.65));
    const look = d.group.localToWorld(new T.Vector3(-2.35, 0.28, -0.35));
    window.__cam(cam.toArray(), look.toArray());
    window.__three.camera.fov = 34;
    window.__three.camera.updateProjectionMatrix();
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return { view: 'wing-membrane-backlit', cam: cam.toArray(), target: look.toArray(), fov: 34 };
  });

  // 8. Pectoral chest, belly scutes, fore/hind legs, ankles, toes & talons close-up
  await snap('chest-belly-leg-close', () => {
    const { THREE: T } = window.__three;
    const d = window.__dragon.instance;
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.78, flapPhase: 0.38, bank: 0, pitch: 0.04, jaw: 0.35 });
    d.group.updateMatrixWorld(true);
    const cam = d.group.localToWorld(new T.Vector3(-3.35, -0.78, 2.35));
    const look = d.group.localToWorld(new T.Vector3(-0.15, -0.36, 0.08));
    window.__cam(cam.toArray(), look.toArray());
    window.__three.camera.fov = 33;
    window.__three.camera.updateProjectionMatrix();
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return { view: 'chest-belly-leg-close', cam: cam.toArray(), target: look.toArray(), fov: 33 };
  });

  // 9. Dorsal body, spine, falcate crest, wing roots & whipped tail close-up
  await snap('body-dorsal-close', () => {
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.75, flapPhase: 0.15, bank: 0, pitch: 0, jaw: 0.35 });
    return { view: 'top', ...window.__view('top', 15.2, 36, false) };
  });

  // 10. Ventral chest, underbelly, legs & wing underside close-up
  await snap('body-ventral-close', () => {
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.85, flapPhase: 0.35, bank: 0, pitch: 0.04, jaw: 0.50 });
    return { view: 'low3', ...window.__view('low3', 13.8, 35, false) };
  });

  writeFileSync(`${out}/suite-meta.json`, JSON.stringify({ meta, errors, geoStats }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Captured ${meta.length} Task B shots in ${out}`);
} finally {
  await browser.close();
}
