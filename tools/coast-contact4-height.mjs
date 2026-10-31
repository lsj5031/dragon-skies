import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'],
});
const report = { errors: [] };
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.goto(`${process.env.ORIGIN ?? 'http://127.0.0.1:5199'}/?q=high`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready');
  report.height = await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    const { THREE, renderer } = __three, { terrain, coast, heightAt } = __world.map;
    const { createTerrainEnvelope } = await import('/src/world/collision.js');
    const floor = createTerrainEnvelope(terrain);
    const { texture, bounds } = terrain.userData.shore;
    const samples = [], intersections = [];
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const rock of coast.group.children) {
      rock.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rock);
      for (let j = 0; j <= 16; j++) for (let i = 0; i <= 16; i++)
        samples.push([THREE.MathUtils.lerp(box.min.x, box.max.x, i / 16),
          THREE.MathUtils.lerp(box.min.z, box.max.z, j / 16)]);
      let found = 0;
      rock.traverse(o => {
        if (!o.isMesh || found >= 32) return;
        const pos = o.geometry.attributes.position, idx = o.geometry.index;
        for (let i = 0; i < idx.count && found < 32; i += 3) {
          a.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(o.matrixWorld);
          for (let k = 1; k < 3 && found < 32; k++) {
            b.fromBufferAttribute(pos, idx.getX(i + k)).applyMatrix4(o.matrixWorld);
            const da = a.y - heightAt(a.x, a.z), db = b.y - heightAt(b.x, b.z);
            if (da * db >= 0) continue;
            let lo = 0, hi = 1;
            for (let n = 0; n < 20; n++) {
              const t = (lo + hi) / 2;
              p.lerpVectors(a, b, t);
              if ((p.y - heightAt(p.x, p.z)) * da > 0) lo = t; else hi = t;
            }
            p.lerpVectors(a, b, (lo + hi) / 2);
            const renderedY = floor.floor(new THREE.Vector3(p.x, -100, p.z), 0);
            intersections.push({ world: p.toArray(), heightAt: heightAt(p.x, p.z), renderedY });
            samples.push([p.x, p.z]); found++;
          }
        }
      });
    }
    const data = new Float32Array(samples.length * 4);
    samples.forEach(([x, z], i) => { data[i * 4] = x; data[i * 4 + 1] = z; });
    const coords = new THREE.DataTexture(data, samples.length, 1, THREE.RGBAFormat, THREE.FloatType);
    coords.needsUpdate = true;
    const material = new THREE.ShaderMaterial({
      uniforms: { points: { value: coords }, ground: { value: texture },
        bounds: { value: bounds }, size: { value: texture.image.width }, count: { value: samples.length } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
        uniform sampler2D points, ground;
        uniform vec4 bounds;
        uniform float size, count;
        void main() {
          vec2 world = texture2D(points, vec2(gl_FragCoord.x / count, 0.5)).rg;
          vec2 uv = (world - bounds.xy) / bounds.zw;
          vec2 rg = texture2D(ground, (uv * (size - 1.0) + 0.5) / size).rg;
          float y = (rg.r * 256.0 + rg.g) / 257.0 * 320.0 - 32.0;
          gl_FragColor = vec4(y, 0., 0., 1.);
        }`,
    });
    const scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);
    const target = new THREE.WebGLRenderTarget(samples.length, 1, { type: THREE.FloatType });
    const prior = renderer.getRenderTarget();
    renderer.setRenderTarget(target); renderer.render(scene, new THREE.Camera());
    const gpu = new Float32Array(samples.length * 4);
    renderer.readRenderTargetPixels(target, 0, 0, samples.length, 1, gpu);
    renderer.setRenderTarget(prior);
    // Decode the actual bytes with ideal bilinear filtering separately from
    // the GPU's finite-precision normalized RG8 texture filtering.
    const packedHeight = (x, z) => {
      const n = texture.image.width, bytes = texture.image.data;
      const fx = (x - bounds.x) / bounds.z * (n - 1);
      const fz = (z - bounds.y) / bounds.w * (n - 1);
      const ix = Math.floor(fx), iz = Math.floor(fz);
      const at = (i, j) => {
        const k = (j * n + i) * 4;
        return (bytes[k] * 256 + bytes[k + 1]) / 65535 * 320 - 32;
      };
      return THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(at(ix, iz), at(ix + 1, iz), fx - ix),
        THREE.MathUtils.lerp(at(ix, iz + 1), at(ix + 1, iz + 1), fx - ix), fz - iz);
    };
    const rows = samples.map(([x, z], i) => ({
      x, z, gpuY: gpu[i * 4], heightAt: heightAt(x, z),
      packedY: packedHeight(x, z),
      renderedY: floor.floor(new THREE.Vector3(x, -100, z), 0),
    }));
    target.dispose(); quad.geometry.dispose(); material.dispose(); coords.dispose();
    return { rows, intersections,
      maxPackedHeightError: Math.max(...rows.map(r => Math.abs(r.packedY - r.heightAt))),
      maxGpuHeightError: Math.max(...rows.map(r => Math.abs(r.gpuY - r.heightAt))),
      maxGpuRenderedError: Math.max(...rows.map(r => Math.abs(r.gpuY - r.renderedY))),
      maxIntersectionRenderedError: Math.max(...intersections.map(r => Math.abs(r.world[1] - r.renderedY))),
      bounds: bounds.toArray(), textureSize: texture.image.width };
  });
  assert.equal(report.errors.length, 0);
  assert.equal(report.height.intersections.length, 96);
  assert(report.height.maxPackedHeightError <= 160 / 65535 + 1e-6, 'byte decode agrees within 16-bit height quantization');
  // This diagnostic bounds the observed platform sampling discrepancy, not
  // an assertion that RG8 hardware filtering has 16-bit arithmetic precision.
  assert(report.height.maxGpuHeightError < 0.1, 'GPU height discrepancy is below 10 cm, not a multi-meter skirt');
  assert(report.height.maxIntersectionRenderedError < 0.02, 'actual scan triangles intersect rendered ground');
  console.log(JSON.stringify({ ...report.height, rows: report.height.rows.length, intersections: report.height.intersections.length }));
} catch (e) {
  report.failure = e.stack; console.error(e); process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, 'height-contract.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
