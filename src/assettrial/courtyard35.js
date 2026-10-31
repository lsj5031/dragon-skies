import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from '../world/collision.js';
import { disposeBoulders } from '../world/coastal-boulders.js';

// Complete author scene, static authored pose. No animation may outrun its
// exact triangle registration. This developer trial never changes release art.
export function createCourtyardTrial({ heightAt, maxExtent = 70, focus = 'roof', onEnter }) {
  const group = new THREE.Group();
  group.name = 'courtyard35-sponza';
  group.visible = false;
  const state = { status: 'loading', author: 'Frank Meinl / Crytek; Morgan McGuire', license: 'CC-BY-3.0' };
  const controller = new AbortController();
  let disposed = false, source, restore, canvas, credit;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort();
    group.visible = false;
    restore?.();
    disposeBoulders(group);
    group.clear();
    credit?.remove();
    canvas?.removeEventListener('webglcontextlost', dispose);
    group.removeEventListener('removed', dispose);
    state.status = 'disposed';
  };
  group.addEventListener('removed', dispose);
  const ready = (async () => {
    let timer;
    try {
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      const { collision, map, marks, rocks } = window.__world;
      await collision.assetsReady;
      if (disposed) return state;
      if (map.coast && map.coast.state.status !== 'loaded') throw Error('Release coast unavailable');
      const load = (async () => {
        const urls = [];
        try {
          const response = await fetch('/courtyard35/sponza.gltf', { signal: controller.signal });
          if (!response.ok) throw Error(`Sponza HTTP ${response.status}`);
          const json = await response.json();
          const items = [...json.buffers, ...json.images];
          const blobs = await Promise.all(items.map(async item => {
            const r = await fetch('/courtyard35/' + item.uri, { signal: controller.signal });
            if (!r.ok) throw Error(`Sponza resource HTTP ${r.status}`);
            return r.blob();
          }));
          items.forEach((item, i) => {
            item.uri = URL.createObjectURL(blobs[i]); urls.push(item.uri);
          });
          const gltf = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
          if (disposed || controller.signal.aborted) {
            disposeBoulders(gltf.scene);
            throw Error('Sponza load expired');
          }
          return gltf.scene;
        } finally { for (const url of urls) URL.revokeObjectURL(url); }
      })();
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Error('Sponza load timed out after 15000ms'));
        }, 15000);
      });
      source = await Promise.race([load, timeout]);
      clearTimeout(timer);
      if (disposed) { disposeBoulders(source); return state; }
      // Keep the entire authored courtyard, including its floor and exterior.
      const bounds = new THREE.Box3().setFromObject(source);
      const size = bounds.getSize(new THREE.Vector3());
      const scale = maxExtent / Math.max(size.x, size.z);
      source.scale.multiplyScalar(scale);
      const center = bounds.getCenter(new THREE.Vector3());
      const x = -425, z = 400;
      let floor = -Infinity;
      for (let dx = -maxExtent / 2; dx <= maxExtent / 2; dx += 2.5)
        for (let dz = -maxExtent / 2; dz <= maxExtent / 2; dz += 2.5)
          floor = Math.max(floor, heightAt(x + dx, z + dz));
      floor += 0.03;
      source.position.set(x - center.x * scale, floor - bounds.min.y * scale, z - center.z * scale);
      group.add(source);
      group.updateWorldMatrix(true, true);
      const placed = new THREE.Box3().setFromObject(group);
      // Fit the finite authored road to the existing ground along its actual
      // low-surface boundary, without a square proxy or terrain flattening.
      const edges = new Map(), a = new THREE.Vector3(), b = a.clone(), c = a.clone();
      const vertexKey = v => v.toArray().map(n => Math.round(n * 1e5)).join(',');
      source.traverse(o => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position, idx = o.geometry.index;
        for (let i = 0, n = idx?.count ?? p.count; i < n; i += 3) {
          a.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
          b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
          c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
          if (Math.max(a.y, b.y, c.y) > floor + 1.5 ||
              b.clone().sub(a).cross(c.clone().sub(a)).normalize().y < .95) continue;
          for (const [u, v] of [[a, b], [b, c], [c, a]]) {
            const key = [vertexKey(u), vertexKey(v)].sort().join('|');
            const edge = edges.get(key);
            if (edge) edge.count++;
            else edges.set(key, { count: 1, u: u.clone(), v: v.clone() });
          }
        }
      });
      const vertices = [];
      for (const { count, u, v } of edges.values()) {
        if (count !== 1) continue;
        const uy = Math.min(u.y, heightAt(u.x, u.z) - .1);
        const vy = Math.min(v.y, heightAt(v.x, v.z) - .1);
        vertices.push(u.x, u.y, u.z, v.x, v.y, v.z, u.x, uy, u.z,
          v.x, v.y, v.z, v.x, vy, v.z, u.x, uy, u.z);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();
      const foundation = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        color: '#514b40', roughness: 1, side: THREE.DoubleSide,
      }));
      foundation.name = 'fitted-road-foundation';
      group.add(foundation);
      state.foundationTriangles = vertices.length / 9;
      group.updateWorldMatrix(true, true);
      Object.assign(state, { scale, maxExtent, sourceDimensions: size.toArray(),
        dimensions: placed.getSize(new THREE.Vector3()).toArray(), origin: [x, floor, z],
        bounds: [placed.min.toArray(), placed.max.toArray()] });
      const terrain = map.terrain.clone(false);
      terrain.userData = {};
      terrain.matrixWorld.copy(map.terrain.matrixWorld);
      const descriptors = Object.getOwnPropertyDescriptors(collision);
      const start = performance.now();
      const index = createCollision({ terrain,
        sources: [marks.group, rocks.mesh, ...(map.coast ? [map.coast.group] : []), group] });
      state.registrationMs = performance.now() - start;
      state.collisionTriangles = index.triCount - collision.triCount;
      if (state.collisionTriangles <= 0) throw Error('Sponza solid registration empty');
      Object.defineProperties(collision, Object.getOwnPropertyDescriptors(index));
      restore = () => Object.defineProperties(collision, descriptors);
      canvas = window.__three.renderer.domElement;
      canvas.addEventListener('webglcontextlost', dispose);
      credit = document.createElement('div');
      credit.style.cssText = 'position:fixed;left:18px;top:72px;z-index:5;color:#fff;background:#15212be8;padding:8px;font:12px sans-serif';
      credit.innerHTML = 'Scene trial: Sponza by Frank Meinl / Crytek (2010), archive corrections by Morgan McGuire · <a href="https://creativecommons.org/licenses/by/3.0/" style="color:#ffe0ad">CC BY 3.0</a><br>McGuire archive distribution; converted/scaled/placed. Not release art.';
      const fly = document.createElement('button');
      fly.textContent = focus === 'atrium' ? 'Enter playable atrium' : 'Fly over courtyard';
      fly.onclick = onEnter ?? (() => {
        window.__teleport(x - (focus === 'atrium' ? 22 : 0),
          floor + (focus === 'atrium' ? 14 : 38), z, Math.PI / 2);
        window.__resume();
      });
      credit.append(document.createElement('br'), fly);
      document.body.append(credit);
      state.status = 'loaded';
      group.visible = true;
    } catch (error) {
      if (!disposed) {
        dispose();
        state.status = 'fallback';
        state.error = error.message;
      }
    } finally { clearTimeout(timer); }
    return state;
  })();
  group.userData = { state, ready, dispose };
  return group;
}
