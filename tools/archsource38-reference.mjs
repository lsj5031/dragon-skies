// Independent authored-UV witness. No gameplay gate is bypassed: this page is
// explicitly a source viewer, not a successful coast/Sponza integration run.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch } from './atrium36-browser.mjs';
assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5274');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const witness = JSON.parse(readFileSync(resolve(process.argv[3])));
const camera = witness.captures.find(c => c.view === 'arches').state.camera;
const report = { purpose: 'Independent source-material viewer, NOT gameplay/cold-load acceptance',
  renderer: 'headless SwiftShader, no GPU/FPS claim', captures: [], camera, asset: witness.asset,
  sources: Object.fromEntries(['public/courtyard35/sponza.bin', 'public/courtyard35/sponza.gltf',
    'public/courtyard35/original/sponza.obj', 'public/courtyard35/original/sponza.mtl',
    'public/courtyard35/original/textures/sponza_arch_diff.png', 'src/assettrial/atriumlight37.js']
    .map(path => [path, createHash('sha256').update(readFileSync(new URL('../' + path, import.meta.url))).digest('hex')])) };
const save = () => writeFileSync(resolve(out, 'reference-report.json'), JSON.stringify(report, null, 2));
const b = await launch();
try {
  const p = await b.newPage();
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.goto(process.env.ORIGIN + '/courtyard35/ATTRIBUTION.md');
  await p.addScriptTag({ type: 'importmap',
    content: JSON.stringify({ imports: { three: '/node_modules/three/build/three.module.js' } }) });
  report.loaded = await p.evaluate(async ({ camera: cam, asset }) => {
    const THREE = await import('/node_modules/three/build/three.module.js');
    const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
    const { OBJLoader } = await import('/node_modules/three/examples/jsm/loaders/OBJLoader.js');
    const { createAtriumLighting } = await import('/src/assettrial/atriumlight37.js');
    document.body.innerHTML = '';
    document.body.style.cssText = 'margin:0;overflow:hidden';
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(1600, 900); renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.body.append(renderer.domElement);
    const label = document.createElement('div');
    label.textContent = 'SOURCE MATERIAL / UV REFERENCE ONLY · not gameplay or CG acceptance';
    label.style.cssText = 'position:fixed;top:12px;left:12px;background:#111;color:white;padding:8px;font:16px sans-serif';
    document.body.append(label);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8eabc1');
    const camera = new THREE.PerspectiveCamera(cam[2], 1600 / 900, .5, 12000);
    camera.position.fromArray(cam[0]); camera.quaternion.fromArray(cam[1]); camera.updateMatrixWorld(true);
    const sun = new THREE.DirectionalLight('#ffe2b4', 2.85);
    sun.position.set(-.78, .30, .42).normalize().multiplyScalar(400);
    const hemi = new THREE.HemisphereLight('#f7d8e4', '#b3a894', 1.5);
    const bounce = new THREE.DirectionalLight('#e4e0cc', .42); bounce.position.set(.2, -1, .3).multiplyScalar(300);
    const rim = new THREE.DirectionalLight('#ffcf9a', .85); rim.position.set(.9, .25, -.5).multiplyScalar(300);
    scene.add(sun, sun.target, hemi, bounce, rim);
    const start = performance.now();
    const gltf = await new GLTFLoader().loadAsync('/courtyard35/sponza.gltf');
    const obj = new OBJLoader().parse(await (await fetch('/courtyard35/original/sponza.obj')).text());
    const mats = new Map();
    gltf.scene.traverse(o => { if (o.material) mats.set(o.material.name, o.material); });
    const refs = new Map();
    const json = await (await fetch('/courtyard35/sponza.gltf')).json();
    for (const [name, m] of mats) {
      const ref = m.clone();
      if (m.map) {
        const def = json.materials.find(v => v.name === name);
        const uri = json.images[json.textures[def.pbrMetallicRoughness.baseColorTexture.index].source].uri;
        // ImageBitmap ignores texture.flipY. Load an independent HTML image,
        // just as the original OBJ/MTL TextureLoader path does.
        const texture = await new THREE.TextureLoader().loadAsync('/courtyard35/' + uri);
        texture.colorSpace = m.map.colorSpace;
        texture.wrapS = m.map.wrapS; texture.wrapT = m.map.wrapT;
        texture.minFilter = m.map.minFilter; texture.magFilter = m.map.magFilter;
        ref.map = texture;
      }
      refs.set(name, ref);
    }
    obj.traverse(o => {
      if (!o.isMesh) return;
      const map = m => refs.get(m.name);
      o.material = Array.isArray(o.material) ? o.material.map(map) : map(o.material);
    });
    const bounds = new THREE.Box3().setFromObject(gltf.scene), center = bounds.getCenter(new THREE.Vector3());
    for (const root of [gltf.scene, obj]) {
      root.scale.setScalar(asset.scale);
      root.position.set(asset.origin[0] - center.x * asset.scale,
        asset.origin[1] - bounds.min.y * asset.scale, asset.origin[2] - center.z * asset.scale);
    }
    const courtyard = new THREE.Group(); courtyard.userData.state = { origin: asset.origin };
    scene.add(courtyard); courtyard.add(gltf.scene);
    const map = { group: new THREE.Group() }, dragon = new THREE.Group();
    const draw = () => renderer.render(scene, camera);
    const pixels = () => { draw(); const a = new Uint8Array(1600 * 900 * 4);
      renderer.getContext().readPixels(0, 0, 1600, 900, 6408, 5121, a); return a; };
    window.__ref38 = { THREE, renderer, scene, camera, gltf, obj, courtyard, map, dragon, draw, pixels,
      createAtriumLighting, mode: name => {
        courtyard.clear(); courtyard.add(name === 'source-obj' ? obj : gltf.scene);
        if (name === 'negative-old-v') gltf.scene.traverse(o => {
          const uv = o.geometry?.attributes.uv; if (!uv) return;
          for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); uv.needsUpdate = true;
        });
        draw();
      } };
    return { ms: performance.now() - start, source: 'original OBJ UV + original image flipY=true',
      repaired: 'disk glTF UV + GLTFLoader flipY=false', lighting: 'unchanged base main.js constants; no world or dragon',
      map: mats.get('arch').map.image.width, materialCount: mats.size,
      sourceImageType: refs.get('arch').map.image.constructor.name,
      gltfImageType: mats.get('arch').map.image.constructor.name };
  }, { camera, asset: witness.asset });
  for (const mode of ['source-obj', 'repaired-gltf', 'negative-old-v']) {
    await p.evaluate(mode => __ref38.mode(mode), mode);
    const comparison = await p.evaluate(mode => {
      const r = __ref38, a = r.pixels();
      if (mode === 'source-obj') { r.reference = a; return null; }
      let changed = 0, max = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - r.reference[i + k])));
        max = Math.max(max, d); if (d > 3) changed++;
      }
      return { changedOver3: changed, max };
    }, mode);
    const path = resolve(out, mode + '.png'); await p.screenshot({ path });
    report.captures.push({ mode, path, comparison,
      sha256: createHash('sha256').update(readFileSync(path)).digest('hex') }); save();
  }
  assert(report.captures[1].comparison.changedOver3 < 1500, 'repaired asset agrees with independent original OBJ mapping');
  assert(report.captures[2].comparison.changedOver3 > 100000, 'negative control differs materially');
  report.lifecycle = await p.evaluate(async () => {
    const r = __ref38, { renderer, scene, camera, courtyard, dragon, map } = r;
    const snapshot = () => [renderer.render, renderer.toneMapping, renderer.toneMappingExposure,
      ...['enabled', 'type', 'autoUpdate', 'needsUpdate'].map(k => renderer.shadowMap[k]),
      ...scene.children.filter(o => o.isLight).flatMap(l => [l, l.visible, l.intensity, l.groundColor?.getHex()])];
    const original = snapshot();
    const equal = () => snapshot().every((v, i) => v === original[i]);
    const normal = r.createAtriumLighting({ renderer, scene, courtyard, dragon, map });
    renderer.render(scene, camera);
    let normalReleases = 0; normal.state.light.shadow.map.addEventListener('dispose', () => normalReleases++);
    normal.dispose(); normal.dispose();
    const normalRestored = equal();
    const context = r.createAtriumLighting({ renderer, scene, courtyard, dragon, map });
    renderer.render(scene, camera);
    let contextReleases = 0; context.state.light.shadow.map.addEventListener('dispose', () => contextReleases++);
    const ext = renderer.getContext().getExtension('WEBGL_lose_context');
    const lost = new Promise(ok => renderer.domElement.addEventListener('webglcontextlost', ok, { once: true }));
    ext.loseContext(); await lost;
    const restored = new Promise(ok => renderer.domElement.addEventListener('webglcontextrestored', ok, { once: true }));
    setTimeout(() => ext.restoreContext(), 100); await restored;
    context.dispose();
    return { normalRestored, normalReleases, normalDisposals: normal.state.disposals,
      contextRestored: equal(), contextReleases, contextDisposals: context.state.disposals };
  });
  assert.deepEqual(report.lifecycle, { normalRestored: true, normalReleases: 1, normalDisposals: 1,
    contextRestored: true, contextReleases: 1, contextDisposals: 1 });
  report.status = 'PASS'; save();
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { await b.close(); }
