import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]);
const acquired = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/mature4/acquired';
const origin = 'http://127.0.0.1:5213';
const variant = Number(process.env.SOURCE_VARIANT ?? 2);
assert([1, 2].includes(variant), 'Only acquired B/C diagnostics are supported');
mkdirSync(out, { recursive: true });
const report = { checks: [], captures: [], sources: {}, modes: {} };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const log = stage => {
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
};
for (const file of ['fir_tree_01_1k.gltf', 'fir_tree_01.bin']) report.sources[file] = hash(readFileSync(resolve(acquired, file)));
for (const file of ['tools/vegetation-foliage-evidence.mjs', 'tools/vegetation-mature-optimize.mjs',
  'src/world/coastal-vegetation.js', 'src/world/assets/fir_tree_01/fir_tree_01_c_lod.gltf',
  'src/world/assets/fir_tree_01/fir_tree_01_c_lod.bin']) report.sources[file] = hash(readFileSync(resolve(root, file)));
const candidate = process.env.CANDIDATE_DIR && resolve(process.env.CANDIDATE_DIR);
const source = JSON.parse(readFileSync(candidate ? resolve(candidate, `fir_tree_01_${'abc'[variant]}_lod.gltf`) :
  resolve(acquired, 'fir_tree_01_1k.gltf')));
if (!candidate) {
  source.scenes = [{ nodes: [0] }]; source.scene = 0;
  source.nodes = [{ ...source.nodes[variant], mesh: 0 }]; delete source.nodes[0].translation;
  source.meshes = [source.meshes[variant]];
}
report.selectedSource = source.nodes[0].name;
// Copy the referenced supplier buffer views byte-for-byte, not all three
// display variants. This diagnostic extraction does not simplify geometry.
const binary = readFileSync(candidate ? resolve(candidate, source.buffers[0].uri) : resolve(acquired, 'fir_tree_01.bin'));
report.comparedBinarySHA256 = hash(binary);
const views = new Set(source.meshes[0].primitives.flatMap(p =>
  [...Object.values(p.attributes), p.indices].map(id => source.accessors[id].bufferView)));
