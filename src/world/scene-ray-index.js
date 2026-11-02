import * as THREE from 'three';
import { Octree } from 'three/addons/math/Octree.js';

// Camera-only adapter over Three's maintained local-space triangle octree.
// Body collision's heightfield/closed-solid grid has different semantics and
// deliberately excludes foliage; it is not a rendered-scene ray index.
export function createSceneRayIndex(sources) {
  const geometries = new Map(), records = [], fallback = [];
  const local = new THREE.Ray(), point = new THREE.Vector3(), worldPoint = new THREE.Vector3();
  const stats = { queries: 0, objectTests: 0, nodeTests: 0, triangleTests: 0,
    fallbackQueries: 0, queryMs: 0, buildMs: 0, geometries: 0, instances: 0 };
  const intersectsBox = local.intersectsBox;
  local.intersectsBox = function (box) { stats.nodeTests++; return intersectsBox.call(this, box); };
  let disposed = false;
  const stamp = g => {
    const p = g.attributes.position, data = p.data ?? p, i = g.index;
    return [p, data.array, data.version, p.count, i, i?.array, i?.version, i?.count];
  };
  function release(geometry) {
    const cached = geometries.get(geometry);
    if (!cached) return;
    cached.tree.clear(); geometry.removeEventListener('dispose', cached.release);
    geometries.delete(geometry);
  }
  function treeFor(geometry) {
    const key = stamp(geometry), cached = geometries.get(geometry);
    if (cached && key.every((v, i) => v === cached.key[i])) return cached.tree;
    release(geometry);
    const begin = performance.now(), tree = new Octree();
    const p = geometry.attributes.position, index = geometry.index, count = index?.count ?? p.count;
    for (let i = 0; i < count; i += 3) {
      const vertices = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, index ? index.getX(i + k) : i + k));
      const triangle = new THREE.Triangle(...vertices); triangle.start = i;
      tree.addTriangle(triangle);
    }
    tree.build();
    const onDispose = () => release(geometry);
    geometry.addEventListener('dispose', onDispose);
    geometries.set(geometry, { key, tree, release: onDispose });
    stats.buildMs += performance.now() - begin;
    return tree;
  }
  function sync() {
    if (disposed) throw Error('Scene ray index has been disposed');
    records.length = 0; fallback.length = 0;
    const seen = new Set(), used = new Set(), instance = new THREE.Matrix4();
    const useFallback = object => {
      fallback.push(object);
      object.traverse(child => { if (child !== object) seen.add(child); });
    };
    for (const source of sources) {
      source.updateWorldMatrix(true, true);
      source.traverse(object => {
        if (seen.has(object)) return; seen.add(object);
        if (typeof object.raycast !== 'function' || object.raycast === THREE.Object3D.prototype.raycast) return;
        if (!object.isMesh) { useFallback(object); return; }
        const g = object.geometry, p = g?.attributes.position, range = g?.drawRange;
        const standard = object.raycast === (object.isInstancedMesh ? THREE.InstancedMesh.prototype.raycast : THREE.Mesh.prototype.raycast);
        if (!p || !standard || object.isSkinnedMesh || object.morphTargetInfluences?.some(v => v !== 0) ||
            (g.index?.count ?? p.count) % 3 ||
            range.start % 3 || (Number.isFinite(range.count) && range.count % 3) ||
            g.groups.some(group => group.start % 3 || group.count % 3)) {
          useFallback(object); return;
        }
        const tree = treeFor(g); used.add(g);
        const count = object.isInstancedMesh ? object.count : 1;
        for (let i = 0; i < count; i++) {
          const matrix = object.matrixWorld.clone();
          if (object.isInstancedMesh) { object.getMatrixAt(i, instance); matrix.multiply(instance); }
          const determinant = matrix.determinant();
          if (determinant === 0) { useFallback(object); break; }
          const box = tree.bounds.clone().applyMatrix4(matrix);
          box.expandByScalar(1e-7 + 16 * Number.EPSILON * Math.max(1, box.min.length(), box.max.length()));
          records.push({ object, geometry: g, tree, matrix, inverse: matrix.clone().invert(), box });
        }
      });
    }
    for (const g of geometries.keys()) if (!used.has(g)) release(g);
    stats.geometries = geometries.size; stats.instances = records.length;
  }
  const candidates = [];
  function blocked(raycaster) {
    if (disposed) throw Error('Scene ray index has been disposed');
    const begin = performance.now(); stats.queries++;
    try {
      for (const record of records) {
        if (!record.object.layers.test(raycaster.layers)) continue;
        stats.objectTests++;
        if (!raycaster.ray.intersectsBox(record.box)) continue;
        local.copy(raycaster.ray).applyMatrix4(record.inverse);
        candidates.length = 0; record.tree.getRayTriangles(local, candidates);
        const g = record.geometry, material = record.object.material;
        if (material === undefined) continue;
        for (const triangle of candidates) {
          const start = triangle.start;
          if (start < g.drawRange.start || start >= g.drawRange.start + g.drawRange.count) continue;
          const materials = Array.isArray(material) ? g.groups.filter(group =>
            start >= group.start && start < group.start + group.count).map(group => material[group.materialIndex]) : [material];
          for (const m of materials) {
            if (!m) continue;
            stats.triangleTests++;
            const hit = m.side === THREE.BackSide ?
              local.intersectTriangle(triangle.c, triangle.b, triangle.a, true, point) :
              local.intersectTriangle(triangle.a, triangle.b, triangle.c, m.side === THREE.FrontSide, point);
            if (!hit) continue;
            worldPoint.copy(point).applyMatrix4(record.matrix);
            const distance = raycaster.ray.origin.distanceTo(worldPoint);
            if (distance >= raycaster.near && distance <= raycaster.far) return true;
          }
        }
      }
      for (const object of fallback) {
        stats.fallbackQueries++;
        if (raycaster.intersectObject(object, true).length) return true;
      }
      return false;
    } finally { stats.queryMs += performance.now() - begin; }
  }
  function dispose() {
    if (disposed) return;
    for (const g of geometries.keys()) release(g);
    records.length = 0; fallback.length = 0; candidates.length = 0;
    stats.geometries = 0; stats.instances = 0; disposed = true;
  }
  return { sync, blocked, dispose, stats };
}
