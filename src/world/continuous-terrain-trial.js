import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from './collision.js';
import { disposeBoulders } from './coastal-boulders.js';

// Dev-only continuous-terrain study; original GLB bytes and release stay intact.
export function createContinuousTerrainTrial({ heightAt }) {
  const group = new THREE.Group();
  group.name = 'continuous-terrain';
  group.visible = false;
  const scale = 12, x = -420, z = 420;
  const state = { status: 'loading', source: 'Kenney Nature Kit 2.1', scale,
    adaptation: 'uniform scale; roots sampled from actual continuous terrain; trial-only matte ground', origin: [x, heightAt(x, z), z] };
  const sources = new Map(), controller = new AbortController();
  let disposed = false, restore, canvas, trialMaterial;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort();
    restore?.();
    trialMaterial?.dispose();
    const owned = new THREE.Group();
    for (const source of sources.values()) owned.add(source);
    disposeBoulders(owned);
    group.clear();
    group.visible = false;
    state.status = 'disposed';
    canvas?.removeEventListener('webglcontextlost', dispose);
    group.removeEventListener('removed', dispose);
  };
  group.addEventListener('removed', dispose);
  const ready = (async () => {
    let timer;
    try {
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      await window.__world.collision.assetsReady;
      if (disposed) return state;
      timer = setTimeout(() => controller.abort(), 5000);
      const names = ['tree_oak', 'tree_pineRoundA', 'rock_largeA', 'rock_largeD'];
      const downloads = names.map(async name => {
        const response = await fetch(`/asset-trial-kit23/models/${name}.glb`, { signal: controller.signal });
        if (!response.ok) throw Error(`Nature kit HTTP ${response.status}`);
        const source = (await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')).scene;
        if (disposed || controller.signal.aborted) {
          disposeBoulders(source);
          throw Error('Nature kit load expired');
        }
        sources.set(name, source);
      });
      try { await Promise.all(downloads); }
      catch (error) {
        controller.abort();
        await Promise.allSettled(downloads);
        throw error;
      }
      clearTimeout(timer);
      const add = (name, dx, y, dz, yaw = 0) => {
        const object = sources.get(name).clone(true);
        object.name = name;
        object.scale.setScalar(scale);
        object.position.set(x + dx, y, z + dz);
        object.rotation.y = yaw;
        group.add(object);
        return object;
      };
      const map = window.__world.map;
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      map.terrain.updateWorldMatrix(true, false);
      const plant = (name, dx, dz, yaw, burial) => {
        ray.set(new THREE.Vector3(x + dx, 1000, z + dz), down);
        const hit = ray.intersectObject(map.terrain, false)[0];
        if (!hit) throw Error('Missing continuous terrain support');
        const source = sources.get(name);
        const bottom = new THREE.Box3().setFromObject(source).min.y * scale;
        const object = add(name, dx, hit.point.y - bottom - burial, dz, yaw);
        object.userData.support = { ground: hit.point.y, bottom: hit.point.y - burial, burial };
      };
      for (const [dx, dz, yaw] of [[-23,-20,1.4],[22,-22,.6],[-27,5,.8],[27,4,2.5],[-12,-6,.2],[12,-6,1.2]])
        plant(dx < 0 ? 'tree_oak' : 'tree_pineRoundA', dx, dz, yaw, .2);
      for (const [dx,dz,yaw] of [[-19,-7,.2],[18,-8,1.2],[-12,2,.7],[12,2,2.1],[-4,-15,.4],[7,-16,1.6],[-29,-7,2.3],[29,-9,.9]])
        plant('rock_largeD', dx, dz, yaw, .7);
      for (const [dx,dz] of [[-21,10],[23,10],[-32,-17],[30,-23],[-7,5],[8,6]])
        plant('rock_largeA', dx, dz, .5, .3);
      state.instances = group.children.length;
      state.models = names;
      const { collision, marks, rocks } = window.__world;
      const terrain = map.terrain.clone(false);
      terrain.userData = {};
      terrain.matrixWorld.copy(map.terrain.matrixWorld);
      const release = [marks.group, rocks.mesh, ...(map.coast ? [map.coast.group] : [])];
      const rebuild = owned => {
        const index = createCollision({ terrain, sources: [...release, ...owned] });
        Object.defineProperties(collision, Object.getOwnPropertyDescriptors(index));
      };
      group.updateWorldMatrix(true, true);
      const before = collision.triCount;
      const originalIndex = Object.getOwnPropertyDescriptors(collision);
      const originalMaterial = map.terrain.material;
      trialMaterial = new THREE.MeshStandardMaterial({ color: 0x72856a, roughness: 1, metalness: 0, flatShading: true });
      restore = () => {
        Object.defineProperties(collision, originalIndex);
        map.terrain.material = originalMaterial;
      };
      rebuild([group]);
      map.terrain.material = trialMaterial;
      state.collisionTriangles = collision.triCount - before;
      canvas = window.__three.renderer.domElement;
      canvas.addEventListener('webglcontextlost', dispose);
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