const sourceBuffers = [];
source.buffers = [];
for (const id of views) {
  const view = source.bufferViews[id];
  const bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  view.buffer = sourceBuffers.length; view.byteOffset = 0;
  source.buffers.push({ uri: `${origin}/__fir-source/${sourceBuffers.length}.bin`, byteLength: bytes.length });
  sourceBuffers.push(bytes);
}
source.images.forEach(i => { i.uri = `${origin}/__fir-source/${i.uri}`; });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 180000 });
try {
  for (const csm of [false, true]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('/__fir-source/')) {
        const name = r.url().split('/__fir-source/')[1];
        return r.respond({ status: 200, contentType: name.endsWith('.bin') ? 'application/octet-stream' : 'image/jpeg',
          body: name.endsWith('.bin') ? sourceBuffers[Number(name.slice(0,-4))] : readFileSync(resolve(acquired, name)) });
      }
      return r.url().includes('/@vite/client') ? r.respond({ status: 200,
        contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' }) : r.continue();
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${origin}/?q=high&vegetation=mature${csm ? '&shadows=trial' : ''}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    await page.evaluate(async () => {
      __pause(true); await __world.collision.assetsReady; await __world.map.group.userData.vegetationReady;
      await window.__renderingReadyPromise; __setTime(4.5); __pause(true);
      __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
      window.__fir = __world.map.group.getObjectByName('coastal-vegetation-trial');
      window.__originalGeometry = new Map();
      window.__originalMaterial = new Map();
      window.__originalTree = __fir.children[0].children[0];
      __fir.children[0].traverse(o => { if (o.isMesh) __originalGeometry.set(o, o.geometry); });
    });
    log(`ready-${csm}`);
    const capture = async (mode, name, pos, target) => {
      const metadata = await page.evaluate(({ pos, target, profile }) => {
        if (pos) __cam(pos, target);
        const { renderer, scene, camera } = __three;
        renderer.info.autoReset = false; renderer.info.reset();
        __coastShadows?.update(); renderer.render(scene, camera);
        const costs = { ...renderer.info.render }; renderer.info.autoReset = true;
        let submission;
        if (profile) {
          const samples=[];
          for(let i=0;i<35;i++){
            const start=performance.now();__coastShadows?.update();renderer.render(scene,camera);
            if(i>=5)samples.push(performance.now()-start);
          }
          samples.sort((a,b)=>a-b);
          submission={samples:30,medianMs:samples[15],p95Ms:samples[28],note:'Headless CPU plus GL submission, not GPU time or FPS'};
        }
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          dragonState: { quaternion:__dragon.instance.group.quaternion.toArray(),
            heading:__dragon.instance.flight.heading,pitch:__dragon.instance.flight.pitch,
            roll:__dragon.instance.flight.roll,speed:__dragon.instance.flight.speed,
            controls:Object.fromEntries(Object.entries(__dragon.instance.controls).filter(([,v])=>typeof v==='number'||typeof v==='boolean')) },
          camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
          lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray()]),
          costs, submission, memory: { ...renderer.info.memory }, collision: __world.collision.triCount };
      }, { pos, target, profile:name==='whole' });
      const path = resolve(out, `${mode}-${csm ? 'csm' : 'normal'}-${name}.png`);
      await page.screenshot({ path });
      report.captures.push({ mode, csm, name, path, sha256: hash(readFileSync(path)), metadata });
      log(`capture-${mode}-${csm}-${name}`);
    };
    const shots = async mode => {
      for (const [name, pos, target] of [
        ['whole', [13, 24, 618], [26, 17, 588]],
        ['coast', [0, 41, 654], [30, 17, 584]],
        ['backlit', [40, 25, 558], [26, 17, 588]],
      ]) await capture(mode, name, pos, target);
    };
    await shots('installed');
    const diagnostic = await page.evaluate(async ({ json, variant }) => {
      const module = await (await fetch('/src/world/coastal-vegetation.js')).text();
      const loaderURL = module.match(/import \{ GLTFLoader \} from "([^"]+)"/)[1];
      const { GLTFLoader } = await import(loaderURL);
      const start = performance.now();
      const gltf = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
      window.__sourceFir = gltf.scene;
      const originals = [];
      gltf.scene.traverse(o => { if (o.isMesh) originals.push(o); });
      const materialState = m => {
        const textures = {};
        for (const [k,t] of Object.entries(m)) if (t?.isTexture) {
          const canvas = document.createElement('canvas'); canvas.width=t.image.width; canvas.height=t.image.height;
          const ctx=canvas.getContext('2d'); ctx.drawImage(t.image,0,0);
          let h=2166136261; for(const b of ctx.getImageData(0,0,canvas.width,canvas.height).data) h=Math.imul(h^b,16777619)>>>0;
          textures[k]={pixels:h,colorSpace:t.colorSpace,channel:t.channel,wrap:[t.wrapS,t.wrapT],
            repeat:t.repeat.toArray(),offset:t.offset.toArray(),rotation:t.rotation};
        }
        return { name:m.name,color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,
          transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,side:m.side,
          vertexColors:m.vertexColors,normalScale:m.normalScale.toArray(),textures };
      };
      const attributes = g => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => {
        let min = Infinity, max = -Infinity, sum = 0;
        for (const v of a.array) { min = Math.min(min, v); max = Math.max(max, v); sum += v; }
        return [k, { count: a.count, itemSize: a.itemSize, normalized: a.normalized, min, max, mean: sum / a.array.length }];
      }));
      const rows = [];
      __fir.children[0].traverse(o => {
        if (!o.isMesh) return;
        const src = originals.find(s => s.material.name === o.material.name) ??
          originals.find(s => s.material.name === 'fir_tree_01_trunk_b');
        rows.push({ material: o.material.name, installedTriangles: o.geometry.index.count / 3,
          sourceTriangles: src.geometry.index.count / 3, installed: attributes(o.geometry), source: attributes(src.geometry),
          materialEqual: JSON.stringify(materialState(o.material)) === JSON.stringify(materialState(src.material)),
          installedMaterial: materialState(o.material), sourceMaterial: materialState(src.material),
          alpha: { transparent: src.material.transparent, opacity: src.material.opacity, alphaTest: src.material.alphaTest,
            vertexColors: src.material.vertexColors, side: src.material.side, map: src.material.map?.image?.src } });
        o.geometry = src.geometry;
        __originalMaterial.set(o, o.material);
        o.material = src.material;
      });
      const { THREE } = __three;
      if (variant !== 2) {
        const wrapper = __fir.children[0];
        wrapper.remove(__originalTree);
        const tree = gltf.scene.children[0].clone(true);
        const box = new THREE.Box3().setFromObject(tree);
        tree.position.y = -box.min.y;
        wrapper.add(tree);
        tree.traverse(o => { if(o.isMesh) { o.castShadow=true; o.receiveShadow=true; } });
      }
      __fir.updateMatrixWorld(true);
      const { createCollision } = await import('/src/world/collision.js');
      const trunks=[];
      __fir.traverse(o => { if (/^fir_tree_01_trunk_[bc]$/.test(o.material?.name)) trunks.push(o); });
      const terrain=__world.map.terrain.clone(false); terrain.userData={};
      terrain.matrixWorld.copy(__world.map.terrain.matrixWorld);
      window.__rebuildFirCollision = () => {
        const rendered=[];
        __fir.updateMatrixWorld(true);
        __fir.traverse(o => { if (/^fir_tree_01_trunk_[bc]$/.test(o.material?.name)) rendered.push(o); });
        const index=createCollision({sources:[__world.marks.group,__world.rocks.mesh,
          ...(__world.map.coast?[__world.map.coast.group]:[]),...rendered],terrain});
        Object.defineProperties(__world.collision,Object.getOwnPropertyDescriptors(index));
        return index;
      };
      const index=__rebuildFirCollision();
      const exact = [];
      const v=new THREE.Vector3();
      for(const trunk of trunks){
        let maxError=0, samples=0;
        for(let i=0;i<trunk.geometry.attributes.position.count;i+=37){
          v.fromBufferAttribute(trunk.geometry.attributes.position,i).applyMatrix4(trunk.matrixWorld);
          const distance=index.nearest(v,.01);
          if(distance<0) throw new Error('Missing source rendered trunk');
          maxError=Math.max(maxError,distance); samples++;
        }
        exact.push({material:trunk.material.name,maxError,samples,triangles:trunk.geometry.index.count/3});
      }
      const box=new THREE.Box3().setFromObject(__fir.children[0]);
      return { rows, loadMs: performance.now() - start, bounds:{min:box.min.toArray(),max:box.max.toArray()},
        transform:{position:__fir.children[0].position.toArray(),yaw:__fir.children[0].rotation.y,scale:__fir.children[0].scale.toArray()},
        exactTrunks:exact, collisionTriangles:index.triCount };
    }, { json: source, variant });
    report.modes[csm ? 'csm' : 'normal'] = diagnostic;
    log(`source-loaded-${csm}`);
    const sourceMode = candidate ? 'candidate-B' : variant === 2 ? 'source-C' : 'source-B';
    await shots(sourceMode);
    // Coverage diagnostic uses source/installed triangles projected at the same
    // real-game camera. Natural game captures above remain the visual evidence.
    report.modes[csm ? 'csm' : 'normal'].coverage = await page.evaluate(() => {
      const { THREE, camera } = __three;
      __cam([13, 24, 618], [26, 17, 588]); __fir.updateMatrixWorld(true);
      const v = new THREE.Vector3(), p = [];
      const measure = (mesh, geometry) => {
        const a = geometry.attributes.position, index = geometry.index.array;
        const pixels = new Uint8Array(1600 * 900);
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(mesh.matrixWorld).project(camera);
          p[i] = [(v.x + 1) * 800, (1 - v.y) * 450];
        }
        let area = 0;
        for (let i = 0; i < index.length; i += 3) {
          const [a,b,c] = [p[index[i]], p[index[i+1]], p[index[i+2]]];
          const cross = (u,v,x,y) => (v[0]-u[0])*(y-u[1])-(v[1]-u[1])*(x-u[0]);
          const signed = cross(a,b,c[0],c[1]); area += Math.abs(signed) / 2;
          if (!signed) continue;
          for (let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))); y<=Math.min(899,Math.ceil(Math.max(a[1],b[1],c[1]))); y++)
            for (let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))); x<=Math.min(1599,Math.ceil(Math.max(a[0],b[0],c[0]))); x++) {
              const s=[cross(a,b,x+.5,y+.5),cross(b,c,x+.5,y+.5),cross(c,a,x+.5,y+.5)];
              if (s.every(v=>v>=0)||s.every(v=>v<=0)) pixels[y*1600+x]=1;
            }
        }
        return { projectedTriangleArea: area, coveredPixels: pixels.reduce((n,v)=>n+v,0) };
      };
      let needle;
      __fir.children[0].traverse(o => { if (o.material?.name === 'fir_tree_01_twig') needle = o; });
      const originalNeedle = [...__originalGeometry.keys()].find(o => o.material.name === 'fir_tree_01_twig');
      return { source: measure(needle, needle.geometry), installed: measure(originalNeedle, __originalGeometry.get(originalNeedle)),
        note: 'Geometric union of projected needles; ignores transparency, occlusion and antialiasing, not an aesthetic gate.' };
    });
    if (process.env.SOURCE_FLIGHT) {
      await page.evaluate(() => { __key('shift', true); __cam([70, 44, 657], [40, 20, 602]); });
      for (let i = 0; i < 4; i++) {
        if (i) await page.evaluate(() => { __pause(false); __advanceFrame(.1); __pause(true); });
        await capture(sourceMode, `flight-${i}`);
      }
    }
    await page.evaluate(() => {
      const wrapper=__fir.children[0];
      if(wrapper.children[0]!==__originalTree){wrapper.clear();wrapper.add(__originalTree);}
      for (const [mesh, geometry] of __originalGeometry) {mesh.geometry = geometry;mesh.material=__originalMaterial.get(mesh);}
      __rebuildFirCollision();
    });
    report.modes[csm ? 'csm' : 'normal'].restoredCollision = await page.evaluate(() => __world.collision.triCount);
    if (!process.env.SOURCE_FLIGHT) {
      await page.evaluate(() => { __key('shift', true); __cam([70, 44, 657], [40, 20, 602]); });
      for (let i = 0; i < 4; i++) {
        if (i) await page.evaluate(() => { __pause(false); __advanceFrame(.1); __pause(true); });
        await capture('installed', `flight-${i}`);
      }
    }
    assert.deepEqual(errors, []);
    report.modes[csm ? 'csm' : 'normal'].disposal = await page.evaluate(() => {
      const resources = new Set(), geometry = new Set(), textures = new Set();
      const collect = root => root.traverse(o => {
        if(o.geometry){resources.add(o.geometry);geometry.add(o.geometry);}
        for(const m of [o.material].flat().filter(Boolean)){
          resources.add(m);
          for(const t of Object.values(m))if(t?.isTexture){resources.add(t);textures.add(t);}
        }
      });
      collect(__fir); collect(__sourceFir);
      const bytes=[...geometry].reduce((n,g)=>n+(g.index?.array.byteLength??0)+
        Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0),0);
      let disposed=0;resources.forEach(r=>r.addEventListener('dispose',()=>disposed++));
      const start=performance.now();
      __fir.userData.dispose();__fir.userData.dispose();
      const sourceResources=new Set();
      __sourceFir.traverse(o=>{
        if(o.geometry)sourceResources.add(o.geometry);
        for(const m of [o.material].flat().filter(Boolean)){
          sourceResources.add(m);for(const t of Object.values(m))if(t?.isTexture)sourceResources.add(t);
        }
      });
      sourceResources.forEach(r=>r.dispose());
      __coastShadows?.update();__three.renderer.render(__three.scene,__three.camera);
      return {resources:resources.size,disposed,geometryBytesIncludingDiagnostic:bytes,uniqueGeometries:geometry.size,
        textureObjects:textures.size,sourceImages:new Set([...textures].map(t=>t.image)).size,
        collision:__world.collision.triCount,children:__fir.children.length,ms:performance.now()-start,
        memory:{...__three.renderer.info.memory}};
    });
    const disposal=report.modes[csm ? 'csm' : 'normal'].disposal;
    assert.equal(disposal.resources,disposal.disposed,'Every installed and diagnostic resource disposes once');
    assert.equal(disposal.collision,340933,'No ghost diagnostic or installed trunks');
    assert.equal(disposal.children,0);
    report.checks.push({name:`${csm?'csm':'normal'} exact trunk restoration and disposal`,passed:true});
    await page.close(); log(`complete-${csm}`);
  }
  if (process.env.LIFECYCLE) for (const mode of ['fallback','timeout','cancel']) {
    const page=await browser.newPage();
    await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
    await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
    await page.setRequestInterception(true);
    page.on('request',r=>{
      if(r.url().includes('/@vite/client'))return r.respond({status:200,contentType:'application/javascript',
        body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
      if(r.url().includes('fir_tree_01_c_lod.bin')){
        if(mode==='fallback')return r.abort();
        setTimeout(()=>r.continue().catch(()=>{}),6000);return;
      }
      return r.continue();
    });
    await page.goto(`${origin}/?q=high&vegetation=mature`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction('window.__ready',{polling:100,timeout:90000});
    const data=await page.evaluate(async mode=>{
      __pause(true);
      while(!__world.map.group.getObjectByName('coastal-vegetation-trial'))await new Promise(r=>setTimeout(r,10));
      const group=__world.map.group.getObjectByName('coastal-vegetation-trial');
      if(mode==='cancel')group.userData.dispose();
      await __world.collision.assetsReady;await __world.map.group.userData.vegetationReady;
      const state=structuredClone(group.userData.state);
      group.userData.dispose();group.userData.dispose();
      return {state,collision:__world.collision.triCount,children:group.children.length};
    },mode);
    assert.equal(data.state.status,mode==='cancel'?'disposed':'fallback');
    assert.equal(data.collision,340933);assert.equal(data.children,0);
    report.modes[mode]=data;report.checks.push({name:`real ${mode}`,passed:true});
    await page.close();log(`lifecycle-${mode}`);
  }
  if(variant===2 && !candidate) {
    assert(report.modes.normal.rows.every(r=>r.materialEqual),'Source material/map pixels match installed');
    assert(report.modes.normal.coverage.source.coveredPixels > report.modes.normal.coverage.installed.coveredPixels * 1.8,
      'Reproduce the installed needle coverage loss, not an acceptance test');
    report.checks.push({name:'reproduced crown coverage loss with source-identical materials',passed:true});
  }
  for (const c of report.captures.filter(c => c.mode !== 'installed' && !c.name.startsWith('flight-'))) {
    const before = report.captures.find(b => b.mode === 'installed' && b.csm === c.csm && b.name === c.name);
    for (const k of ['time','dragon','dragonState','camera','lights']) assert.deepEqual(c.metadata[k], before.metadata[k]);
  }
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { log('finished'); await browser.close(); }
console.log(JSON.stringify({ status: report.status, failure: report.failure, captures: report.captures.length }));
