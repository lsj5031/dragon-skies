import * as THREE from 'three';
import { trianglesWithinSkin } from './triangle-contact.js';
// Query current depth before world-leaf construction. Each owner is a fresh
// source triangle; descendants retain their full unchanged sphere padding.
function sourceTerrainDepth(spheres, matrix, ground, shift) {
  const scale = matrix.getMaxScaleOnAxis(), e = matrix.elements;
  const rows = [Math.hypot(e[0], e[4], e[8]), Math.hypot(e[1], e[5], e[9]),
    Math.hypot(e[2], e[6], e[10])];
  const point = new THREE.Vector3();
  let owner, depth = 0;
  const visit = (node, refined) => {
    point.copy(node.center).applyMatrix4(matrix).add(shift);
    // Descendant centers lie in the source convex hull. Their local radii
    // are at most its diameter plus .03. Row norms also cover affine shear.
    const branch = refined && node.terrainLeaf === false;
    const radius = Math.max(0, node.r - .03), padded = (2 * radius + .03) * scale;
    const ex = branch ? radius * rows[0] + padded : node.r * scale;
    const ey = branch ? radius * rows[1] + padded : node.r * scale;
    const ez = branch ? radius * rows[2] + padded : node.r * scale;
    const margin = 1e-7 + 16 * Number.EPSILON * Math.max(1,
      Math.abs(point.x) + ex, Math.abs(point.y) + ey, Math.abs(point.z) + ez);
    if (!ground.mayReach(point.x - ex - margin, point.x + ex + margin,
      point.z - ez - margin, point.z + ez + margin, point.y - ey - .015 - margin)) return;
    if (branch) {
      for (const child of node.children) visit(child, true);
    } else depth = Math.max(depth, ground.floor(point, node.r * scale) - point.y + .015);
  };
  for (const s of spheres) {
    const next = s.terrainOwner ?? s;
    if (next === owner) continue;
    owner = next;
    visit(s.terrainOwner ? owner.tight ?? owner : s, !!s.terrainOwner);
  }
  return depth;
}

const sourcePoses = new WeakMap();
const sourcePose = (p, idx) => {
  const data = p.data ?? p, old = sourcePoses.get(p);
  if (old && old.version === data.version && old.input === data.array &&
      old.count === p.count && old.index === idx && old.indexVersion === idx?.version &&
      old.indexInput === idx?.array && old.indexCount === idx?.count) return old;
  const positions = new Float64Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    positions[i*3] = p.getX(i); positions[i*3+1] = p.getY(i); positions[i*3+2] = p.getZ(i);
  }
  const indices = idx ? Uint32Array.from({length: idx.count}, (_, i) => idx.getX(i)) : null;
  const pose = {positions, indices, version: data.version, input: data.array, count: p.count,
    index: idx, indexVersion: idx?.version, indexInput: idx?.array, indexCount: idx?.count};
  sourcePoses.set(p, pose); return pose;
};
const materializeCover = record => {
  const frame = record.frame, source = record.source;
  const fill = (node, a, b, c) => {
    const index = frame.indices.get(node);
    if (index === undefined) return false;
    const world = frame.worlds[index];
    if (!world._centerReady) {
      world._center ??= new THREE.Vector3();
      world._center.copy(a).add(b).add(c).multiplyScalar(1 / 3).applyMatrix4(frame.matrix);
      world._centerReady = true; frame.materialized++;
    }
    return true;
  };
  if (!frame.accepted || !source.terrainOwner) {
    const point = record._center ??= new THREE.Vector3();
    if (!frame.accepted || source.start === undefined) point.copy(source.center);
    else {
      point.set(0, 0, 0);
      for (let i = source.start; i < source.end; i++) {
        const v = (frame.pose.indices ? frame.pose.indices[i] : i) * 3;
        point.x += frame.pose.positions[v]; point.y += frame.pose.positions[v+1]; point.z += frame.pose.positions[v+2];
      }
      point.multiplyScalar(1 / (source.end-source.start));
    }
    point.applyMatrix4(frame.matrix);
    record._centerReady = true; frame.materialized++; return;
  }
  const owner = source.terrainOwner, root = owner.tight ?? owner;
  const pose = frame.groups?.get(owner)?.pose ?? frame.pose, start = owner.start ?? owner.coverStart;
  const vertices = [0, 1, 2].map(i => {
    const v = (pose.indices ? pose.indices[start+i] : start+i) * 3;
    return new THREE.Vector3().fromArray(pose.positions, v);
  });
  const scratch = [];
  const visit = (node, a, b, c, depth) => {
    if (fill(node, a, b, c)) return;
    const mids = scratch[depth] ??= [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    if (owner.tight) {
      const u = node.edge === 0 ? a : node.edge === 1 ? b : c,
        v = node.edge === 0 ? b : node.edge === 1 ? c : a,
        w = node.edge === 0 ? c : node.edge === 1 ? a : b,
        mid = mids[0].copy(u).add(v).multiplyScalar(.5);
      visit(node.children[0], u, mid, w, depth+1);
      visit(node.children[1], mid, v, w, depth+1);
    } else {
      const ab = mids[0].copy(a).add(b).multiplyScalar(.5),
        bc = mids[1].copy(b).add(c).multiplyScalar(.5),
        ca = mids[2].copy(c).add(a).multiplyScalar(.5);
      visit(node.children[0], a, ab, ca, depth+1); visit(node.children[1], ab, b, bc, depth+1);
      visit(node.children[2], ca, bc, c, depth+1); visit(node.children[3], ab, bc, ca, depth+1);
    }
  };
  visit(root, ...vertices, 0);
};
// Accepted geometry generations and frontier identities own deferred centers.
// Exact midpoint replay is needed only when a previously clear owner is queried.
class AcceptedCoverFrame {
  constructor(legacy) {
    this.legacy = legacy; this.frame = null; this.replayed = 0;
    this.arenas = [[], []]; this.arenaIndex = 0;
  }
  peek(source) {
    const index = this.frame?.indices.get(source);
    return index === undefined ? this.legacy.get(source) : this.frame.worlds[this.frame.start + index];
  }
  get(source) {
    const record = this.peek(source);
    if (record?._acceptedApplied === false) {
      record.center.add(this.frame.offset);
      record._acceptedApplied = true;
      this.replayed++;
    }
    return record;
  }
  set(source, record) { this.legacy.set(source, record); }
  aggregate(source) {
    const frame = this.frame;
    if (!frame || (!source?.children && !source?.tight)) return;
    let aggregate = frame.aggregates?.get(source);
    if (aggregate) return aggregate;
    const bounds = new THREE.Box3(), point = new THREE.Vector3(), stack = [...(source.children ?? [])];
    if (source.tight) stack.push(source.tight);
    let count = 0, descendantRadius = 0;
    while (stack.length) {
      const node = stack.pop();
      if (frame.indices.has(node)) {
        const old = this.get(node), p = old.center, r = old.r;
        descendantRadius = Math.max(descendantRadius, r);
        bounds.expandByPoint(point.copy(p).addScalar(-r));
        bounds.expandByPoint(point.copy(p).addScalar(r));
        count++;
      } else if (node.children) stack.push(...node.children);
      else if (node.tight) stack.push(node.tight);
    }
    if (!count) return;
    const center = bounds.getCenter(new THREE.Vector3());
    const margin = 32 * Number.EPSILON * Math.max(1,
      bounds.min.manhattanLength(), bounds.max.manhattanLength());
    aggregate = {center, r: bounds.min.distanceTo(bounds.max) * .5 + margin,
      _acceptedApplied: true, descendantRadius};
    (frame.aggregates ??= new WeakMap()).set(source, aggregate);
    return aggregate;
  }
  previous(source, materialize = true) {
    // Immediate accepted ancestry takes precedence over dormant legacy leaves.
    for (let node = source; node; node = node.parent) {
      if (this.frame?.indices.has(node))
        return materialize ? this.get(node) : this.peek(node);
    }
    // A coarser current frontier must cover the last accepted descendants,
    // not the parent's older frozen pose. The bound is conservative.
    const aggregate = this.aggregate(source);
    if (aggregate) return aggregate;
    for (let node = source; node; node = node.parent) {
      const record = materialize ? this.get(node) : this.peek(node);
      if (record) return record;
    }
  }
  publish(frame) {
    let frozen = 0;
    if (frame.changed) {
      // Only publication may retire history. Rejected proposals leave every
      // accepted endpoint and its generation-owned aggregate intact.
      const refined = new Set();
      for (const source of frame.indices.keys()) {
        this.legacy.delete(source);
        if (this.frame?.indices.has(source)) continue;
        let ancestor = source.parent;
        while (ancestor && !this.frame?.indices.has(ancestor)) {
          this.legacy.delete(ancestor);
          ancestor = ancestor.parent;
        }
        if (ancestor) {
          this.legacy.delete(ancestor);
          refined.add(ancestor);
          continue;
        }
        const stack = [...(source.children ?? [])];
        if (source.tight) stack.push(source.tight);
        while (stack.length) {
          const node = stack.pop();
          this.legacy.delete(node);
          if (node.children) stack.push(...node.children);
          if (node.tight) stack.push(node.tight);
        }
      }
      for (const source of this.frame?.indices.keys() ?? []) {
        if (frame.indices.has(source)) continue;
        let ancestor = source.parent;
        while (ancestor && !frame.indices.has(ancestor)) ancestor = ancestor.parent;
        if (ancestor || refined.has(source)) continue;
        const old = this.get(source);
        this.legacy.set(source, {center: old.center.clone(), r: old.r});
        frozen++;
      }
    }
    this.frame = frame;
    frame.accepted = true;
    this.arenaIndex ^= 1;
    return frozen;
  }
  drain() {
    if (!this.frame) return;
    for (const source of this.frame.indices.keys()) {
      const old = this.get(source);
      this.legacy.set(source, {center: old.center.clone(), r: old.r});
    }
    this.frame = null;
  }
}
// An aggregate is discovery only. Pair its accepted source partition with the
// complete current fine cover; every corresponding material point stays inside
// these linearly interpolated balls. Unknown/exhausted work is never clear.
function sweptSourceTerrain(s, old, end, ground, spend, stats) {
  if (old.descendantRadius === undefined || !(s.saved instanceof AcceptedCoverFrame))
    return ground.sweep(old.center, old.r, end, s.r);
  const charge = () => {
    if (!spend()) { stats.exhausted = true; return false; }
    stats.work++; return true;
  };
  if (!charge()) return false;
  if (ground.sweep(old.center, old.r, end, s.r)) return true;
  const accepted = s.saved.frame, proposed = s.frame;
  const owner = s.source.terrainOwner ?? (s.source.tight ? s.source : null);
  const first = owner?.start ?? owner?.coverStart;
  const before = accepted?.groups?.get(owner)?.pose;
  const after = proposed?.groups?.get(owner)?.pose ?? proposed?.pose;
  // All old descendant centers and the current cover center are in these
  // corresponding source hulls. Expand by their full radii, not just skin.
  if (before && after && first !== undefined && accepted.groups.has(owner)) {
    const bounds = new THREE.Box3(), point = new THREE.Vector3();
    const move = end.clone().sub(s.center);
    let compatible = Number.isFinite(old.descendantRadius) && Number.isFinite(s.r);
    for (let i = 0; i < 3; i++) {
      const a = before.indices ? before.indices[first+i] : first+i;
      const b = after.indices ? after.indices[first+i] : first+i;
      if (!Number.isInteger(a) || a < 0 || a !== b ||
          a*3+2 >= before.positions.length || b*3+2 >= after.positions.length) {
        compatible = false; break;
      }
      point.fromArray(before.positions, a*3).applyMatrix4(accepted.matrix).add(accepted.offset);
      if (![point.x, point.y, point.z].every(Number.isFinite)) { compatible = false; break; }
      bounds.expandByPoint(point);
      point.fromArray(after.positions, b*3).applyMatrix4(proposed.matrix).add(move);
      if (![point.x, point.y, point.z].every(Number.isFinite)) { compatible = false; break; }
      bounds.expandByPoint(point);
    }
    const margin = 1e-7 + 16 * Number.EPSILON *
      Math.max(1, bounds.min.manhattanLength(), bounds.max.manhattanLength());
    bounds.expandByScalar(Math.max(old.descendantRadius, s.r) + margin);
    if (compatible && !ground.mayReach(bounds.min.x, bounds.max.x,
      bounds.min.z, bounds.max.z, bounds.min.y)) {
      stats.discharged++; return true;
    }
  }
  const stack = [...(s.source.children ?? [])];
  if (s.source.tight) stack.push(s.source.tight);
  let found = 0;
  while (stack.length) {
    if (!charge()) return false;
    const node = stack.pop();
    if (accepted.indices.has(node)) {
      const prior = s.saved.get(node);
      stats.refined++; found++;
      if (!ground.sweep(prior.center, prior.r, end, s.r)) {
        stats.blocked++; return false;
      }
    } else if (node.children) stack.push(...node.children);
    else if (node.tight) stack.push(node.tight);
    else { stats.unresolved++; return false; }
  }
  if (!found) stats.unresolved++;
  return found > 0;
}
const acceptedCoverPrototype = {
  get center() {
    if (!this._centerReady) materializeCover(this);
    return this._center;
  },
  get previous() { return this.saved.previous(this.source); }
};

// Registration can revisit the same static geometry (including terrain clones).
// Cache static geometry/index work, never flight histories. Shared triangle
// records need module-wide query stamps so interleaved indexes cannot collide.
const terrainCache = new WeakMap(), topologyCache = new WeakMap(), solidCache = new WeakMap();
// Baked buckets are immutable after registration; merging creates a new array.
// Share ordered range bounds just as we share the static triangle records.
const bucketBounds = new WeakMap();
const buildBucketBounds = bucket => {
  const nodes = [];
  const build = (start, end) => {
    const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const node = { start, end, bounds, next: 0, ray: false };
    nodes.push(node);
    if (end - start > 32) {
      const middle = Math.floor((start + end) / 2);
      const left = build(start, middle), right = build(middle, end);
      node.ray = left.ray || right.ray;
      for (let i = 0; i < 3; i++) {
        bounds[i] = Math.min(left.bounds[i], right.bounds[i]);
        bounds[i + 3] = Math.max(left.bounds[i + 3], right.bounds[i + 3]);
      }
    } else for (let i = start; i < end; i++) {
      const t = bucket[i];
      node.ray ||= !(t[12] < 0 || Math.abs(t[10]) < 1e-10);
      bounds[0] = Math.min(bounds[0], t[0], t[3], t[6]);
      bounds[1] = Math.min(bounds[1], t[13]);
      bounds[2] = Math.min(bounds[2], t[2], t[5], t[8]);
      bounds[3] = Math.max(bounds[3], t[0], t[3], t[6]);
      bounds[4] = Math.max(bounds[4], t[14]);
      bounds[5] = Math.max(bounds[5], t[2], t[5], t[8]);
    }
    node.next = nodes.length;
    return node;
  };
  build(0, bucket.length);
  bucketBounds.set(bucket, nodes);
  return nodes;
};
let query = 0;
const geometryStamp = geometry => {
  const p = geometry.attributes.position, i = geometry.index;
  const data = p.data ?? p;
  return [p, data.array, data.version, p.count, i, i?.array, i?.version, i?.count];
};
const sameStamp = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// Static rendered terrain is a triangulated heightfield, not a closed solid.
// Bake it separately so its open boundary never participates in containment.
export function createTerrainEnvelope(mesh, cell = 12) {
  mesh.updateWorldMatrix(true, false);
  const stamp = [...geometryStamp(mesh.geometry), ...mesh.matrixWorld.elements, cell];
  const cached = terrainCache.get(mesh.geometry);
  if (cached && sameStamp(cached.stamp, stamp)) return cached.envelope;
  const grid = new Map(), key = (x, z) => `${x},${z}`;
  const p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
  const v = new THREE.Vector3();
  for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) {
    const t = [];
    for (let j = 0; j < 3; j++) {
      v.fromBufferAttribute(p, idx ? idx.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld);
      t.push(v.x, v.y, v.z);
    }
    const nx = (t[4]-t[1])*(t[8]-t[2])-(t[5]-t[2])*(t[7]-t[1]);
    const ny = (t[5]-t[2])*(t[6]-t[0])-(t[3]-t[0])*(t[8]-t[2]);
    const nz = (t[3]-t[0])*(t[7]-t[1])-(t[4]-t[1])*(t[6]-t[0]);
    if (Math.abs(ny) < 1e-12) continue;
    const sx = -nx / ny, sz = -nz / ny;
    // Cache the plane gradient's norm with the immutable triangle. The floor
    // and sweep queries both need it on every visit; deriving it once here
    // removes a hypot from their per-triangle hot loops.
    t.push(sx, sz, Math.max(t[1], t[4], t[7]), Math.hypot(sx, 1, sz));
    for (let x = Math.floor(Math.min(t[0],t[3],t[6])/cell); x <= Math.floor(Math.max(t[0],t[3],t[6])/cell); x++)
      for (let z = Math.floor(Math.min(t[2],t[5],t[8])/cell); z <= Math.floor(Math.max(t[2],t[5],t[8])/cell); z++) {
        const k = key(x,z);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(t);
      }
  }
  // Terrain cells are immutable. Contiguous preorder ranges keep query order.
  const rangeCache = new WeakMap();
  const terrainRanges = bucket => {
    let nodes = rangeCache.get(bucket);
    if (nodes) return nodes;
    nodes = [];
    const build = (start, end) => {
      const node = { start, end, minX: Infinity, minZ: Infinity,
        maxX: -Infinity, maxZ: -Infinity, maxY: -Infinity, next: 0 };
      nodes.push(node);
      if (end - start > 32) {
        const middle = Math.floor((start + end) / 2);
        const left = build(start, middle), right = build(middle, end);
        node.minX = Math.min(left.minX, right.minX);
        node.minZ = Math.min(left.minZ, right.minZ);
        node.maxX = Math.max(left.maxX, right.maxX);
        node.maxZ = Math.max(left.maxZ, right.maxZ);
        node.maxY = Math.max(left.maxY, right.maxY);
      } else for (let i = start; i < end; i++) {
        const t = bucket[i];
        node.minX = Math.min(node.minX, t[0], t[3], t[6]);
        node.minZ = Math.min(node.minZ, t[2], t[5], t[8]);
        node.maxX = Math.max(node.maxX, t[0], t[3], t[6]);
        node.maxZ = Math.max(node.maxZ, t[2], t[5], t[8]);
        node.maxY = Math.max(node.maxY, t[11]);
      }
      node.next = nodes.length;
      return node;
    };
    build(0, bucket.length);
    rangeCache.set(bucket, nodes);
    return nodes;
  };  const near = (p, r) => {
    for (let x = Math.floor((p.x-r)/cell); x <= Math.floor((p.x+r)/cell); x++)
      for (let z = Math.floor((p.z-r)/cell); z <= Math.floor((p.z+r)/cell); z++)
        {
          const bucket = grid.get(key(x,z));
          if (bucket && terrainRanges(bucket)[0].maxY + r >= p.y) return true;
        }
    return false;
  };
  const mayReach = (minX, maxX, minZ, maxZ, lowerY) => {
    for (let x = Math.floor(minX/cell); x <= Math.floor(maxX/cell); x++)
      for (let z = Math.floor(minZ/cell); z <= Math.floor(maxZ/cell); z++)
        {
          const bucket = grid.get(key(x,z));
          if (bucket && terrainRanges(bucket)[0].maxY >= lowerY) return true;
        }
    return false;
  };
  const floor = (p, r) => {
    const r2 = r * r + 1e-9;
    let top = -Infinity;
    for (let x = Math.floor((p.x-r)/cell); x <= Math.floor((p.x+r)/cell); x++)
      for (let z = Math.floor((p.z-r)/cell); z <= Math.floor((p.z+r)/cell); z++) {
        const bucket = grid.get(key(x,z));
        if (!bucket) continue;
        const nodes = terrainRanges(bucket);
        for (let n = 0; n < nodes.length;) {
          const node = nodes[n];
          const bx = Math.max(node.minX-p.x,0,p.x-node.maxX);
          const bz = Math.max(node.minZ-p.z,0,p.z-node.maxZ);
          if ((node.maxY+r < p.y && top < p.y) || bx*bx+bz*bz > r2) {
            n = node.next; continue;
          }
          n++;
          if (node.end-node.start > 32) continue;
          for (let i = node.start; i < node.end; i++) {
            const t = bucket[i];
            if (t[11] + r < p.y && top < p.y) continue;
            const bx=Math.max(Math.min(t[0],t[3],t[6])-p.x,0,p.x-Math.max(t[0],t[3],t[6]));
            const bz=Math.max(Math.min(t[2],t[5],t[8])-p.z,0,p.z-Math.max(t[2],t[5],t[8]));
            if (bx*bx+bz*bz > r2) continue;
            const sx = t[9], sz = t[10], norm = t[12];
            // Unconstrained maximum of terrainY + lower-hemisphere height.
            const qx = p.x + r*sx/norm, qz = p.z + r*sz/norm;
            let positive = false, negative = false;
            for (let j = 0; j < 3; j++) {
              const a=j*3, b=((j+1)%3)*3;
              const e=(t[b]-t[a])*(qz-t[a+2])-(t[b+2]-t[a+2])*(qx-t[a]);
              positive ||= e > 1e-9; negative ||= e < -1e-9;
            }
            if (!(positive && negative)) {
              top = Math.max(top,t[1]+sx*(p.x-t[0])+sz*(p.z-t[2])+r*norm);
              continue;
            }
            // Otherwise the constrained maximum lies on a triangle edge.
            for (let j=0;j<3;j++) {
              const a=j*3,b=((j+1)%3)*3;
              const dx=t[b]-t[a],dz=t[b+2]-t[a+2],len=Math.hypot(dx,dz);
              if (len < 1e-12) continue;
              const ux=dx/len,uz=dz/len;
              const along=(p.x-t[a])*ux+(p.z-t[a+2])*uz;
              const cross=(p.x-t[a])*uz-(p.z-t[a+2])*ux;
              const rr=r*r-cross*cross;
              if (rr < 0) continue;
              const slope=(t[b+1]-t[a+1])/len;
              const reach=Math.sqrt(rr);
              const lo=Math.max(0,along-reach),hi=Math.min(len,along+reach);
              if (lo > hi) continue;
              const s=THREE.MathUtils.clamp(along+slope*Math.sqrt(rr/(1+slope*slope)),lo,hi);
              top=Math.max(top,t[a+1]+s*slope+Math.sqrt(Math.max(0,rr-(s-along)**2)));
            }
          }
        }
      }
    return top;
  };
  // A linear sphere sweep against a vertex/edge is quadratic. Keep this
  // helper out of sweep's per-triangle closure so each query does not allocate
  // a new function in the collision hot path.
  const quadraticHit = (x,y,z,vx,vy,vz,ar,dr,lo=0,hi=1) => {
    const A=vx*vx+vy*vy+vz*vz-dr*dr;
    const B=2*(x*vx+y*vy+z*vz-ar*dr);
    const C=x*x+y*y+z*z-ar*ar;
    const at=t=>(A*t+B)*t+C;
    let min=Math.min(at(lo),at(hi));
    if (A>1e-14) min=Math.min(min,at(THREE.MathUtils.clamp(-B/(2*A),lo,hi)));
    return min < -1e-9;
  };
  // Continuous sphere/triangle contact with linearly changing centre/radius.
  // Face contacts are linear; edge/vertex distance minus radius is quadratic.
  const sweep = (a, ar, b, br) => {
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,dr=br-ar,r=Math.max(ar,br);
    const minX=Math.min(a.x,b.x)-r-1e-8,maxX=Math.max(a.x,b.x)+r+1e-8;
    const minZ=Math.min(a.z,b.z)-r-1e-8,maxZ=Math.max(a.z,b.z)+r+1e-8,minY=Math.min(a.y,b.y);
    for (let x=Math.floor((Math.min(a.x,b.x)-r)/cell);x<=Math.floor((Math.max(a.x,b.x)+r)/cell);x++)
      for (let z=Math.floor((Math.min(a.z,b.z)-r)/cell);z<=Math.floor((Math.max(a.z,b.z)+r)/cell);z++) {
        const bucket = grid.get(key(x,z));
        if (!bucket) continue;
        const nodes = terrainRanges(bucket);
        for (let n = 0; n < nodes.length;) {
          const node = nodes[n];
          if (node.maxY+r < minY || node.maxX < minX || node.minX > maxX ||
            node.maxZ < minZ || node.minZ > maxZ) { n = node.next; continue; }
          n++;
          if (node.end-node.start > 32) continue;
          for (let i = node.start; i < node.end; i++) {
            const t = bucket[i];
            if (t[11]+r < minY) continue;
            if (Math.max(t[0],t[3],t[6])<Math.min(a.x,b.x)-r-1e-8 ||
              Math.min(t[0],t[3],t[6])>Math.max(a.x,b.x)+r+1e-8 ||
              Math.max(t[2],t[5],t[8])<Math.min(a.z,b.z)-r-1e-8 ||
              Math.min(t[2],t[5],t[8])>Math.max(a.z,b.z)+r+1e-8) continue;
            const norm=t[12],nx=-t[9]/norm,ny=1/norm,nz=-t[10]/norm;
            const distance=(a.x-t[0])*nx+(a.y-t[1])*ny+(a.z-t[2])*nz;
            const velocity=dx*nx+dy*ny+dz*nz;
            for (let ti=0;ti<2;ti++) {
              const time=ti;
              const d=distance+velocity*time;
              if (Math.abs(d)>=ar+dr*time-1e-8) continue;
              const qx=a.x+dx*time-d*nx,qz=a.z+dz*time-d*nz;
              let positive=false,negative=false;
              for (let j=0;j<3;j++) {
                const u=j*3,v=((j+1)%3)*3;
                const e=(t[v]-t[u])*(qz-t[u+2])-(t[v+2]-t[u+2])*(qx-t[u]);
                positive ||= e>1e-9;negative ||= e< -1e-9;
              }
              if (!(positive&&negative)) return false;
            }
            for (let si=0;si<2;si++) {
              const side=si?1:-1;
              const den=velocity-side*dr;
              if (Math.abs(den)<1e-14) continue;
              const time=(side*ar-distance)/den;
              if (time<0 || time>1) continue;
              const radius=ar+dr*time;
              const qx=a.x+dx*time-side*radius*nx,qz=a.z+dz*time-side*radius*nz;
              let positive=false,negative=false;
              for (let j=0;j<3;j++) {
                const u=j*3,v=((j+1)%3)*3;
                const e=(t[v]-t[u])*(qz-t[u+2])-(t[v+2]-t[u+2])*(qx-t[u]);
                positive ||= e>1e-9;negative ||= e< -1e-9;
              }
              if (!(positive&&negative)) return false;
            }
            for (let j=0;j<3;j++) {
              const u=j*3,v=((j+1)%3)*3;
              const px=a.x-t[u],py=a.y-t[u+1],pz=a.z-t[u+2];
              if (quadraticHit(px,py,pz,dx,dy,dz,ar,dr)) return false;
              const ex=t[v]-t[u],ey=t[v+1]-t[u+1],ez=t[v+2]-t[u+2];
              const length2=ex*ex+ey*ey+ez*ez;
              const start=(px*ex+py*ey+pz*ez)/length2,rate=(dx*ex+dy*ey+dz*ez)/length2;
              let lo=0,hi=1;
              if (Math.abs(rate)<1e-14) {
                if (start<0 || start>1) continue;
              } else {
                lo=Math.max(0,Math.min(-start/rate,(1-start)/rate));
                hi=Math.min(1,Math.max(-start/rate,(1-start)/rate));
              }
              if (lo<=hi && quadraticHit(px-ex*start,py-ey*start,pz-ez*start,
                dx-ex*rate,dy-ey*rate,dz-ez*rate,ar,dr,lo,hi)) return false;
            }
          }
        }
      }
    return true;
  };
  const envelope = { floor, near, sweep, mayReach };
  terrainCache.set(mesh.geometry, { stamp, envelope });
  return envelope;
}

/**
 * Solid-world collision for the flight model.
 *
 * Terrain uses the actual rendered triangles, separately from closed solids.
 * The player's complete animated triangle covers ride over that surface;
 * unmanaged distant dragons retain FlightController's analytic body floor.
 *
 * This module bakes the *actual solid meshes* (landmark batches, rock spires)
 * into a uniform XZ grid of world-space triangles. The flight controller
 * resolves its body sphere; after posing, protectObject covers the player's
 * actual animated triangles with small spheres, including the wing sheets.
 * What is deliberately NOT baked:
 * trees (foliage), surf, ocean, clouds, eggs and their beams — the dragon may
 * pass through those by design, and flying under the delta bridge or through
 * the Jade Mountain arch stays legal because collision follows triangle
 * surfaces, not coarse boxes.
 *
 * Continuity: the simulation is fixed-step at 1/60 s, so at the 34 m/s speed
 * clamp the body advances at most ~0.57 m between collision queries — still
 * well below the 3.4 m body radius. That is larger than the thinnest solid cap
 * (0.45 m), so the old sub-wall-width proof no longer applies at full speed;
 * the endpoint sphere query catches ordinary contact, but thin caps have less
 * margin. This is the accepted 60 Hz contact-fidelity trade. `advance()` caps
 * a frame at four fixed steps and drops the excess rather than integrating one
 * oversized step. Animated
 * terrain covers are swept between consecutive poses, including changing
 * radii and newly split patches. This bounds linear interpolation of rendered
 * vertices, not the nonlinear rig at arbitrary unsimulated animation times.
 * Initial embedded arrivals recover in bounded increments and report that
 * state explicitly. The existing solid cover remains a post-pose resolver.
 *
 * Pushout is winding-agnostic: the rock columns are wound so their face
 * normals point *inward* (they render `DoubleSide`), so the resolve never
 * trusts winding. "Outside" pushes along (centre − nearest surface point);
 * "inside" uses actual +Y ray-hit heights and nonzero winding per connected
 * shell. Reversing a whole shell's winding leaves containment unchanged;
 * Only edge-balanced closed components participate in containment. Open
 * architectural shells still collide on both sides of their exact surfaces;
 * a roof above a courtyard must not classify the walkable air as solid.
 */

export function createCollision({
  sources = [],
  terrain = null,
  radius = 3.4,
  cell = 24,
  iterations = 12,
  jawCoverRefinement = false,
  geometricCoverRefinement = false,
  memoizeContainment = true,
} = {}) {
  const ground = terrain ? createTerrainEnvelope(terrain) : null;
  const previous = new WeakMap();
  const histories = new WeakMap();
  // Explicit per-controller opt-in for airborne motion. Standing already uses
  // the loaded rendered body. This replaces the nominal sphere with the union of
  // the complete rendered-triangle covers, never with an arbitrary small root.
  const posedBodies = new WeakSet(), posedPositions = new WeakMap();
  const poseTransactions = new WeakSet(), pendingPoses = new WeakMap();
  const contactAdvancement = new WeakSet();
  // Default-off exact half-space support. Only coplanar upward support faces
  // use this path; every other solid retains its complete padded covers.
  const exactSupports = new WeakMap();
  const clearExactSupport = f => {
    exactSupports.delete(f);
    const history = histories.get(f);
    if (history) {
      history.support = null;
      for (const cover of history.covers ?? []) cover.support = null;
      history.tree = null;
    }
  };
  const onSupport = (t, plane) => plane && t[10] > .5 &&
    [0, 3, 6].every(i => Math.abs(plane.normal.x*t[i] + plane.normal.y*t[i+1] +
      plane.normal.z*t[i+2] + plane.constant) < 1e-6);
  const snapshotRig = object => {
    const restore = Object.entries(object).map(([key, value]) => {
      if (value?.clone && value?.copy) {
        const saved = value.clone();
        return () => value.copy(saved);
      }
      if (ArrayBuffer.isView(value)) {
        const saved = value.slice();
        return () => value.set(saved);
      }
      if (value && typeof value === 'object') return snapshotRig(value);
      return () => { object[key] = value; };
    });
    return () => { for (const apply of restore) apply(); };
  };
  // Snapshot presentation, not intent or the simulation clock. On rejection
  // the last accepted pose may still translate along the resolved root path.
  const beginPose = d => {
    const f = d.flight, history = histories.get(f);
    pendingPoses.delete(f);
    if (!poseTransactions.has(f) || !posedBodies.has(f) || !history?.covers) return;
    const started = performance.now();
    const transforms = [], geometries = new Map(), owners = [], indices = new Map();
    const arrival = f.arrivalRevision, oral = d._oralWriter, oralInputs = oral?.inputs;
    const oralState = oral?.state, oralAngle = oralState?.lastCavAngle, oralUpdate=d._updateOralCavity;
    if (oral && !Number.isFinite(oralAngle)) throw Error("Unrestorable oral state");
    const sheets = (d.wings ?? []).flatMap(w => [w.mem, w.memArm]).filter(Boolean);
    d.group.traverse(o => {
      transforms.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]);
      if(o.geometry?.index&&!indices.has(o.geometry))indices.set(o.geometry,o.geometry.index.array.slice());
      owners.push({o,parent:o.parent,geometry:o.geometry,index:o.geometry?.index,
        indexArray:o.geometry?.index?.array,indexVersion:o.geometry?.index?.version,indexData:indices.get(o.geometry),
        attributes:Object.entries(o.geometry?.attributes ?? {}).map(([k,a])=>[k,a,a.array,a.count,a.itemSize])});
      if (o.geometry && !geometries.has(o.geometry)) {
        geometries.set(o.geometry, Object.values(o.geometry.attributes).map(a => [a, a.array.slice()]));
      }
    });
    const membranes = (d.wings ?? []).flatMap(w => [w.mem, w.memArm]).filter(Boolean).map(m => [m,
      Object.fromEntries(['_prev', '_cur', '_lagOrigin', '_lagNormal', '_lagAxis', '_lagTangent',
        '_hingeReady', '_palette', '_lagShape'].map(k => [k, ArrayBuffer.isView(m[k]) ? m[k].slice() :
        Array.isArray(m[k]) ? m[k].map(v => v.clone()) : m[k]?.clone?.() ?? m[k]]))]);
    const root = f.position.clone(), support = d._supportBlend, revision = d._supportArrivalRevision;
    const restoreRig = d.rig?.j ? snapshotRig(d.rig.j) : () => {};
    const neckPitch = d.rig?.neckPitchSum;
    const channels = Object.fromEntries(['speed', 'verticalSpeed', 'pitch', 'targetAlt'].map(k => [k, f[k]]));
    const valid = () => {
      const current = []; d.group.traverse(o=>current.push(o));
      const currentSheets = (d.wings ?? []).flatMap(w=>[w.mem,w.memArm]).filter(Boolean);
      return !(arrival !== f.arrivalRevision || current.length !== owners.length ||
          current.some((o,i)=>o!==owners[i].o) || currentSheets.length!==sheets.length ||
          currentSheets.some((m,i)=>m!==sheets[i]) || d._oralWriter!==oral || oral?.inputs!==oralInputs || oral?.state!==oralState ||
          owners.some(({o,parent,geometry,index,indexArray,indexVersion,attributes})=>
            o.parent!==parent || o.geometry!==geometry || geometry?.index!==index ||
            index?.array!==indexArray || index?.version!==indexVersion ||
            Object.keys(geometry?.attributes ?? {}).length!==attributes.length ||
            attributes.some(([k,a,array,count,size])=>geometry.attributes[k]!==a ||
              a.array!==array || a.count!==count || a.itemSize!==size)));
    };
    const rollback = () => {
      const current=[];d.group.traverse(o=>current.push(o));
      if(current.length!==owners.length || current.some((o,i)=>o!==owners[i].o || o.parent!==owners[i].parent))
        throw Error("Unrestorable hierarchy; retain certified display");
      const restoredGeometries=new Set();
      for(const {o,geometry,index,indexArray,indexData,attributes} of owners){
        o.geometry=geometry;
        if(!geometry||restoredGeometries.has(geometry))continue;
        restoredGeometries.add(geometry);
        for(const k of Object.keys(geometry.attributes))if(!attributes.some(([name])=>name===k))geometry.deleteAttribute(k);
        for(const[k,a,array,count,size]of attributes){a.array=array;a.count=count;a.itemSize=size;geometry.setAttribute(k,a);}
        geometry.setIndex(index);
        if(index){index.array=indexArray;index.count=indexData.length;index.array.set(indexData);index.needsUpdate=true;}
      }
      d._oralWriter=oral;d._updateOralCavity=oralUpdate;
      if(oral){oral.state=oralState;oral.inputs=oralInputs;}
      for (const [o, p, q, s, visible] of transforms) {
        o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); o.visible = visible;
      }
      for (const [g, attributes] of geometries) {
        for (const [a, array] of attributes) { a.array.set(array); a.needsUpdate = true; }
        g.computeBoundingSphere();
        if (g.boundingBox) g.computeBoundingBox();
      }
      for (const [m, fields] of membranes) Object.assign(m, fields);
      if (oral) oral.state.lastCavAngle = oralAngle;
      d._poseEvaluation = null;
      restoreRig();
      if (d.rig) d.rig.neckPitchSum = neckPitch;
      d._supportBlend = support; d._supportArrivalRevision = revision;
      Object.assign(f, channels);
      f.position.copy(root);
      if (f.state) f.state.altitude = root.y;
      d.group.position.add(root.clone().sub(history.position));
      d.group.updateMatrixWorld(true);
    };
    pendingPoses.set(f, { rollback, valid, snapshotMs: performance.now() - started,
      snapshotBytes: [...geometries.values()].reduce((n, attributes) =>
        n + attributes.reduce((sum, [, array]) => sum + array.byteLength, 0), 0) });
  };
  const cells = new Map();
  // Small envelope/camera queries should not scan an entire 24 m district.
  // Keep the coarse index for large recovery and camera searches.
  const fineCells = new Map(), fineCell = cell / 4;
  // Dense scans need metre-scale buckets; applying that grid to large sparse
  // landmark triangles would instead multiply index references and memory.
  const scanCells = new Map(), scanCell = cell / 24;
  const localGrids = [[fineCells, fineCell], [scanCells, scanCell]];
  let triCount = 0;
  let componentCount = 0;

  const key = (gx, gz) => gx * 100000 + gz;

  const addTriangle = (ax, ay, az, bx, by, bz, cx, cy, cz, component, grid, size, coarse) => {
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-10) return;
    // XZ bounds are cheap to derive after the tighter grid has culled the
    // district. Do not retain four redundant doubles for every scan triangle.
    const rec = new Float64Array(16);
    rec[12] = component;
    rec[13] = Math.min(ay, by, cy); rec[14] = Math.max(ay, by, cy);
    rec[0] = ax; rec[1] = ay; rec[2] = az;
    rec[3] = bx; rec[4] = by; rec[5] = bz;
    rec[6] = cx; rec[7] = cy; rec[8] = cz;
    rec[9] = nx / nl; rec[10] = ny / nl; rec[11] = nz / nl;
    const x0 = Math.floor(Math.min(ax, bx, cx) / cell), x1 = Math.floor(Math.max(ax, bx, cx) / cell);
    const z0 = Math.floor(Math.min(az, bz, cz) / cell), z1 = Math.floor(Math.max(az, bz, cz) / cell);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const k = key(gx, gz);
      let a = coarse.get(k);
      if (!a) { a = []; coarse.set(k, a); }
      a.push(rec);
    }
    for (let gx = Math.floor(Math.min(ax, bx, cx) / size); gx <= Math.floor(Math.max(ax, bx, cx) / size); gx++)
      for (let gz = Math.floor(Math.min(az, bz, cz) / size); gz <= Math.floor(Math.max(az, bz, cz) / size); gz++) {
        const k = key(gx, gz);
        let a = grid.get(k);
        if (!a) { a = []; grid.set(k, a); }
        a.push(rec);
      }
    triCount++;
  };

  const _v = new THREE.Vector3();
  // Never append to a cached bucket: a previous collision may still use it.
  const mergeGrid = (target, source) => {
    for (const [k, bucket] of source) {
      const old = target.get(k);
      target.set(k, old ? old.concat(bucket) : bucket);
    }
  };
  const bake = (root) => {
    // A registered subtree may have moved through an unrendered ancestor.
    // Refresh that chain before stamping or baking world-space triangles.
    root.updateWorldMatrix(true, true);
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      const pos = o.geometry.attributes.position;
      const idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      // Dense trunks benefit from the same metre-scale scan index as rocks.
      const dense = n / 3 > 10000;
      const solidStamp = [...geometryStamp(o.geometry), ...o.matrixWorld.elements, cell, componentCount];
      const saved = solidCache.get(o);
      if (saved && sameStamp(saved.stamp, solidStamp)) {
        mergeGrid(cells, saved.coarse);
        mergeGrid(dense ? scanCells : fineCells, saved.local);
        triCount += saved.triangles;
        componentCount += saved.components;
        return;
      }
      const coarse = new Map(), local = new Map(), before = triCount;
      // Material batches merge unrelated closed primitives. Recover connected
      // shells by welded vertices, then test their union, not XOR of all shells.
      const stamp = geometryStamp(o.geometry);
      let topology = topologyCache.get(o.geometry);
      if (!topology || !sameStamp(topology.stamp, stamp)) {
        const parents = Array.from({ length: n / 3 }, (_, i) => i);
        const find = (i) => {
          while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; }
          return i;
        };
        const vertices = new Map();
        const vertexKeys = new Map();
        const welded = new Uint32Array(n);
        for (let i = 0; i < n; i++) {
          const vi = idx ? idx.getX(i) : i;
          let k = vertexKeys.get(vi);
          if (k === undefined) {
            k = [pos.getX(vi), pos.getY(vi), pos.getZ(vi)].map(v => Math.round(v * 1e5)).join(',');
            vertexKeys.set(vi, k);
          }
          const ti = Math.floor(i / 3);
          let vertex = vertices.get(k);
          if (vertex) parents[find(ti)] = find(vertex.triangle);
          else {
            vertex = { triangle: ti, id: vertices.size };
            vertices.set(k, vertex);
          }
          welded[i] = vertex.id;
        }
        const components = new Map();
        const ids = new Uint32Array(n / 3);
        for (let i = 0; i < ids.length; i++) {
          const root = find(i);
          if (!components.has(root)) components.set(root, components.size);
          ids[i] = components.get(root);
        }
        // Connectivity alone does not establish a volume: an authored room
        // can join floors, walls and overhangs while remaining open. Require
        // every welded directed edge to cancel before using winding. This
        // also retains touching closed primitives and whole-shell reversal.
        const edges = new Map(), closed = new Uint8Array(components.size).fill(1);
        for (let i = 0; i < n; i += 3) for (let j = 0; j < 3; j++) {
          const a = welded[i + j], b = welded[i + (j + 1) % 3];
          if (a === b) continue;
          const k = `${Math.min(a, b)},${Math.max(a, b)}`;
          let edge = edges.get(k);
          if (!edge) edges.set(k, edge = { component: ids[i / 3], balance: 0 });
          edge.balance += a < b ? 1 : -1;
        }
        for (const edge of edges.values()) if (edge.balance !== 0) closed[edge.component] = 0;
        topology = { stamp, ids, closed, count: components.size };
        topologyCache.set(o.geometry, topology);
      }
      const componentBase = componentCount;
      componentCount += topology.count;
      for (let i = 0; i < n; i += 3) {
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        _v.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
        const ax = _v.x, ay = _v.y, az = _v.z;
        _v.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
        const bx = _v.x, by = _v.y, bz = _v.z;
        _v.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
        const component = topology.ids[i / 3];
        addTriangle(ax, ay, az, bx, by, bz, _v.x, _v.y, _v.z,
          topology.closed[component] ? componentBase + component : -1,
          local, dense ? scanCell : fineCell, coarse);
      }
      mergeGrid(cells, coarse);
      mergeGrid(dense ? scanCells : fineCells, local);
      solidCache.set(o, { stamp: solidStamp, coarse, local, triangles: triCount - before, components: topology.count });
    });
  };
  for (const s of sources) bake(s);
  // Async map assets use the same exact-triangle/full-rig path as landmarks.
  // Never show a solid before its triangles are available to flight/camera.
  const solidAssets = terrain?.userData.solidAssets;
  const assetsReady = solidAssets?.ready.then(root => {
    bake(root);
    root.visible = true;
  }) ?? Promise.resolve();

  /** Closest point on a baked triangle to p — Ericson, scalar. */
  const closestOnTri = (t, px, py, pz, out) => {
    const abx = t[3] - t[0], aby = t[4] - t[1], abz = t[5] - t[2];
    const acx = t[6] - t[0], acy = t[7] - t[1], acz = t[8] - t[2];
    const apx = px - t[0], apy = py - t[1], apz = pz - t[2];
    const d1 = abx * apx + aby * apy + abz * apz;
    const d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) { out[0] = t[0]; out[1] = t[1]; out[2] = t[2]; return; }
    const bpx = px - t[3], bpy = py - t[4], bpz = pz - t[5];
    const d3 = abx * bpx + aby * bpy + abz * bpz;
    const d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { out[0] = t[3]; out[1] = t[4]; out[2] = t[5]; return; }
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const w = d1 / (d1 - d3); out[0] = t[0] + abx * w; out[1] = t[1] + aby * w; out[2] = t[2] + abz * w; return; }
    const cpx = px - t[6], cpy = py - t[7], cpz = pz - t[8];
    const d5 = abx * cpx + aby * cpy + abz * cpz;
    const d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) { out[0] = t[6]; out[1] = t[7]; out[2] = t[8]; return; }
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); out[0] = t[0] + acx * w; out[1] = t[1] + acy * w; out[2] = t[2] + acz * w; return; }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
      const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
      out[0] = t[3] + (t[6] - t[3]) * w; out[1] = t[4] + (t[7] - t[4]) * w; out[2] = t[5] + (t[8] - t[5]) * w; return;
    }
    const den = 1 / (va + vb + vc);
    const v2 = vb * den, w2 = vc * den;
    out[0] = t[0] + abx * v2 + acx * w2; out[1] = t[1] + aby * v2 + acy * w2; out[2] = t[2] + abz * v2 + acz * w2;
  };

  const _q = [0, 0, 0];
  const _point = new THREE.Vector3();
  const _normal = new THREE.Vector3();

  /**
   * Nearest point on any solid surface to p, within maxDist.
   * Writes the point to `_point` and the (unoriented) face normal to `_normal`.
   */
  const nearest = (p, maxDist, support = null) => {
    const stamp = ++query;
    let bd = maxDist * maxDist, found = false;
    for (const [grid, size] of maxDist <= 4 ? localGrids : [[cells, cell]]) {
      const x0 = Math.floor((p.x - maxDist) / size), x1 = Math.floor((p.x + maxDist) / size);
      const z0 = Math.floor((p.z - maxDist) / size), z1 = Math.floor((p.z + maxDist) / size);
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
        const a = grid.get(key(gx, gz));
        if (!a) continue;
        const nodes = bucketBounds.get(a) ?? buildBucketBounds(a);
        // Preorder ranges retain the original triangle order and strict ties.
        // An omitted stamp is safe: distance only decreases within this query.
        for (let n = 0; n < nodes.length;) {
          const node = nodes[n], bounds = node.bounds;
          const dx = Math.max(bounds[0] - p.x, 0, p.x - bounds[3]);
          const dy = Math.max(bounds[1] - p.y, 0, p.y - bounds[4]);
          const dz = Math.max(bounds[2] - p.z, 0, p.z - bounds[5]);
          if (dx * dx + dy * dy + dz * dz >= bd) { n = node.next; continue; }
          n++;
          if (node.end - node.start > 32) continue;
          for (let j = node.start; j < node.end; j++) {
            const t = a[j];
            if (onSupport(t, support)) continue;
            // A triangle can occupy several cells. Visit it once per query.
            if (t[15] === stamp) continue;
            t[15] = stamp;
            // Reject exact bounds before the expensive closest-point calculation.
            const bx = Math.max(Math.min(t[0],t[3],t[6]) - p.x, 0, p.x - Math.max(t[0],t[3],t[6]));
            const by = Math.max(t[13] - p.y, 0, p.y - t[14]);
            const bz = Math.max(Math.min(t[2],t[5],t[8]) - p.z, 0, p.z - Math.max(t[2],t[5],t[8]));
            if (bx * bx + by * by + bz * bz >= bd) continue;
            closestOnTri(t, p.x, p.y, p.z, _q);
            const dx = _q[0] - p.x, dy = _q[1] - p.y, dz = _q[2] - p.z;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < bd) {
              bd = d2; found = true;
              _point.set(_q[0], _q[1], _q[2]);
              _normal.set(t[9], t[10], t[11]);
            }
          }
        }
      }
    }
    return found ? Math.sqrt(bd) : -1;
  };

  // Boolean discovery needs an exact hit, not a minimum or response evidence.
  const hasSolidWithin = (p, maxDist, support = null) => {
    const stamp = ++query;
    const bd = maxDist * maxDist;
    for (const [grid, size] of maxDist <= 4 ? localGrids : [[cells, cell]]) {
      const x0 = Math.floor((p.x - maxDist) / size), x1 = Math.floor((p.x + maxDist) / size);
      const z0 = Math.floor((p.z - maxDist) / size), z1 = Math.floor((p.z + maxDist) / size);
      for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
        const a = grid.get(key(gx, gz));
        if (!a) continue;
        const nodes = bucketBounds.get(a) ?? buildBucketBounds(a);
        for (let n = 0; n < nodes.length;) {
          const node = nodes[n], bounds = node.bounds;
          const dx = Math.max(bounds[0] - p.x, 0, p.x - bounds[3]);
          const dy = Math.max(bounds[1] - p.y, 0, p.y - bounds[4]);
          const dz = Math.max(bounds[2] - p.z, 0, p.z - bounds[5]);
          if (dx * dx + dy * dy + dz * dz >= bd) { n = node.next; continue; }
          n++;
          if (node.end - node.start > 32) continue;
          for (let j = node.start; j < node.end; j++) {
            const t = a[j];
            if (onSupport(t, support)) continue;
            if (t[15] === stamp) continue;
            t[15] = stamp;
            const bx = Math.max(Math.min(t[0],t[3],t[6]) - p.x, 0, p.x - Math.max(t[0],t[3],t[6]));
            const by = Math.max(t[13] - p.y, 0, p.y - t[14]);
            const bz = Math.max(Math.min(t[2],t[5],t[8]) - p.z, 0, p.z - Math.max(t[2],t[5],t[8]));
            if (bx * bx + by * by + bz * bz >= bd) continue;
            closestOnTri(t, p.x, p.y, p.z, _q);
            const dx = _q[0] - p.x, dy = _q[1] - p.y, dz = _q[2] - p.z;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < bd) return true;
          }
        }
      }
    }
    return false;
  };

  /** +Y ray intersections, one cell and one crossing per shell at shared edges. */
  const insideAbove = (p, spend = null) => {
    // A vertical containment ray needs only triangles under its XZ point.
    const hits = new Map();
    for (const [grid, size] of localGrids) {
      const a = grid.get(key(Math.floor(p.x / size), Math.floor(p.z / size)));
      if (!a) continue;
      const nodes = bucketBounds.get(a) ?? buildBucketBounds(a);
      for (let n = 0; n < nodes.length;) {
        if (spend && !spend()) return true;
        const node = nodes[n];
        // Immutable eligibility belongs to the bucket, not every cover ray.
        if (!node.ray) { n = node.next; continue; }
        n++;
        if (node.end - node.start > 32) continue;
        for (let j = node.start; j < node.end; j++) {
          const t = a[j];
          if (spend && !spend()) return true; // unresolved containment stays conservative
          if (t[12] < 0) continue; // an open surface has no contained volume
          if (Math.abs(t[10]) < 1e-10) continue; // ray parallel to vertical face
          const y = t[1] - (t[9] * (p.x - t[0]) + t[11] * (p.z - t[2])) / t[10];
          if (y <= p.y + 1e-7) continue;
          const e0 = (t[3] - t[0]) * (p.z - t[2]) - (t[5] - t[2]) * (p.x - t[0]);
          const e1 = (t[6] - t[3]) * (p.z - t[5]) - (t[8] - t[5]) * (p.x - t[3]);
          const e2 = (t[0] - t[6]) * (p.z - t[8]) - (t[2] - t[8]) * (p.x - t[6]);
          if ((e0 >= -1e-8 && e1 >= -1e-8 && e2 >= -1e-8) || (e0 <= 1e-8 && e1 <= 1e-8 && e2 <= 1e-8)) {
            let ys = hits.get(t[12]);
            if (!ys) { ys = []; hits.set(t[12], ys); }
            const sign = Math.sign(t[10]);
            if (!ys.some(v => Math.abs(v.y - y) < 1e-6 && v.sign === sign)) ys.push({ y, sign });
          }
        }
      }
    }
    // Nonzero winding also handles touching shells welded into one component:
    // coincident opposite-facing internal faces cancel instead of adding a cut.
    return [...hits.values()].some(ys => ys.reduce((sum, hit) => sum + hit.sign, 0) !== 0);
  };

  const _dir = new THREE.Vector3();
  const sphereDelta = (position, r, d, inside) => {
    _dir.copy(inside ? _point : position).sub(inside ? position : _point);
    if (_dir.lengthSq() < 1e-12) _dir.copy(_normal);
    else _dir.normalize();
    return _dir.multiplyScalar((inside ? d + r : r - d) + 0.002);
  };
  const projectSphere = (position, r = radius) => {
    const f = posedPositions.get(position);
    if (f && posedBodies.has(f) && r === radius && histories.get(f)?.covers)
      return projectPosedBody(position, histories.get(f));
    const inside = insideAbove(position);
    const d = nearest(position, inside ? 256 : r);
    if (d < 0) return null;
    const delta = sphereDelta(position, r, d, inside).clone();
    position.add(delta);
    return delta;
  };

  // Conservative advancement uses distance's 1-Lipschitz bound, not endpoint
  // samples. It may stop early at grazing contact, but cannot skip a thin wall.
  const sweptFraction = (a, b, r) => {
    const length = a.distanceTo(b);
    if (length < 1e-10) return 1;
    const p = a.clone();
    let t = 0;
    for (let i = 0; i < 64; i++) {
      p.lerpVectors(a, b, t);
      if (insideAbove(p)) return t;
      const d = nearest(p, r + length * (1 - t) + .002);
      if (d < 0) return 1;
      const clearance = d - r - .001;
      if (clearance < 1e-6) return t;
      t += clearance / length;
      if (t >= 1) return 1;
    }
    return t; // budget exhaustion is conservative rejection, not clearance
  };
  // Distance to one convex triangle has a supporting plane at its closest
  // point. Advance by directional closing speed, not total speed: a nearby
  // floor must not block a separating/tangent path, nor mask a second wall.
  // Test every triangle in the swept bounds; retain the existing skin,
  // stop tolerance and iteration budget. Linear radius growth is included.
  // The owned support contract is signed: entering below a neighbouring
  // finite support is unsafe even without touching its zero-thickness skin.
  // Bound that forbidden volume by the existing support plane, not an
  // infinite roof half-space. This adds no motion or support owner.
  const supportPrisms = new WeakMap();
  const supportPrismGrid = support => {
    let grid = supportPrisms.get(support);
    if (!grid) {
      grid = new Map();
      const seen = new Set();
      for (const bucket of cells.values()) for (const t of bucket) {
        if (seen.has(t)) continue;
        seen.add(t);
        if (t[10] <= .5 || onSupport(t, support)) continue;
        const normal = new THREE.Vector3(t[9], t[10], t[11]);
        const denominator = support.normal.dot(normal);
        if (denominator <= 1e-6) continue;
        const vertices = [0, 3, 6].map(i => new THREE.Vector3(t[i], t[i+1], t[i+2]));
        if (vertices.every(v => support.distanceToPoint(v) <= 0)) continue;
        const bottom = vertices.map(v => v.clone().addScaledVector(normal,
          -support.distanceToPoint(v) / denominator));
        const bounds = new THREE.Box3().setFromPoints([...vertices, ...bottom]);
        const planes = [new THREE.Plane(normal.clone().negate(), normal.dot(vertices[0])), support];
        for (let i = 0; i < 3; i++) {
          const inward = normal.clone().cross(vertices[(i+1)%3].clone().sub(vertices[i])).normalize();
          planes.push(new THREE.Plane(inward, -inward.dot(vertices[i])));
        }
        const prism = {t, bounds, planes};
        for (let x = Math.floor(bounds.min.x/cell); x <= Math.floor(bounds.max.x/cell); x++)
          for (let z = Math.floor(bounds.min.z/cell); z <= Math.floor(bounds.max.z/cell); z++) {
            const k = key(x,z);
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(prism);
          }
      }
      supportPrisms.set(support, grid);
    }
    return grid;
  };
  // Each sphere encloses every leaf in its complete posed triangle group.
  // Reject only disjoint swept bounds, including the signed forbidden volume
  // and the +Y containment ray. No pose-dependent answer is retained.
  const sweepMayHit = (a, b, r, endRadius, support, signedSupport, upwardOnly) => {
    const reach = Math.max(r, endRadius) + .002;
    const minX = Math.min(a.x,b.x)-reach, maxX = Math.max(a.x,b.x)+reach,
      minY = Math.min(a.y,b.y)-reach, maxY = Math.max(a.y,b.y)+reach,
      minZ = Math.min(a.z,b.z)-reach, maxZ = Math.max(a.z,b.z)+reach;
    // Preserve the exact ray buckets, including their edge tolerances. A
    // closed shell here always defers to the original winding calculation.
    for (const [grid,size] of localGrids)
      for (const t of grid.get(key(Math.floor(a.x/size),Math.floor(a.z/size))) ?? [])
        if (t[12]>=0) return true;
    for (const [grid,size] of reach+a.distanceTo(b)<=4 ? localGrids : [[cells,cell]])
      for (let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++)
        for (let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++)
          for (const t of grid.get(key(x,z)) ?? []) {
            if ((upwardOnly && t[10]<.5) || onSupport(t, support)) continue;
            if (t[13]<=maxY && t[14]>=minY &&
                Math.min(t[0],t[3],t[6])<=maxX && Math.max(t[0],t[3],t[6])>=minX &&
                Math.min(t[2],t[5],t[8])<=maxZ && Math.max(t[2],t[5],t[8])>=minZ) return true;
          }
    if (signedSupport) {
      const grid = supportPrismGrid(signedSupport);
      for (let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)
        for (let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++)
          for (const {bounds} of grid.get(key(x,z)) ?? [])
            if (bounds.min.x<=maxX && bounds.max.x>=minX && bounds.min.y<=maxY &&
                bounds.max.y>=minY && bounds.min.z<=maxZ && bounds.max.z>=minZ) return true;
    }
    return false;
  };
  const supportSweepFraction = (a, b, r, endRadius, support, trace) => {
    if (!support || !geometricCoverRefinement) return 1;
    const grid = supportPrismGrid(support);
    const radius = Math.max(r, endRadius) + .001, move = b.clone().sub(a), dr = endRadius-r;
    const minX = Math.min(a.x,b.x)-radius, maxX = Math.max(a.x,b.x)+radius,
      minY = Math.min(a.y,b.y)-radius, maxY = Math.max(a.y,b.y)+radius,
      minZ = Math.min(a.z,b.z)-radius, maxZ = Math.max(a.z,b.z)+radius;
    const seen = new Set();
    let fraction = 1;
    for (let x = Math.floor(minX/cell); x <= Math.floor(maxX/cell); x++)
      for (let z = Math.floor(minZ/cell); z <= Math.floor(maxZ/cell); z++)
        for (const prism of grid.get(key(x,z)) ?? []) {
          if (seen.has(prism)) continue;
          seen.add(prism);
          const bounds = prism.bounds;
          if (bounds.min.x>maxX || bounds.max.x<minX || bounds.min.y>maxY ||
              bounds.max.y<minY || bounds.min.z>maxZ || bounds.max.z<minZ) continue;
          let lo = 0, hi = fraction, activePlane = null;
          for (const plane of prism.planes) {
            const gap = plane.distanceToPoint(a)+r+.001, rate = plane.normal.dot(move)+dr;
            if (Math.abs(rate)<1e-14) { if (gap<0) {hi=-1;break;} }
            else if (rate>0) {
              if (-gap/rate > lo) { lo=-gap/rate; activePlane=plane; }
            }
            else hi=Math.min(hi,-gap/rate);
          }
          if (lo<=hi && lo<fraction) {
            fraction = Math.max(0,lo-1e-7);
            if (trace) trace.hit = {fraction, triangle:prism.t.slice(0,12), signedSupport:true,
              ...(trace.response ? {planes:prism.planes} : {}),
              ...(activePlane ? {activePlane: {normal:activePlane.normal.toArray(), constant:activePlane.constant},
                contactNormal:activePlane.normal.clone().negate().toArray()} : {})};
          }
        }
    return fraction;
  };
  // Use the same bounded volume for response and rejection. Its entry plane
  // defines a feasible separating direction; a nearest skin point does not.
  // Restrict correction to the already-owned support tangent, never add lift.
  // One finite-volume discovery owner per immutable cover transaction. Pages
  // retain the original leaf order/ancestry and contain BOTH endpoint spheres.
  // Only a disjoint original prism AABB can discharge their signed response;
  // skin/containment and every original acceptance sweep still run unchanged.
  const signedCoverOwner = (covers, support, posed = false) => {
    const pages = [], grid = supportPrismGrid(support);
    for (let i = 0; i < covers.length; i++) {
      const s = covers[i], old = posed ? s.previous : s;
      if (!old) continue;
      const page = pages[Math.floor(i / 64)] ??= {
        start: new THREE.Box3(), end: new THREE.Box3(), move: new THREE.Vector3(Infinity, Infinity, Infinity),
      };
      for (const [box, sphere] of [[page.start, old], [page.end, s]]) {
        // Match the original prism query's MAX endpoint radius on both ends,
        // not a tighter linearly varying-radius swept bound.
        const r = Math.max(old.r, s.r) + .002, p = sphere.center;
        box.min.min(new THREE.Vector3(p.x-r, p.y-r, p.z-r));
        box.max.max(new THREE.Vector3(p.x+r, p.y+r, p.z+r));
      }
    }
    return (index, move) => {
      const page = pages[Math.floor(index / 64)];
      if (!page) return false;
      if (page.move.equals(move)) return page.clear;
      page.move.copy(move);
      const min = page.start.min.clone().min(page.end.min.clone().add(move));
      const max = page.start.max.clone().max(page.end.max.clone().add(move));
      page.clear = true;
      for (let x=Math.floor(min.x/cell);x<=Math.floor(max.x/cell);x++)
        for (let z=Math.floor(min.z/cell);z<=Math.floor(max.z/cell);z++)
          for (const {bounds} of grid.get(key(x,z)) ?? [])
            if (bounds.min.x<=max.x && bounds.max.x>=min.x && bounds.min.y<=max.y &&
                bounds.max.y>=min.y && bounds.min.z<=max.z && bounds.max.z>=min.z)
              return page.clear = false;
      return true;
    };
  };
  const signedTangentCorrection = (a, b, r, endRadius, support, direction = null, ownerClear = false) => {
    if (ownerClear) return null;
    if (!sweepMayHit(a, b, r, endRadius, support, support, false)) return null;
    const trace = {response:true};
    if (supportSweepFraction(a, b, r, endRadius, support, trace) === 1 ||
        !trace.hit?.activePlane) return null;
    if (direction) {
      // Other covers can enter through the roof while the first enters a
      // side. Do not alternate opposing responses. Separate this same bounded
      // prism along the transaction's already-selected geometric tangent.
      let distance = Infinity;
      const time = trace.hit.fraction;
      if (time <= 1e-12) return null;
      const contact = a.clone().lerp(b, time);
      for (const face of trace.hit.planes) {
        const closing = -face.normal.dot(direction);
        if (closing <= 1e-12) continue;
        distance = Math.min(distance, Math.max(
          0, (face.distanceToPoint(b) + endRadius + .002) / closing,
          (face.distanceToPoint(contact) + r + (endRadius-r)*time + .002) / (closing*time)));
      }
      return Number.isFinite(distance) && distance > 0 ?
        direction.clone().multiplyScalar(Math.min(.25, distance)) : null;
    }
    // A perched stance exits a finite side, rather than following a roof's
    // projected normal farther underneath it. Pick the nearest actual side,
    // not an anatomical direction or an authored retreat distance.
    let best = null;
    const time = trace.hit.fraction;
    if (time <= 1e-12) return null;
    const contact = a.clone().lerp(b, time);
    for (const face of trace.hit.planes.slice(2)) {
      const tangent = face.normal.clone().addScaledVector(support.normal, -face.normal.dot(support.normal));
      const length2 = tangent.lengthSq();
      if (length2 < 1e-12) continue;
      const gap = Math.max(0, face.distanceToPoint(b) + endRadius + .002,
        (face.distanceToPoint(contact) + r + (endRadius-r)*time + .002) / time);
      const correction = tangent.multiplyScalar(-gap / length2);
      if (gap > 0 && (!best || correction.lengthSq() < best.lengthSq())) best = correction;
    }
    return best?.clampLength(0, .25) ?? null;
  };
  const contactFraction = (a, b, r, endRadius = r, support = null, upwardOnly = false, trace = null, signedSupport = null) => {
    if (geometricCoverRefinement &&
        !sweepMayHit(a, b, r, endRadius, support, signedSupport, upwardOnly)) return 1;
    if (insideAbove(a)) return 0;
    const v = b.clone().sub(a), dr = endRadius - r, reach = Math.max(r, endRadius) + .002;
    const stamp = ++query, p = a.clone();
    let fraction = supportSweepFraction(a, b, r, endRadius, signedSupport, trace);
    const minX = Math.min(a.x,b.x)-reach, maxX = Math.max(a.x,b.x)+reach;
    const minY = Math.min(a.y,b.y)-reach, maxY = Math.max(a.y,b.y)+reach;
    const minZ = Math.min(a.z,b.z)-reach, maxZ = Math.max(a.z,b.z)+reach;
    for (const [grid,size] of reach+v.length()<=4 ? localGrids : [[cells,cell]]) {
      for (let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++)
        for (let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++)
          for (const tri of grid.get(key(x,z)) ?? []) {
            if (upwardOnly && tri[10] < .5) continue;
            if (onSupport(tri, support)) continue;
            if (tri[15] === stamp) continue;
            tri[15] = stamp;
            if (tri[13]>maxY || tri[14]<minY ||
                Math.min(tri[0],tri[3],tri[6])>maxX || Math.max(tri[0],tri[3],tri[6])<minX ||
                Math.min(tri[2],tri[5],tri[8])>maxZ || Math.max(tri[2],tri[5],tri[8])<minZ) continue;
            let t=0;
            for (let i=0;i<64;i++) {
              p.copy(a).addScaledVector(v,t);
              closestOnTri(tri,p.x,p.y,p.z,_q);
              const nx=p.x-_q[0],ny=p.y-_q[1],nz=p.z-_q[2],d=Math.hypot(nx,ny,nz);
              const gap=d-r-dr*t-.001;
              if (gap<0 || d<1e-12) break;
              const closing=dr-(nx*v.x+ny*v.y+nz*v.z)/d;
              // The entire remaining segment is on this supporting plane's
              // safe side, including a growing sphere's final radius.
              if (closing<=0 || gap>=closing*(fraction-t)) { t=fraction; break; }
              if (gap<1e-6) break;
              // Stop on the clear side of the existing tolerance instead of
              // rounding an exact planar hit into a tiny initial overlap.
              t+=Math.max(0,gap-1e-6)/closing;
            }
            if (trace && t < fraction) trace.hit = { fraction: t, triangle: tri.slice(0, 12) };
            fraction=Math.min(fraction,t);
            if (fraction===0) return 0;
          }
    }
    return fraction;
  };
  // Reuse the permanent refinement ancestry, without coarsening its leaves.
  // Bounds enclose both original endpoint spheres (and their maximum radius).
  // Reuse allocation/identity only, never bounds or support decisions. Proposed
  // and accepted histories own separate trees; rollback cannot publish either.
  const coverHierarchy = (covers, posed = false, reusable = null, stopAt = null, indexOffset = 0) => {
    const tree = reusable ?? {owners: new Map(), epoch: 0};
    const roots = [], owners = tree.owners, epoch = ++tree.epoch;
    const activeOwners = new Set();
    for (let i = 0; i < covers.length; i++) {
      const s = covers[i], old = posed ?
        (s.saved instanceof AcceptedCoverFrame ? s.saved.previous(s.source, false) : s.previous) : s;
      const oldOffset = posed && old?._acceptedApplied === false ? s.saved.frame.offset : null;
      activeOwners.add(s.saved);
      let nodes = owners.get(s.saved);
      if (!nodes) owners.set(s.saved, nodes = new Map());
      const ensure = source => {
        let node = nodes.get(source);
        if (node?.epoch === epoch) return node;
        if (!node) {
          node = {children: [], min: new THREE.Vector3(), max: new THREE.Vector3()};
          nodes.set(source, node);
        }
        node.epoch = epoch;
        node.children.length = 0;
        node.min.set(Infinity, Infinity, Infinity);
        node.max.set(-Infinity, -Infinity, -Infinity);
        node.start = i; node.end = i + 1; node.support = s.support;
        node.index = undefined;
        if (source?.parent && source !== stopAt) ensure(source.parent).children.push(node);
        else roots.push(node);
        return node;
      };
      const node = ensure(s.source ?? s);
      node.index = i + indexOffset;
      const r = Math.max(s.r, old?.r ?? s.r) + .002;
      const include = (p, offset = null) => {
        const x = p.x + (offset?.x ?? 0), y = p.y + (offset?.y ?? 0), z = p.z + (offset?.z ?? 0);
        node.min.x = Math.min(node.min.x, x-r); node.max.x = Math.max(node.max.x, x+r);
        node.min.y = Math.min(node.min.y, y-r); node.max.y = Math.max(node.max.y, y+r);
        node.min.z = Math.min(node.min.z, z-r); node.max.z = Math.max(node.max.z, z+r);
      };
      include(s.center);
      if (old) include(old.center, oldOffset);
    }
    const refit = node => {
      for (const child of node.children) {
        refit(child);
        node.min.min(child.min); node.max.max(child.max);
        node.start = Math.min(node.start,child.start); node.end = Math.max(node.end,child.end);
        if (node.support !== child.support) node.support = null;
      }
    };
    roots.forEach(refit);
    for (const owner of owners.keys()) if (!activeOwners.has(owner)) owners.delete(owner);
    tree.roots = roots; tree.covers = covers;
    return tree;
  };
  // Clear source owners never construct/refit their padded leaf hierarchy.
  // Changed frontiers still include exact dormant/nearest-ancestor endpoints.
  const standingGroups = (covers, start, end, saved, frame, terrainBounds) => {
    saved.groupArenas ??= [[], []];
    const arena = saved.groupArenas[saved.arenaIndex], groups = [];
    frame.groups = new Map();
    const matrix = frame.matrix;
    const point = new THREE.Vector3();
    let group;
    for (let i = start; i < end; i++) {
      const s = covers[i], owner = s.source.terrainOwner ?? s.source;
      if (group?.owner !== owner) {
        group = arena[groups.length] ??= {
          min: new THREE.Vector3(), max: new THREE.Vector3(),
          currentMin: new THREE.Vector3(), currentMax: new THREE.Vector3()
        };
        if (group.owner !== owner) group.tree = null;
        group.owner = owner; group.start = i; group.localStart = i - start;
        group.old = saved.frame?.groups?.get(owner);
        group.stable = !!group.old; group.expanded = false;
        const root = s.source.terrainOwner ? owner.tight ?? owner : owner;
        const branch = !!s.source.terrainOwner && root.terrainLeaf === false;
        group.pose = root.coverPose ?? frame.pose;
        group.currentMin.set(Infinity, Infinity, Infinity);
        group.currentMax.set(-Infinity, -Infinity, -Infinity);
        group.radius = 0;
        if (branch) {
          // Every midpoint center remains in the original triangle's convex
          // hull. Bound that hull before constructing any world leaf center.
          const pose = group.pose, first = owner.start ?? owner.coverStart;
          for (let k = 0; k < 3; k++) {
            const v = (pose.indices ? pose.indices[first+k] : first+k) * 3;
            point.fromArray(pose.positions, v).applyMatrix4(matrix);
            group.currentMin.min(point); group.currentMax.max(point);
          }
        } else {
          point.copy(root.center).applyMatrix4(matrix);
          group.currentMin.copy(point); group.currentMax.copy(point);
          // Singleton bounds already computed this exact center. Transfer it,
          // including unversioned coarse refits, rather than reconstruct later.
          s._center ??= new THREE.Vector3(); s._center.copy(point);
          s._centerReady = true; frame.materialized++;
        }
        groups.push(group); frame.groups.set(owner, group);
      }
      const oldIndex = group.old?.localStart + i - group.start;
      if (group.stable && saved.frame.sources[oldIndex] !== s.source) group.stable = false;
      group.end = i + 1;
      group.radius = Math.max(group.radius, s.r);
    }
    arena.length = groups.length;
    for (const node of groups) {
      const margin = .002 + 1e-7 + 16*Number.EPSILON*Math.max(1,
        node.currentMin.manhattanLength(), node.currentMax.manhattanLength(), node.radius);
      node.currentMin.addScalar(-node.radius-margin); node.currentMax.addScalar(node.radius+margin);
      node.min.copy(node.currentMin); node.max.copy(node.currentMax);
      if (terrainBounds) {
        terrainBounds.min.min(node.currentMin); terrainBounds.max.max(node.currentMax);
      }
      const old = node.old;
      if (node.stable && old.end-old.start === node.end-node.start) {
        const offset = saved.frame.offset, margin = 1e-7 + 16 * Number.EPSILON *
          Math.max(1, old.currentMin.manhattanLength(), old.currentMax.manhattanLength(), offset.manhattanLength());
        node.min.x = Math.min(node.min.x, old.currentMin.x+offset.x-margin);
        node.min.y = Math.min(node.min.y, old.currentMin.y+offset.y-margin);
        node.min.z = Math.min(node.min.z, old.currentMin.z+offset.z-margin);
        node.max.x = Math.max(node.max.x, old.currentMax.x+offset.x+margin);
        node.max.y = Math.max(node.max.y, old.currentMax.y+offset.y+margin);
        node.max.z = Math.max(node.max.z, old.currentMax.z+offset.z+margin);
      } else for (let i = node.start; i < node.end; i++) {
        const s = covers[i], previous = saved.previous(s.source, false);
        if (!previous) continue;
        const p = previous.center, offset = previous._acceptedApplied === false ? saved.frame.offset : null;
        const x = p.x+(offset?.x ?? 0), y = p.y+(offset?.y ?? 0), z = p.z+(offset?.z ?? 0), r = previous.r+.002;
        node.min.x = Math.min(node.min.x, x-r); node.max.x = Math.max(node.max.x, x+r);
        node.min.y = Math.min(node.min.y, y-r); node.max.y = Math.max(node.max.y, y+r);
        node.min.z = Math.min(node.min.z, z-r); node.max.z = Math.max(node.max.z, z+r);
      }
      node.old = null;
    }
    // Retain coarse source ancestry too. A flat list would assign every clear
    // triangle its own solid query, losing the original shared clear proof.
    const parents = saved.groupParents ??= new Map(), epoch = (saved.groupEpoch ?? 0) + 1;
    saved.groupEpoch = epoch;
    const roots = [];
    const ensure = source => {
      let node = parents.get(source);
      if (node?.epoch === epoch) return node;
      if (!node) {
        node = {children: [], min: new THREE.Vector3(), max: new THREE.Vector3()};
        parents.set(source, node);
      }
      node.epoch = epoch; node.children.length = 0;
      node.min.set(Infinity, Infinity, Infinity); node.max.set(-Infinity, -Infinity, -Infinity);
      if (source.parent) ensure(source.parent).children.push(node); else roots.push(node);
      return node;
    };
    for (const group of groups) {
      if (group.owner.parent) ensure(group.owner.parent).children.push(group); else roots.push(group);
    }
    const refit = node => {
      if (node.currentMin) return;
      for (const child of node.children) {
        refit(child); node.min.min(child.min); node.max.max(child.max);
      }
    };
    roots.forEach(refit);
    for (const [source, node] of parents) if (node.epoch !== epoch) parents.delete(source);
    return roots;
  };
  const coverLeaves = function* (tree, mayHit) {
    const stack = [...tree.roots].reverse();
    while (stack.length) {
      const node = stack.pop();
      if (!mayHit(node)) continue;
      if (node.currentMin) {
        if (!node.expanded) {
          node.tree = coverHierarchy(tree.covers.slice(node.start, node.end), true,
            node.tree, node.owner, node.start);
          node.expanded = true;
          tree.expandedGroups++; tree.expandedLeaves += node.end-node.start;
        }
        for (let i = node.tree.roots.length-1; i >= 0; i--) stack.push(node.tree.roots[i]);
        continue;
      }
      if (node.index !== undefined) yield node.index;
      else for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  };
  const coverCandidates = function* (tree, move, signedSupport = null, extra = 0) {
    const mayHit = node => {
      const minX=node.min.x+Math.min(0,move.x)-extra, maxX=node.max.x+Math.max(0,move.x)+extra,
        minY=node.min.y+Math.min(0,move.y)-extra, maxY=node.max.y+Math.max(0,move.y)+extra,
        minZ=node.min.z+Math.min(0,move.z)-extra, maxZ=node.max.z+Math.max(0,move.z)+extra;
      // A closed shell's +Y containment ray is unbounded. Never discharge it
      // using a skin AABB or the finite support's volume.
      for (let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)
        for (let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++) {
          const bucket = cells.get(key(x,z));
          // Preserve the coarse cell's unbounded closed-shell eligibility,
          // including vertical faces. Only immutable bucket membership is cached.
          if (bucket && (bucket._candidateHasClosed ??=
              bucket.some(t => t[12]>=0))) return true;
        }
      for (const [grid, size] of localGrids)
        for (let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++)
          for (let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++) {
            const bucket = grid.get(key(x,z));
            if (!bucket) continue;
            const nodes = bucketBounds.get(bucket) ?? buildBucketBounds(bucket);
            for (let n=0;n<nodes.length;) {
              const range = nodes[n], b = range.bounds;
              if (b[0]>maxX || b[3]<minX || b[1]>maxY || b[4]<minY ||
                  b[2]>maxZ || b[5]<minZ) { n=range.next; continue; }
              n++;
              if (range.end-range.start>32) continue;
              for (let j=range.start;j<range.end;j++) {
                const t = bucket[j];
                if (onSupport(t,node.support)) continue;
                if (t[13]<=maxY && t[14]>=minY &&
                    Math.min(t[0],t[3],t[6])<=maxX && Math.max(t[0],t[3],t[6])>=minX &&
                    Math.min(t[2],t[5],t[8])<=maxZ && Math.max(t[2],t[5],t[8])>=minZ) return true;
              }
            }
          }      if (signedSupport) {
        const grid=supportPrismGrid(signedSupport);
        for (let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)
          for (let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++)
            for (const {bounds} of grid.get(key(x,z)) ?? [])
              if (bounds.min.x<=maxX && bounds.max.x>=minX && bounds.min.y<=maxY &&
                  bounds.max.y>=minY && bounds.min.z<=maxZ && bounds.max.z>=minZ) return true;
      }
      return false;
    };
    // A generator per ancestry node repeatedly resumes the whole chain for
    // each leaf. One depth-first stack keeps the identical ordered traversal.
    yield* coverLeaves(tree, mayHit);
  };
  const projectPosedBody = (position, history) => {
    const proposed = position.clone().sub(history.position);
    const point = new THREE.Vector3(), delta = new THREE.Vector3();
    const owner = posedPositions.get(position);
    const signedSupport = owner?.finiteSupportLanding ? history.support : null;
    const candidates = (move, extra = 0) => geometricCoverRefinement ?
      coverCandidates(history.tree ??= coverHierarchy(history.covers), move, signedSupport, extra) :
      history.covers.keys();
    // Only this synchronous solve reads these immutable accepted covers.
    // Retain whole-query answers by exact translation, not rounded coordinates.
    // No answer survives a pose, arrival, transform or world registration.
    const sweeps = [];
    const sweepClear = move => {
      const known = sweeps.find(s => s.move.equals(move));
      if (known) return known.clear;
      let clear = true;
      for (const index of candidates(move)) {
        const s = history.covers[index];
        if (contactFraction(s.center, point.copy(s.center).add(move), s.r, s.r, s.support,
          false, null, signedSupport) !== 1) { clear = false; break; }
      }
      sweeps.push({move: move.clone(), clear});
      return clear;
    };
    if (geometricCoverRefinement && signedSupport && owner.perched) {
      const candidate = proposed.clone();
      const signedOwner = signedCoverOwner(history.covers, signedSupport);
      let direction = null;
      for (let pass = 0; pass < iterations; pass++) {
        const deepest = new THREE.Vector3();
        for (const index of candidates(candidate)) {
          const s = history.covers[index];
          const correction = signedTangentCorrection(s.center, point.copy(s.center).add(candidate),
            s.r, s.r, signedSupport, direction, signedOwner(index, candidate));
          if (correction && !direction) direction = correction.clone().normalize();
          if (correction && correction.lengthSq() > deepest.lengthSq()) deepest.copy(correction);
        }
        if (deepest.lengthSq() < 1e-8) break;
        candidate.add(deepest);
      }
      // Only the original complete direct sweep can authorize the response.
      if (sweepClear(candidate)) position.copy(history.position).add(candidate);
    }
    // Keep commanded ascent separate from horizontal feasibility. At a finite
    // lip the closest point can be above AND ahead of a cover; scaling the
    // entire intent pins ascent below that edge. Resolve the horizontal
    // clearance at the requested height, then validate the original direct
    // complete-cover sweep. No extra vertical motion is authored here.
    if (owner?.finiteSupportLanding && !owner.perched && proposed.y > 0 && !sweepClear(proposed)) {
      const candidate = proposed.clone();
      for (let pass = 0; pass < iterations; pass++) {
        const deepest = new THREE.Vector3();
        for (const index of candidates(candidate, candidate.length())) {
          const s = history.covers[index];
          point.copy(s.center);
          const d = nearest(point, s.r + candidate.length() + .002, s.support);
          if (d < 0 || insideAbove(point)) continue;
          const correction = point.clone().sub(_point).normalize();
          const depth = s.r + .002 - d - correction.dot(candidate);
          if (depth <= 0) continue;
          correction.y = 0;
          const horizontal2 = correction.lengthSq();
          if (horizontal2 < 1e-12) continue; // ceiling owns vertical clearance
          correction.multiplyScalar(depth / horizontal2);
          if (correction.lengthSq() > deepest.lengthSq()) deepest.copy(correction);
        }
        if (deepest.lengthSq() < 1e-8) break;
        candidate.add(deepest);
      }
      const feasible = move => move.lengthSq() <= proposed.lengthSq() &&
        (!history.support || history.limbMinimum + history.support.normal.dot(move) >= .002) &&
        sweepClear(move);
      if (!feasible(candidate)) {
        // A nearest floor/ceiling can mask the forward lip in the projection.
        // Remove requested horizontal components, never scale away feasible
        // ascent or invent lift/reverse travel. Each alternative is a direct
        // complete-cover sweep, not permission from a staged axis path.
        const alternatives = [
          new THREE.Vector3(proposed.x, proposed.y, 0),
          new THREE.Vector3(0, proposed.y, proposed.z),
          new THREE.Vector3(0, proposed.y, 0),
        ].sort((a, b) => b.lengthSq() - a.lengthSq());
        const fallback = alternatives.find(feasible);
        if (fallback) {
          candidate.copy(fallback);
          // A nearer floor can mask a finite lip in the projection. Do not
          // discard the entire blocked axis when part of it is clear. Keep
          // feasible ascent/tangents; each probe is the original direct
          // complete-cover sweep, never an axis-staged path or added lift.
          if (geometricCoverRefinement) {
            let lo = 0, hi = 1;
            const probe = new THREE.Vector3();
            for (let pass = 0; pass < iterations; pass++) {
              const fraction = (lo + hi) / 2;
              probe.copy(fallback).lerp(proposed, fraction);
              if (feasible(probe)) lo = fraction;
              else hi = fraction;
            }
            candidate.copy(fallback).lerp(proposed, lo);
          }
        }
      }
      if (feasible(candidate)) position.copy(history.position).add(candidate);
    }
    const requested = position.clone().sub(history.position);
    let fraction = 1;
    for (const index of contactAdvancement.has(owner) ? candidates(requested) : history.covers.keys()) {
      const s = history.covers[index];
      point.copy(s.center).add(requested);
      fraction = Math.min(fraction, contactAdvancement.has(posedPositions.get(position)) ?
        contactFraction(s.center, point, s.r, s.r, s.support, false, null, signedSupport) : sweptFraction(s.center, point, s.r));
    }
    if (history.support) {
      const closing = -history.support.normal.dot(requested);
      if (closing > 0) fraction = Math.min(fraction,
        Math.max(0, (history.limbMinimum - .002) / closing));
    }
    delta.copy(requested).multiplyScalar(fraction - 1);
    position.add(delta);
    if (!requested.equals(proposed)) delta.add(requested).sub(proposed);
    // Preserve full body/head/keel/foot coverage while resolving any overlap
    // already present in the last accepted pose. No body geometry is excluded.
    for (let pass = 0; pass < iterations; pass++) {
      const deepest = new THREE.Vector3();
      for (const index of candidates(position.clone().sub(history.position))) {
        const s = history.covers[index];
        point.copy(s.center).add(position).sub(history.position);
        const inside = insideAbove(point), d = nearest(point, inside ? 256 : s.r, s.support);
        if (d < 0) continue;
        // A raised support's bounded signed volume already owns its response.
        // Its zero-thickness skin must not push back against that separation.
        // The complete skin sweep remains a required acceptance gate.
        if (geometricCoverRefinement && signedSupport && owner.perched &&
            _normal.y > .5 && Math.abs(signedSupport.distanceToPoint(_point)) > 1e-6) continue;
        const correction = sphereDelta(point, s.r, d, inside);
        if (correction.lengthSq() > deepest.lengthSq()) deepest.copy(correction);
      }
      if (deepest.lengthSq() < 1e-8) break;
      position.add(deepest); delta.add(deepest);
    }
    return delta.lengthSq() > 1e-16 ? delta : null;
  };

  // Dynamic covers follow fixed triangle ranges, not moving quantization bins.
  // Refit centres/radii continuously and split oversized patches permanently:
  // folding cannot assign distant unfolded vertices to one giant sphere.
  const coverCache = new WeakMap();
  const posedCoverCache = new WeakMap();
  const tightContactCache = new WeakMap();
  // Existing claw patches can add ~3cm of isotropic overhang beyond their
  // unchanged 3cm safety padding. Partition, do not shrink, their triangles:
  // each child sphere still contains its whole subtriangle plus that padding.
  const tightContactTriangle = (a, b, c, node, leaves, split = null, binary = false, recordTriangles = true) => {
    node.center ??= new THREE.Vector3();
    node.center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    node.r = Math.max(node.center.distanceTo(a), node.center.distanceTo(b), node.center.distanceTo(c)) + .03;
    if (!(split && node.children && (recordTriangles || !binary || node.r > .04)) &&
        (node.r <= .04 || (split && !split(node)))) {
      // Ordinary response queries the complete source range, not these
      // coordinates. Only posed inspection consumes leaf triangle evidence.
      if (split) node.triangle = recordTriangles ? [a.toArray(), b.toArray(), c.toArray()] : true;
      node.terrainLeaf = true;
      leaves.push(node); return;
    }
    node.terrainLeaf = false;
    if (binary) {
      // Bisect only the longest edge, not all four quadrants of a long thin
      // membrane triangle. Keep that edge identity across animated refits.
      node.edge ??= [a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a)]
        .reduce((best, length, i, lengths) => length > lengths[best] ? i : best, 0);
      const u = node.edge === 0 ? a : node.edge === 1 ? b : c,
        v = node.edge === 0 ? b : node.edge === 1 ? c : a,
        w = node.edge === 0 ? c : node.edge === 1 ? a : b,
        mid = (node.midpoint ??= new THREE.Vector3()).copy(u).add(v).multiplyScalar(.5);
      node.children ??= Array.from({ length: 2 }, () => ({ parent: node }));
      tightContactTriangle(u, mid, w, node.children[0], leaves, split, true, recordTriangles);
      tightContactTriangle(mid, v, w, node.children[1], leaves, split, true, recordTriangles);
      return;
    }
    const ab = a.clone().add(b).multiplyScalar(.5), bc = b.clone().add(c).multiplyScalar(.5),
      ca = c.clone().add(a).multiplyScalar(.5);
    node.children ??= Array.from({ length: 4 }, () => ({ parent: node }));
    for (const [i, triangle] of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]].entries())
      tightContactTriangle(...triangle, node.children[i], leaves, split, false, recordTriangles);
  };
  const refitPatch = (node, p, idx, leaves, limit = 0.8, supportSplit = null, geometrySplit = null, recordTriangles = true) => {
    if (node.children) {
      for (const child of node.children) refitPatch(child, p, idx, leaves, limit, supportSplit, geometrySplit, recordTriangles);
      return;
    }
    const center = node.center.set(0, 0, 0);
    for (let i = node.start; i < node.end; i++) {
      const v = idx ? idx.getX(i) : i;
      center.x += p.getX(v); center.y += p.getY(v); center.z += p.getZ(v);
    }
    center.multiplyScalar(1 / (node.end - node.start));
    let r2 = 0;
    for (let i = node.start; i < node.end; i++) {
      const v = idx ? idx.getX(i) : i;
      const x = p.getX(v) - center.x, y = p.getY(v) - center.y, z = p.getZ(v) - center.z;
      r2 = Math.max(r2, x * x + y * y + z * z);
    }
    node.r = Math.sqrt(r2) + 0.03;
    if ((node.r > limit || supportSplit?.(node) || geometrySplit?.(node)) && node.end - node.start > 3) {
      const mid = node.start + Math.floor((node.end - node.start) / 6) * 3;
      node.children = [makePatch(node.start, mid), makePatch(mid, node.end)];
      for (const child of node.children) child.parent = node;
      for (const child of node.children) refitPatch(child, p, idx, leaves, limit, supportSplit, geometrySplit, recordTriangles);
    } else if (geometrySplit && node.end - node.start === 3) {
      if (node.tightVersion === p.version && node.tightLeaves?.every(s => s.r <= .04)) {
        leaves.push(...node.tightLeaves);
        return;
      }
      const vertices=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(p,idx?idx.getX(node.start+k):node.start+k));
      node.tight ??= {parent:node};
      node.tight.coverPose = sourcePose(p, idx);
      const refined=[];
      tightContactTriangle(...vertices,node.tight,refined,geometrySplit,true,recordTriangles);
      for(const child of refined){child.start=node.start;child.end=node.end;child.terrainOwner=node;leaves.push(child);}
      node.tightVersion = p.version;
      node.tightLeaves = refined;
    } else leaves.push(node);
  };
  const makePatch = (start, end) => ({ start, end, center: new THREE.Vector3(), r: 0 });
  const legacyWorldCover = [];
  const protectObject = (group, f, restored = false) => {
    const started = performance.now();
    const pending=pendingPoses.get(f);
    if(pending&&!pending.valid()){
      pendingPoses.delete(f);pending.rollback();
      const fallback=protectObject(group,f,true);
      return {...fallback,poseRejected:true,accepted:!fallback.recovering&&!fallback.blocked&&
        !fallback.solidSweepBlocked&&!fallback.narrowphase?.exhausted&&fallback.accepted!==false};
    }

    const nearSolid = nearest(f.position, 24) >= 0;
    // The root proximity gate is deliberately wider than the animal. A tall
    // landmark can put its nearest point inside that 24 m root radius while
    // every posed mesh is still above it. The nearest solid point outside the
    // posed AABB proves the body cannot touch that solid; do not build and
    // solve the complete cover in that case.
    group.updateMatrixWorld(true);
    const solidReachesBody = nearSolid &&
      new THREE.Box3().setFromObject(group, true).expandByScalar(0.25).containsPoint(_point);
    // A 20 m root-centred terrain halo made every low pass pay for the full
    // posed-cover solve even when every rendered mesh was still 15-20 m clear.
    // The display's presentation gate still certifies the actual swept mesh
    // bounds against terrain on every step; this only skips the redundant
    // cover solve while the root is comfortably above its local terrain.
    if (!solidReachesBody && !ground?.near(f.position, 12)) {
      pendingPoses.delete(f);
      // This frame is clear, but it still moves the accepted root. Keep the
      // history with the flight and re-baseline it: the next near solve has no
      // continuous cover history across the skipped interval, and the display
      // has already certified every committed clear step. Without this, the
      // first hill approach rebuilt every cover as "new", reported recovering
      // forever and the rendered dragon froze while the simulation flew on.
      let history = histories.get(f);
      if (!history) histories.set(f, history = { meshes: new WeakMap(),
        position: f.position.clone(), arrivalRevision: f.arrivalRevision });
      else {
        history.position.copy(f.position);
        history.baseline = true;
        history.meshes = new WeakMap();
        history.covers = null;
        history.tree = null;
      }
      return { ms: performance.now() - started, spheres: 0, pushes: 0 };
    }
    let coverCount = 0, maxRadius = 0;
    let history = histories.get(f);
    if (!history) histories.set(f, history = { meshes: new WeakMap(), position: f.position.clone(),
      arrivalRevision: f.arrivalRevision });
    const compactHistory = !geometricCoverRefinement && !posedBodies.has(f);
    const worldCover = compactHistory ? (history.worldCover ??= []) : legacyWorldCover;
    const acceptedFrames = [];
    const sourceGroups = compactHistory && f.perched ? [] : null;
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone(), center = a.clone();
    const registeredSupport = exactSupports.get(f);
    const support = registeredSupport && registeredSupport.revision === f.arrivalRevision ?
      registeredSupport.plane : null;
    let limbMinimum = Infinity;
    const terrainBounds = ground ? new THREE.Box3() : null;
    let initialTerrainDepth = ground && f.perched && !geometricCoverRefinement && !posedBodies.has(f) ? 0 : null;
    const sourceDepthShift = new THREE.Vector3();
    group.traverseVisible(o => {
      if (!o.isMesh || !o.visible || !o.geometry?.attributes.position) return;
      const p = o.geometry.attributes.position, idx = o.geometry.index;
      const contactLimb = /^(leg|toe|footclaw)\d/.test(o.name);
      // A support owner changes the cover's validity context, not the wing
      // pose. A coarse airborne patch can overhang the support skin despite
      // clear triangles. Split that patch, retaining every triangle and its
      // original padding, before publishing it to accepted-pose history.
      const supportSplit = support && !contactLimb ? node =>
        support.distanceToPoint(a.copy(node.center).applyMatrix4(o.matrixWorld)) -
          node.r * o.matrixWorld.getMaxScaleOnAxis() < .002 : null;
      // Accuracy follows actual finite geometry, not an anatomical mesh name.
      // Preserve the original padding and existing exact limb support owner.
      // Limb construction already belongs to exact support. Retain its
      // established complete padded covers instead of assigning a second
      // refinement owner to the same geometry.
      const geometrySplit = (f.perched || (geometricCoverRefinement && posedBodies.has(f))) && !contactLimb ? node =>
        nearest(a.copy(node.center).applyMatrix4(o.matrixWorld),
          node.r * o.matrixWorld.getMaxScaleOnAxis() + .25) >= 0 : null;
      if (support && contactLimb) {
        for (let i = 0; i < p.count; i++) limbMinimum = Math.min(limbMinimum,
          support.distanceToPoint(a.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)));
      }
      const cache = posedBodies.has(f) ? posedCoverCache : coverCache;
      let cached = cache.get(o.geometry);
      if ((posedBodies.has(f) || f.perched) && /^footclaw\d/.test(o.name)) {
        cached = tightContactCache.get(o.geometry);
        if (!cached) {
          cached = { version: -1, nodes: [], spheres: [] };
          tightContactCache.set(o.geometry, cached);
        }
        if (cached.version !== p.version) {
          cached.spheres.length = 0;
          for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
            a.fromBufferAttribute(p, idx ? idx.getX(i) : i);
            b.fromBufferAttribute(p, idx ? idx.getX(i+1) : i+1);
            c.fromBufferAttribute(p, idx ? idx.getX(i+2) : i+2);
            const first = cached.spheres.length;
            const root = cached.nodes[i] ??= {};
            root.coverStart = i; root.coverPose = sourcePose(p, idx);
            tightContactTriangle(a, b, c, cached.nodes[i] ??= {}, cached.spheres,
              geometricCoverRefinement ? () => true : null);
            for (let j = first; j < cached.spheres.length; j++) {
              cached.spheres[j].terrainOwner = cached.nodes[i];
              if (geometricCoverRefinement) {
                cached.spheres[j].start = i; cached.spheres[j].end = i + 3;
              }
            }
          }
          cached.version = p.version;
        }
      } else if (posedBodies.has(f) || contactLimb || p.usage === THREE.DynamicDrawUsage || cached?.patches) {
        if (!cached?.patches) {
          const n = idx ? idx.count : p.count;
          cached = { version: -1, patches: [], spheres: [] };
          for (let i = 0; i < n; i += 768) cached.patches.push(makePatch(i, Math.min(n, i + 768)));
          cache.set(o.geometry, cached);
        }
        if (cached.version !== p.version || supportSplit || geometrySplit) {
          cached.spheres.length = 0;
          // Tight support covers preserve complete-triangle containment and
          // the existing padding, without a coarse belly sphere becoming an
          // invisible landing pedestal above the posed feet.
          // The original jaw/lip obstruction comes from isotropic patch
          // overhang, not intersecting triangles. Reuse complete fixed-range
          // subdivision, with unchanged padding and parent history.
          const refinedJaw = !geometricCoverRefinement && jawCoverRefinement && posedBodies.has(f) &&
            /^(jaw|chin|mouth|commissures|lowerTeeth|upperTeeth|tongue|skull)$/.test(o.name);
          const limit = refinedJaw && /^(jaw|chin)$/.test(o.name) ? 0.06 :
            contactLimb ? 0.08 : o.name === 'body' || refinedJaw ? 0.12 : 0.8;
          for (const patch of cached.patches) refitPatch(patch, p, idx, cached.spheres, limit, supportSplit, geometrySplit,
            geometricCoverRefinement || posedBodies.has(f));
          cached.version = p.version;
        }
      } else if (!cached || cached.version !== p.version) {
        const bins = new Map();
        for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) {
          a.fromBufferAttribute(p, idx ? idx.getX(i) : i);
          b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1);
          c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2);
          center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
          const x = Math.round(center.x / 0.8), y = Math.round(center.y / 0.8), z = Math.round(center.z / 0.8);
          center.set(x * 0.8, y * 0.8, z * 0.8);
          const r2 = Math.max(center.distanceToSquared(a), center.distanceToSquared(b), center.distanceToSquared(c));
          const k = `${x},${y},${z}`, prev = bins.get(k);
          if (!prev) bins.set(k, { center: center.clone(), r2, faces: [i] });
          else { prev.r2 = Math.max(prev.r2, r2); prev.faces.push(i); }
        }
        cached = { version: p.version, spheres: [...bins.values()].map(s => ({ center: s.center, r: Math.sqrt(s.r2) + 0.03, faces: s.faces })) };
        cache.set(o.geometry, cached);
      }
      const scale = o.matrixWorld.getMaxScaleOnAxis();
      if (initialTerrainDepth !== null) initialTerrainDepth = Math.max(initialTerrainDepth,
        sourceTerrainDepth(cached.spheres, o.matrixWorld, ground, sourceDepthShift));
      const evidenceMatrix = geometricCoverRefinement ? o.matrixWorld.clone() : null;
      let saved = history.meshes.get(o);
      if (!saved) history.meshes.set(o, saved = new WeakMap());
      if (compactHistory && !(saved instanceof AcceptedCoverFrame))
        history.meshes.set(o, saved = new AcceptedCoverFrame(saved));
      if (!compactHistory && saved instanceof AcceptedCoverFrame) {
        saved.drain(); history.meshes.set(o, saved = saved.legacy);
      }
      let frame;
      if (compactHistory) {
        saved.replayed = 0;
        const old = saved.frame;
        frame = {worlds: saved.arenas[saved.arenaIndex], start: 0, sources: old?.sources,
          indices: old?.indices, changed: !old || old.sources.length !== cached.spheres.length};
        frame.matrix = o.matrixWorld.clone(); frame.scale = scale; frame.materialized = 0;
        frame.accepted = false; frame.pose = sourcePose(p, idx);
        if (frame.changed) {
          frame.sources = cached.spheres.slice();
          frame.indices = new Map(frame.sources.map((source, i) => [source, i]));
        }
        acceptedFrames.push({saved, frame});
      }
      let localIndex = 0;
      for (const s of cached.spheres) {
        if (frame && !frame.changed && frame.sources[localIndex] !== s) {
          frame.changed = true; frame.sources = cached.spheres.slice();
          frame.indices = new Map(frame.sources.map((source, i) => [source, i]));
        }
        const world = compactHistory ?
          (frame.worlds[localIndex] ??= Object.assign(Object.create(acceptedCoverPrototype),
            {_center: null, r: 0})) :
          (worldCover[coverCount] ??= {center: new THREE.Vector3(), r: 0});
        worldCover[coverCount] = world;
        localIndex++;
        world._acceptedApplied = false;
        world._centerReady = false; world.frame = frame;
        world.saved = saved;
        world.meshName = o.name;
        world.mesh = o;
        world.source = s;
        world.triangle = s.triangle;
        world.matrix = evidenceMatrix;
        world.support = support && contactLimb ? support : null;
        if (!compactHistory) {
          world.previous = saved.get(s);
          for (let parent=s.parent; !world.previous && parent; parent=parent.parent) world.previous=saved.get(parent);
        }
        if (!compactHistory) world.center.copy(s.center).applyMatrix4(o.matrixWorld);
        else if (!sourceGroups) materializeCover(world);
        world.r = s.r * scale;
        if (terrainBounds && !sourceGroups) {
          terrainBounds.min.x = Math.min(terrainBounds.min.x, world.center.x-world.r);
          terrainBounds.min.y = Math.min(terrainBounds.min.y, world.center.y-world.r);
          terrainBounds.min.z = Math.min(terrainBounds.min.z, world.center.z-world.r);
          terrainBounds.max.x = Math.max(terrainBounds.max.x, world.center.x+world.r);
          terrainBounds.max.y = Math.max(terrainBounds.max.y, world.center.y+world.r);
          terrainBounds.max.z = Math.max(terrainBounds.max.z, world.center.z+world.r);
        }
        maxRadius = Math.max(maxRadius, world.r);
        coverCount++;
      }
      if (frame) frame.worlds.length = localIndex;
      if (sourceGroups) sourceGroups.push(...standingGroups(worldCover, coverCount-localIndex,
        coverCount, saved, frame, terrainBounds));
    });
    worldCover.length = coverCount;
    const built = performance.now();
    const tree = sourceGroups ? {roots: sourceGroups, covers: worldCover, expandedGroups: 0, expandedLeaves: 0} :
      geometricCoverRefinement || f.perched ?
      (history.proposalTree = coverHierarchy(worldCover.slice(0, coverCount), true, history.proposalTree)) : null;
    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();
    const narrowphase = { work: 0, pairs: 0, discharged: 0, exhausted: false, budget: 65536 };
    const spendNarrowphase = () => {
      if (narrowphase.work >= narrowphase.budget) { narrowphase.exhausted = true; return false; }
      narrowphase.work++; return true;
    };
    const terrainSweep = {work: 0, discharged: 0, refined: 0, blocked: 0, unresolved: 0, exhausted: false};
    // Fresh ancestry bounds include every padded leaf and both endpoints.
    // Prune only disjoint groups; keep the original leaf order and queries.
    const terrainCandidates = (shift, lift = 0, skin = 0) => tree ? coverLeaves(tree, node =>
      ground.mayReach(node.min.x + Math.min(0, shift.x), node.max.x + Math.max(0, shift.x),
        node.min.z + Math.min(0, shift.z), node.max.z + Math.max(0, shift.z),
        node.min.y + Math.min(0, shift.y + lift) - skin - 1e-7)) :
      Array.from({length:coverCount}, (_, i) => i);
    const surfaceCenter = new THREE.Vector3();
    const standingCandidates = () => coverLeaves(tree, node => {
      surfaceCenter.copy(node.min).add(node.max).multiplyScalar(.5).add(offset);
      const r = node.min.distanceTo(node.max) * .5 + 1e-7;
      return hasSolidWithin(surfaceCenter, r);
    });
    // Every sphere contains complete posed triangles, not just rig joints or
    // sampled vertices. Query the rendered heightfield under the entire disk.
    const terrainDepth = (shift) => {
      // The initial depth was queried from complete local source bounds before
      // constructing world leaves. Other offsets and consumers stay unchanged.
      if (initialTerrainDepth !== null && shift.x === 0 && shift.y === 0 && shift.z === 0)
        return initialTerrainDepth;
      // Every current cover participates in this fresh translated bound.
      // Disjoint terrain cannot contribute positive depth; animation, rollback
      // and every changed offset get their own proof. Sweeps remain complete.
      const {min, max} = terrainBounds;
      const margin = 1e-7 + 16 * Number.EPSILON * Math.max(1,
        Math.abs(min.x), Math.abs(min.y), Math.abs(min.z),
        Math.abs(max.x), Math.abs(max.y), Math.abs(max.z),
        Math.abs(shift.x), Math.abs(shift.y), Math.abs(shift.z));
      if (!ground.mayReach(min.x+shift.x-margin, max.x+shift.x+margin,
        min.z+shift.z-margin, max.z+shift.z+margin, min.y+shift.y-.015-margin)) return 0;
      let depth = 0;
      for (const i of terrainCandidates(shift, 0, .015)) {
        const s = worldCover[i];
        point.copy(s.center).add(shift);
        depth = Math.max(depth, ground.floor(point, s.r) - point.y + 0.015);
      }
      return depth;
    };
    let clearSweep;
    const sweptClear = (shift, lift) => {
      // Only merge a single vertical translation, never reassociate two.
      const y = shift.y === 0 ? lift : shift.y, extra = shift.y === 0 ? 0 : lift;
      if (clearSweep && clearSweep[0] === shift.x && clearSweep[1] === y &&
          clearSweep[2] === shift.z && clearSweep[3] === extra) return true;
      for (const i of terrainCandidates(shift, lift)) {
        const s=worldCover[i], old=s.previous;
        if (!old) continue; // first encounter / explicit arrival is recovery
        point.copy(s.center).add(shift);point.y+=lift;
        if (!sweptSourceTerrain(s, old, point, ground, spendNarrowphase, terrainSweep)) return false;
      }
      clearSweep = [shift.x, y, shift.z, extra];
      return true;
    };
    let terrainLift = 0, blocked = false, recovering = false;
    if (ground) {
      const limit = 0.5; // 30m/s at the production 60Hz, also bounds recovery.
      let depth = terrainDepth(offset);
      const old = previous.get(f);
      if ((depth > limit || !sweptClear(offset,depth)) && old) {
        const retreat = old.clone().sub(f.position);
        const atOld = terrainDepth(retreat);
        if (atOld <= limit && sweptClear(retreat,atOld)) {
          // Keep as much proposed travel as fits. Changing the root position
          // does not change the posed mesh, so these queries use exact covers.
          let lo = 0, hi = 1;
          for (let i = 0; i < 6; i++) {
            const mid = (lo + hi) * 0.5;
            offset.copy(retreat).multiplyScalar(1 - mid);
            const d=terrainDepth(offset);
            if (d <= limit && sweptClear(offset,d)) lo = mid; else hi = mid;
          }
          offset.copy(retreat).multiplyScalar(1 - lo);
        } else {
          offset.copy(retreat);
          recovering = true;
        }
        depth = terrainDepth(offset);
        blocked = true;
      }
      terrainLift = Math.min(limit, depth);
      recovering ||= depth > limit;
      offset.y += terrainLift;
      recovering ||= !sweptClear(offset,0);
      if (terrainLift > 0) {
        f.verticalSpeed = Math.max(0, f.verticalSpeed);
        if (!f.perched && !f.landing) f.pitch = Math.min(0.5, f.pitch + 0.9 / 60);
      }
      if (blocked) f.speed *= 0.9;
    }
    // The posed envelope can push the root back through a body contact (or
    // into another solid). Solve both constraints together, not in separate
    // stages which invalidate each other's result.
    let stanceRetreat = null, signedDirection = null;
    const signedOwner = geometricCoverRefinement && support && f.finiteSupportLanding &&
      f.perched && pendingPoses.has(f) ? signedCoverOwner(worldCover.slice(0, coverCount), support, true) : null;
    const actorTriangle = new THREE.Triangle(), solidTriangle = new THREE.Triangle();
    let containmentMemo, triangleContactMemo;
    const containedVertex = (mesh, index, v) => {
      if (!containmentMemo) return insideAbove(v, spendNarrowphase);
      let vertices = containmentMemo.get(mesh);
      if (!vertices) { vertices = new Map(); containmentMemo.set(mesh, vertices); }
      const cached = vertices.get(index);
      if (cached && Object.is(cached[0], v.x) && Object.is(cached[1], v.y) &&
          Object.is(cached[2], v.z)) {
        // Charge the lookup, not an already completed identical ray proof.
        // Recharging that proof can exhaust the budget and push a clear rig.
        if (!spendNarrowphase()) return true;
        return cached[3];
      }
      const inside = insideAbove(v, spendNarrowphase);
      // An exhausted ray is an unresolved answer, never a reusable proof.
      if (!narrowphase.exhausted)
        vertices.set(index, [v.x, v.y, v.z, inside]);
      return inside;
    };
    const testActualContact = s => {
      // The opt-in support/pose-transaction path retains its existing sweep
      // owner. This discharge applies only to ordinary endpoint response.
      if (posedBodies.has(f)) return true;
      const source = s.source, mesh = s.mesh, p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
      const faces = source.faces;
      if (!faces && source.start === undefined) return true;
      const skin = .03 * mesh.matrixWorld.getMaxScaleOnAxis();
      const length = faces ? faces.length : (source.end - source.start) / 3;
      for (let face = 0; face < length; face++) {
        if (!spendNarrowphase()) return true;
        const start = faces ? faces[face] : source.start + face * 3;
        for (const [i, v] of [actorTriangle.a, actorTriangle.b, actorTriangle.c].entries())
          v.fromBufferAttribute(p, idx ? idx.getX(start + i) : start + i).applyMatrix4(mesh.matrixWorld).add(offset);
        // A fully embedded triangle need not cross a boundary. Never discharge
        // volume containment merely because its skin distance is positive.
        if ([actorTriangle.a, actorTriangle.b, actorTriangle.c].some((v, i) =>
          containedVertex(mesh, idx ? idx.getX(start + i) : start + i, v))) return true;
        const {a, b, c} = actorTriangle;
        const minX = Math.min(a.x,b.x,c.x)-skin, maxX = Math.max(a.x,b.x,c.x)+skin;
        const minY = Math.min(a.y,b.y,c.y)-skin, maxY = Math.max(a.y,b.y,c.y)+skin;
        const minZ = Math.min(a.z,b.z,c.z)-skin, maxZ = Math.max(a.z,b.z,c.z)+skin;
        const stamp = ++query;
        for (const [grid, size] of localGrids)
          for (let x = Math.floor(minX/size); x <= Math.floor(maxX/size); x++)
            for (let z = Math.floor(minZ/size); z <= Math.floor(maxZ/size); z++) {
              if (!spendNarrowphase()) return true;
              const bucket = grid.get(key(x,z));
              if (!bucket) continue;
              // Reuse bounds already built by ordinary solid queries. A cold
              // bucket keeps its charged flat scan, not an uncharged build.
              const nodes = bucketBounds.get(bucket);
              for (let n = 0; n < (nodes ? nodes.length : 1);) {
                if (nodes && !spendNarrowphase()) return true;
                const node = nodes?.[n], bounds = node?.bounds;
                if (bounds && (bounds[0]>maxX || bounds[3]<minX ||
                    bounds[1]>maxY || bounds[4]<minY ||
                    bounds[2]>maxZ || bounds[5]<minZ)) {
                  n = node.next; continue;
                }
                n++;
                if (node && node.end - node.start > 32) continue;
                for (let j = node?.start ?? 0; j < (node?.end ?? bucket.length); j++) {
                  const t = bucket[j];
                  if (!spendNarrowphase()) return true;
                  if (t[15] === stamp) continue;
                  t[15] = stamp;
                  if (t[13]>maxY || t[14]<minY ||
                      Math.min(t[0],t[3],t[6])>maxX || Math.max(t[0],t[3],t[6])<minX ||
                      Math.min(t[2],t[5],t[8])>maxZ || Math.max(t[2],t[5],t[8])<minZ) continue;
                  solidTriangle.a.set(t[0],t[1],t[2]); solidTriangle.b.set(t[3],t[4],t[5]); solidTriangle.c.set(t[6],t[7],t[8]);
                  narrowphase.pairs++;
                  if (trianglesWithinSkin(actorTriangle, solidTriangle, skin)) return true;
                }
              }
            }
      }
      narrowphase.discharged++;
      return false;
    };
    const actualContact = s => {
      const source = s.source;
      if (!triangleContactMemo || !s.triangle || source.end - source.start !== 3)
        return testActualContact(s);
      let triangles = triangleContactMemo.get(s.mesh);
      if (!triangles) { triangles = new Map(); triangleContactMemo.set(s.mesh, triangles); }
      if (triangles.has(source.start)) {
        if (!spendNarrowphase()) return true;
        const contact = triangles.get(source.start);
        if (!contact) narrowphase.discharged++;
        return contact;
      }
      // Subtriangle covers ask the same complete source-triangle question.
      // Share only completed answers at this exact pose and solver offset.
      const contact = testActualContact(s);
      if (!narrowphase.exhausted) triangles.set(source.start, contact);
      return contact;
    };
    const solidCorrection = () => {
      // No cached answer survives an offset change, pose, or collider solve.
      containmentMemo = memoizeContainment ? new WeakMap() : null;
      triangleContactMemo = f.perched && !posedBodies.has(f) ? new WeakMap() : null;
      deepest.set(0, 0, 0);
      if (support && Number.isFinite(limbMinimum)) {
        const depth = .002 - limbMinimum - support.normal.dot(offset);
        if (depth > 0) deepest.copy(support.normal).multiplyScalar(depth);
      }
      point.copy(f.position).add(offset);
      const inside = insideAbove(point);
      const bodyDistance = nearest(point, inside ? 256 : radius);
      if (!f.perched && !posedBodies.has(f) && bodyDistance >= 0) deepest.copy(sphereDelta(point, radius, bodyDistance, inside));
      for (const i of tree && !geometricCoverRefinement && !posedBodies.has(f) ? standingCandidates() :
        tree ? coverCandidates(tree, offset, signedOwner ? support : null) :
        Array.from({length:coverCount},(_,i)=>i)) {
        const s = worldCover[i];
        point.copy(s.center).add(offset);
        if (geometricCoverRefinement && support && f.finiteSupportLanding &&
            f.perched && pendingPoses.has(f) && s.previous) {
          const correction = signedTangentCorrection(s.previous.center, point,
            s.previous.r, s.r, support, signedDirection, signedOwner(i, offset));
          if (correction) {
            signedDirection ??= correction.clone().normalize();
            if (correction.lengthSq() > deepest.lengthSq()) deepest.copy(correction);
            continue;
          }
        }
        // Include the existing response skin in discovery. Otherwise the
        // stricter sweep stops at its 1mm skin before an overlap query can
        // produce any separating correction, permanently freezing the pose.
        const d = nearest(point, s.r + (support ? .002 : 0), s.support);
        if (d < 0) continue;
        if (geometricCoverRefinement && support && f.finiteSupportLanding && f.perched &&
            _normal.y > .5 && Math.abs(support.distanceToPoint(_point)) > 1e-6) continue;
        // nearest already supplied the surface point and normal. Containment
        // does not overwrite them; do not repeat the same triangle search.
        if (!actualContact(s)) continue;
        const delta = sphereDelta(point, s.r, d, insideAbove(point));
        // A standing actor must retreat along its owned support instead of
        // riding a neighbouring raised edge as an invisible pedestal. Retreat
        // from its finite contact point in the owned support tangent plane;
        // all padded covers and the final endpoint/sweep tests still apply.
        if (support && f.finiteSupportLanding && f.perched && !s.support && pendingPoses.has(f)) {
          if (!geometricCoverRefinement && !stanceRetreat && Math.abs(support.distanceToPoint(_point)) > 1e-6) {
            stanceRetreat = f.position.clone().sub(_point);
            stanceRetreat.addScaledVector(support.normal, -stanceRetreat.dot(support.normal));
            stanceRetreat.setLength(.25);
          }
          const depth = delta.length();
          if (depth > 0) {
            const direction = delta.clone().multiplyScalar(1 / depth);
            const tangent = direction.clone().addScaledVector(support.normal, -direction.dot(support.normal));
            if (stanceRetreat)
              delta.copy(stanceRetreat).setLength(Math.min(.25, Math.max(depth, .03)));
            else if (tangent.lengthSq() > 1e-6)
              delta.copy(tangent).multiplyScalar(depth / tangent.lengthSq());
            else if (geometricCoverRefinement) delta.set(0, 0, 0);
          }
        }
        if (delta.lengthSq() > deepest.lengthSq()) deepest.copy(delta);
      }
    };
    // Do not build a full-cover cache key for this small response. The restored
    // transaction still owns a fresh solve and the complete final sweep.
    let pushes = 0, bodyPushes = 0;
    for (let pass = 0; nearSolid && pass < iterations; pass++) {
      solidCorrection();
      if (deepest.lengthSq() < 1e-8) break;
      offset.add(deepest); pushes++;
      // A solid response can move the rig sideways into a hillside.
      if (ground) offset.y += Math.max(0, terrainDepth(offset));
      // Preserve airborne body feasibility after every envelope move, including the
      // last budgeted move. These cheap root-only projections must not consume
      // whole rig scans or leave the final root in a previously solved trunk.
      for (let bodyPass = 0; !f.perched && !posedBodies.has(f) && bodyPass < iterations; bodyPass++) {
        point.copy(f.position).add(offset);
        const delta = projectSphere(point);
        if (!delta) break;
        offset.add(delta); bodyPushes++;
        if (ground) offset.y += Math.max(0, terrainDepth(offset));
      }
    }
    // Hitting the budget is not proof of clearance. Report residual recovery
    // honestly; never label a truncated alternating projection as settled.
    let solidResidual = 0;
    if (nearSolid && pushes === iterations) {
      solidCorrection();
      solidResidual = deepest.length();
    }
    recovering ||= narrowphase.exhausted || solidResidual >= 1e-4;
    // The dev contract also observes linear posed-cover sweeps against solids,
    // including changing radius. Root-only translation cannot undo an unsafe
    // animation channel. Expose that exact boundary as a red rejection, never
    // silently call clear endpoints continuous protection.
    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;
    if (posedBodies.has(f)) {
      if (tree) for (let i=0;i<coverCount;i++) newCoverHistory += Number(!worldCover[i].previous);
      for (const i of tree && contactAdvancement.has(f) ?
        coverCandidates(tree, offset, f.finiteSupportLanding ? support : null) :
        Array.from({length:coverCount},(_,i)=>i)) {
        const s = worldCover[i], old = s.previous;
        if (!old) { if (!tree) newCoverHistory++; continue; }
        point.copy(s.center).add(offset);
        const trace = geometricCoverRefinement ? {} : null;
        if ((contactAdvancement.has(f) ? contactFraction(old.center, point, old.r, s.r, s.support,
          false, trace, f.finiteSupportLanding ? support : null) :
          sweptFraction(old.center, point, Math.max(old.r, s.r))) < 1 - 1e-7) {
          blockedCover ??= { mesh: s.meshName, before: old.center.toArray(), after: point.toArray(),
            radiusBefore: old.r, radiusAfter: s.r, offset: offset.toArray(),
            ...(trace ? {hit:trace.hit, desiredMove:point.clone().sub(old.center).toArray()} : {}) };
          solidSweepBlocked = true;
        }
      }
      // A re-baselined history starts from a certified-clear root, so its
      // first complete cover has no previous endpoint to sweep. That is not a
      // failed publication; every other cover and the final endpoint still
      // carry their unchanged clearance proof.
      recovering ||= solidSweepBlocked || (newCoverHistory > 0 && !history.baseline);
      history.rejectedSweeps = (history.rejectedSweeps ?? 0) + Number(solidSweepBlocked);
    }
    const transaction = pendingPoses.get(f);
    pendingPoses.delete(f);
    if (transaction && (recovering || solidSweepBlocked || f._admitPresentation?.(offset) === false)) {
      // No candidate mesh/cover history has been committed yet. Refit the
      // restored presentation against the same accepted history, including
      // any persistent cover splits (which retain their parent identity).
      const rejected = { solidSweepBlocked, newCoverHistory, solidResidual, terrainLift, blockedCover };
      transaction.rollback();
      let contourRetreat = null;
      if (support && f.finiteSupportLanding && f.perched) {
        // A rejected animation still needs a way out of the obstruction.
        // Move only the restored accepted pose along the requested support
        // tangent, clipped by its complete accepted-cover sweep. Otherwise
        // rollback repeats the identical blocked proposal forever.
        const retreat = stanceRetreat ?? offset.clone().addScaledVector(support.normal, -offset.dot(support.normal));
        retreat.clampLength(0, .25);
        if (retreat.lengthSq() > 1e-16) {
          const root = f.position.clone();
          f.position.add(retreat);
          projectPosedBody(f.position, history);
          if (geometricCoverRefinement && f.position.distanceToSquared(root) < 1e-12 &&
              blockedCover?.hit?.signedSupport && blockedCover.hit.activePlane) {
            // A side exit can direct the restored jaw into the sloping roof
            // while the torso cannot advance through its front. The rejected
            // pose's separating direction must not own the accepted retreat.
            const face = new THREE.Vector3(...blockedCover.hit.activePlane.normal);
            const contour = support.normal.clone().cross(face);
            if (contour.lengthSq() > 1e-12) {
              contour.normalize();
              const triangle = blockedCover.hit.triangle;
              const along = [0,3,6].map(i => contour.dot(
                new THREE.Vector3(triangle[i],triangle[i+1],triangle[i+2])));
              const here = contour.dot(root);
              if (Math.max(...along)-here > here-Math.min(...along)) contour.negate();
              for (const sign of [1,-1]) {
                const target = root.clone().addScaledVector(contour,.25*sign);
                const move = target.clone().sub(history.position), end = new THREE.Vector3();
                if (history.support && history.limbMinimum + history.support.normal.dot(move) < .002) continue;
                let clear = true;
                for (const s of history.covers) {
                  end.copy(s.center).add(move);
                  if (contactFraction(s.center,end,s.r,s.r,s.support,false,null,history.support) !== 1 ||
                      (ground && !ground.sweep(s.center,s.r,end,s.r))) { clear=false; break; }
                }
                if (clear) {
                  f.position.copy(target);contourRetreat=target.clone().sub(root).toArray();break;
                }
              }
            }
          }
          if (!geometricCoverRefinement && stanceRetreat && f.position.clone().sub(root).dot(retreat) < retreat.lengthSq() * .25) {
            // The accepted pose can straddle the raised finite lip. Lift that
            // unchanged pose before retreating, rather than pushing it through
            // the lip or repeatedly restoring the same trapped presentation.
            f.position.copy(root).addScaledVector(support.normal, .25);
            projectPosedBody(f.position, history);
          }
          group.position.add(f.position.clone().sub(root));
        }
      }
      const fallback = protectObject(group, f, true);
      return { ...fallback, poseRejected: true, candidate: rejected,
        ...(contourRetreat ? {contourRetreat} : {}),
        accepted: !fallback.recovering && !fallback.blocked && !fallback.solidSweepBlocked &&
          !fallback.narrowphase?.exhausted && fallback.accepted !== false, snapshotMs: transaction.snapshotMs,
        snapshotBytes: transaction.snapshotBytes, transactionMs: performance.now() - started };
    }
    // An established history is not replaced by an unresolved publication.
    // First posed history still needs explicit caller certification/admission.
    if (history.historyCounts && (!posedBodies.has(f) || history.covers?.length) &&
        (recovering || blocked || solidSweepBlocked || narrowphase.exhausted)) {
      // Nothing is presented, but the resolved root correction still belongs to
      // this step. Withholding it, as the admission path above already learned,
      // let the flight keep driving the buried root deeper into the slope: the
      // bounded lift could never catch up, the root stayed inside the hill and
      // the display had no certifiable pose, so the dragon read as stuck on
      // every hill it hit. Apply it, then re-baseline the cover history exactly
      // as the settled clear-frame path does: the rejected proposal's previous
      // endpoint was penetrating, and sweeping from it would reject every
      // later frame. Only the ordinary endless-history contract is corrected;
      // the posed-body trial keeps its own explicit history ownership.
      let rootMoved = false;
      if (!posedBodies.has(f) && offset.lengthSq() > 0) {
        f.position.add(offset);
        if (f.state) f.state.altitude = f.position.y;
        group.position.add(offset);
        group.updateMatrixWorld(true);
        history.position.copy(f.position);
        history.baseline = true;
        history.meshes = new WeakMap();
        history.covers = null;
        history.tree = null;
        rootMoved = true;
      }
      return {ms:performance.now()-started,spheres:coverCount,pushes,bodyPushes,narrowphase,
        displacement:rootMoved?offset.length():0,maxRadius,terrainLift,blocked,recovering,solidResidual,
        solidSweepBlocked,newCoverHistory,accepted:false,poseRejected:false};
    }
    if (f._admitPresentation && f._admitPresentation(offset) !== true) {
      // Nothing is presented, but an embedded flight root still needs its
      // resolved correction. Withholding it made every bounded lift
      // uncertifiable at the old pose, so the root could never climb out of a
      // hill and the display stayed frozen for the whole approach.
      f.position.add(offset);
      if (f.state) f.state.altitude = f.position.y;
      return {ms:performance.now()-started,spheres:coverCount,pushes,bodyPushes,narrowphase,
        displacement:offset.length(),maxRadius,terrainLift,blocked,recovering,solidResidual,
        solidSweepBlocked,newCoverHistory,accepted:false,poseRejected:false};
    }
    f.position.add(offset);
    if (f.state) f.state.altitude = f.position.y;
    group.position.add(offset);
    group.updateMatrixWorld(true);
    let frozenHistory = 0;
    if (compactHistory) {
      for (const {saved, frame} of acceptedFrames) {
        frame.offset = offset.clone();
        frozenHistory += saved.publish(frame);
      }
    }
    for (let i=0;!compactHistory && i<coverCount;i++) {
      const s=worldCover[i];
      let accepted = s.saved.get(s.source);
      if (!accepted) {
        accepted = {center: new THREE.Vector3(), r: 0};
        s.saved.set(s.source, accepted);
      }
      // All old-endpoint queries and rollback gates have finished. Reuse this
      // controller/mesh-owned record without mutating an in-flight proposal.
      accepted.center.copy(s.center).add(offset);
      accepted.r = s.r;
    }
    history.historyCounts = {frames: acceptedFrames.length, frozen: frozenHistory,
      leafPublications: compactHistory ? 0 : coverCount,
      replayed: acceptedFrames.reduce((sum, entry) => sum + entry.saved.replayed, 0),
      groups: acceptedFrames.reduce((sum, entry) => sum + (entry.frame.groups?.size ?? 0), 0),
      rootGroups: sourceGroups?.length ?? 0, hierarchyLeaves: sourceGroups ? tree.expandedLeaves : coverCount,
      expandedGroups: sourceGroups ? tree.expandedGroups : 0};
    history.historyCounts.materializedCurrent = acceptedFrames.reduce((sum, entry) => sum + entry.frame.materialized, 0);
    history.position.copy(f.position);
    history.baseline = false;
    history.support = support;
    history.limbMinimum = limbMinimum + (support ? support.normal.dot(offset) : 0);
    for (const matrix of new Set(worldCover.slice(0, coverCount).map(s => s.matrix).filter(Boolean))) {
      matrix.elements[12] += offset.x; matrix.elements[13] += offset.y; matrix.elements[14] += offset.z;
    }
    if (posedBodies.has(f)) history.covers = worldCover.slice(0, coverCount).map(s =>
      ({ center: s.center.clone().add(offset), r: s.r, support: s.support,
        ...(geometricCoverRefinement ? {source:s.source, saved:s.saved} : {}),
        meshName: s.meshName, start: s.source.start, end: s.source.end,
        ...(s.triangle ? {triangle:s.triangle, matrix:s.matrix} : {}) }));
    if (geometricCoverRefinement && history.covers)
      history.tree = coverHierarchy(history.covers, false, history.tree);
    if (pushes) {
      f.targetAlt = Math.max(f.targetAlt, f.position.y);
      f.verticalSpeed = Math.max(0, f.verticalSpeed);
    }
    return { ms: performance.now() - started, buildMs: built - started, solveMs: performance.now() - built, spheres: coverCount, pushes, bodyPushes, narrowphase, displacement: offset.length(), maxRadius, terrainLift, blocked, recovering, solidResidual,
      ...(terrainSweep.work || terrainSweep.exhausted ? {terrainSweep} : {}),
      ...(poseTransactions.has(f) ? { accepted: !recovering, poseRejected: false } : {}),
      ...(transaction ? { snapshotMs: transaction.snapshotMs, snapshotBytes: transaction.snapshotBytes } : {}),
      ...(support ? { exactLimbSupport: { normal: support.normal.toArray(), constant: support.constant,
        minimum: history.limbMinimum, scope: 'limb triangle vertices against registered support plane only' } } : {}),
      ...(posedBodies.has(f) ? { bodyEnvelope: support ?
        'complete-covers-with-exact-limb-plane-support' : 'complete-posed-triangle-covers',
        solidSweepBlocked, newCoverHistory, rejectedSweeps: history.rejectedSweeps } : {}) };
  };

  const clipCamera = (origin, position, r = 0.8) => {
    // Keep the lens on the subject's side of the actual rendered hillside,
    // not merely above heightAt at the lens. Do not move the animal or hide
    // terrain to repair an occluded chase shot.
    if (ground && ground.floor(origin, r) <= origin.y && !ground.sweep(origin, r, position, r)) {
      const end = position.clone(), test = origin.clone();
      let lo = 0, hi = 1;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) * 0.5;
        test.lerpVectors(origin, end, mid);
        if (ground.sweep(origin, r, test, r)) lo = mid; else hi = mid;
      }
      position.lerpVectors(origin, end, Math.max(0, lo - 0.002));
    }
    const distance = origin.distanceTo(position);
    if (nearest(origin, distance + r) < 0) return;
    const end = position.clone(), test = origin.clone();
    const steps = Math.max(1, Math.ceil(distance / (r * 0.5)));
    for (let i = 1; i <= steps; i++) {
      test.lerpVectors(origin, end, i / steps);
      if (projectSphere(test, r)) { position.copy(test); return; }
    }
  };

  /**
   * Resolve one fixed step for a FlightController-like body:
   * push the position out of solids and turn the velocity channels into a
   * stable slide / climb-away. Returns the contact record or null.
   */
  const steerContact = (f, heading, pitch, dt) => {
    // A velocity projection is not an instantaneous pose rotation. Rotating
    // a 14 m wingspan in one tick caused metre-scale post-pose recoveries.
    // Keep full positional pushout, but give contact steering finite angular
    // speed. Immediate arrival (dt=0) can establish its pose before rendering.
    const yaw = Math.atan2(Math.sin(heading - f.heading), Math.cos(heading - f.heading));
    f.heading += dt > 0 ? THREE.MathUtils.clamp(yaw, -1.2 * dt, 1.2 * dt) : yaw;
    f.pitch += dt > 0 ? THREE.MathUtils.clamp(pitch - f.pitch, -0.9 * dt, 0.9 * dt) : pitch - f.pitch;
  };
  const resolve = (f, dt) => {
    if (posedBodies.has(f) && histories.get(f)?.covers) {
      const delta = projectPosedBody(f.position, histories.get(f));
      if (!delta) return null;
      if (delta.y > 0) f.verticalSpeed = Math.max(0, f.verticalSpeed);
      return { normal: delta.clone().normalize(), depth: delta.length(), inside: false,
        experiment: 'complete-posed-triangle-covers' };
    }
    let contact = null;
    for (let i = 0; i < iterations; i++) {
      const inside = insideAbove(f.position);
      const d = nearest(f.position, inside ? 256 : radius);
      if (d < 0) break;
      if (inside) {
        // embedded: exit through the nearest surface point
        if (d > 1e-4) _dir.copy(_point).sub(f.position).normalize();
        else _dir.copy(_normal).negate();
        f.verticalSpeed = 0;
      } else {
        _dir.copy(f.position).sub(_point);
        if (_dir.lengthSq() > 1e-8) _dir.normalize();
        else _dir.copy(_normal);
      }
      f.position.copy(_point).addScaledVector(_dir, radius + 0.002);
      contact = contact ?? { normal: _dir.clone(), depth: radius - d, inside };
    }
    if (!contact) return null;

    const n = contact.normal;
    if (n.y > 0.55) {
      // ledge / roof / crown: same contract as the terrain floor — ride up
      steerContact(f, f.heading, Math.max(f.pitch, 0.16), dt);
      f.verticalSpeed = Math.max(0, f.verticalSpeed);
      return contact;
    }
    // wall or underside: project the velocity onto the contact plane (slide)
    const cp = Math.cos(f.pitch), sp = Math.sin(f.pitch);
    const vx = Math.sin(f.heading) * cp * f.speed, vy = sp * f.speed, vz = Math.cos(f.heading) * cp * f.speed;
    const vn = vx * n.x + vy * n.y + vz * n.z;
    let sx = vx, sy = vy, sz = vz;
    if (vn < 0) { sx -= vn * n.x; sy -= vn * n.y; sz -= vn * n.z; }
    const horiz = Math.hypot(sx, sz);
    if (horiz > 1) {
      const sp2 = Math.hypot(sx, sy, sz);
      f.speed = THREE.MathUtils.clamp(sp2, 8.5, 34);
      steerContact(f, Math.atan2(sx, sz), Math.asin(THREE.MathUtils.clamp(sy / Math.max(1e-4, sp2), -1, 1)), dt);
    } else {
      // head-on: walk the heading onto the wall's horizontal tangent, stop diving
      let tx = -n.z, tz = n.x;
      if (tx * vx + tz * vz < 0) { tx = -tx; tz = -tz; }
      steerContact(f, Math.atan2(tx, tz), Math.max(f.pitch, 0.10), dt);
      f.turnRate = 0;
    }
    f.targetAlt = Math.max(f.targetAlt, f.position.y);
    return contact;
  };

  // A landing surface is below the querying body, not the highest roof in
  // the district. Reuse the registered triangles and exact closest-point test.
  const contactHeight = (x, z, ceiling = Infinity) => {
    let top = ground ? ground.floor(new THREE.Vector3(x, -Infinity, z), 0) : -Infinity;
    if (top > ceiling) top = -Infinity;
    for (const t of cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
      if (t[10] < 0.5) continue; // walls and downward-facing ceilings cannot support
      const y = t[1] - (t[9] * (x - t[0]) + t[11] * (z - t[2])) / t[10];
      if (y <= top || y > ceiling) continue;
      closestOnTri(t, x, y, z, _q);
      if (Math.hypot(_q[0] - x, _q[1] - y, _q[2] - z) < 1e-7) top = y;
    }
    return top;
  };
  const contactSurface = (x, z, ceiling = Infinity) => {
    const y = contactHeight(x, z, ceiling);
    if (!Number.isFinite(y)) return null;
    for (const t of cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
      if (t[10] < .5) continue;
      closestOnTri(t, x, y, z, _q);
      if (Math.hypot(_q[0]-x, _q[1]-y, _q[2]-z) < 1e-7)
        return { height: y, normal: new THREE.Vector3(t[9], t[10], t[11]) };
    }
    return null;
  };
  const supportPlane = (f, x, z) => {
    const surface = contactSurface(x, z, f.position.y);
    return surface ? new THREE.Plane(surface.normal,
      -surface.normal.dot(new THREE.Vector3(x, surface.height, z))) : null;
  };
  const usesFiniteFlightClearance = f => !!(f.finiteSupportLanding &&
    f.input?.manual && f.input.pitch < 0 &&
    contactAdvancement.has(f) && histories.get(f)?.covers);

  // Sufficient source-volume certificate. Existing ordered buckets and terrain
  // bounds retain complete source coverage; every possible contact is UNKNOWN.
  const clearSourceBounds = (box, budget) => {
    const center=box.getCenter(new THREE.Vector3());
    if (insideAbove(center)) return false;
    for (const [grid,size] of localGrids)
      for(let x=Math.floor(box.min.x/size);x<=Math.floor(box.max.x/size);x++)
        for(let z=Math.floor(box.min.z/size);z<=Math.floor(box.max.z/size);z++){
          const bucket=grid.get(key(x,z));if(!bucket)continue;
          const nodes=bucketBounds.get(bucket)??buildBucketBounds(bucket);
          for(let n=0;n<nodes.length;){
            if(--budget.left<0)return false;
            const node=nodes[n],b=node.bounds;
            if(b[0]>box.max.x||b[3]<box.min.x||b[1]>box.max.y||b[4]<box.min.y||
               b[2]>box.max.z||b[5]<box.min.z){n=node.next;continue;}
            n++;if(node.end-node.start>32)continue;
            for(let j=node.start;j<node.end;j++){
              if(--budget.left<0)return false;
              const t=bucket[j];
              if(t[13]<=box.max.y&&t[14]>=box.min.y&&
                 Math.min(t[0],t[3],t[6])<=box.max.x&&Math.max(t[0],t[3],t[6])>=box.min.x&&
                 Math.min(t[2],t[5],t[8])<=box.max.z&&Math.max(t[2],t[5],t[8])>=box.min.z)return false;
            }
          }
        }
    return true;
  };
  return {
    // Derive the plane from an actual registered upward triangle, never from
    // an arbitrary caller-provided floor height. Its infinite extension is a
    // conservative restriction, not permission to fall through other surfaces.
    useExactLimbSupport: (f, x = f.position.x, z = f.position.z) => {
      if (!contactAdvancement.has(f)) throw Error('Contact-aware accepted poses required');
      if (exactSupports.has(f)) throw Error('Exact limb support already has an owner');
      const y = contactHeight(x, z, f.position.y);
      let plane;
      for (const t of cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
        if (t[10] <= .5) continue;
        closestOnTri(t, x, y, z, _q);
        if (Math.hypot(_q[0]-x, _q[1]-y, _q[2]-z) > 1e-6) continue;
        plane = new THREE.Plane(new THREE.Vector3(t[9], t[10], t[11]),
          -(t[9]*t[0]+t[10]*t[1]+t[11]*t[2]));
        break;
      }
      if (!plane) throw Error('Registered upward solid support triangle required');
      exactSupports.set(f, { plane, revision: f.arrivalRevision });
      return () => clearExactSupport(f);
    },
    alignExactLimbSupport: f => {
      const current = exactSupports.get(f);
      if (!current || !f.finiteSupportLanding || !f.perched) return false;
      if (current.revision !== f.arrivalRevision || !contactAdvancement.has(f)) return false;
      const plane = supportPlane(f, f.position.x, f.position.z);
      if (!plane) return false;
      if (plane.normal.distanceToSquared(current.plane.normal) < 1e-12 &&
          Math.abs(plane.constant-current.plane.constant) < 1e-6) return false;
      // Only the already-owned limb support changes plane. Every other face
      // and every nonlimb triangle still uses the unchanged padded covers.
      clearExactSupport(f);
      exactSupports.set(f, { plane, revision: f.arrivalRevision });
      return true;
    },
    contactHeight, contactSurface,
    // Finite solids are already owned by the complete accepted-cover sweep.
    // They remain landing supports, but are not an endless terrain altitude
    // target. Unowned/default callers retain the historical combined query.
    flightClearanceHeight: (f, x, z) =>
      usesFiniteFlightClearance(f) ?
        (ground ? ground.floor(new THREE.Vector3(x, -Infinity, z), 0) : -Infinity) :
        contactHeight(x, z, f.position.y),
    usesFiniteFlightClearance,
    inspectTriangleCovers: f => (histories.get(f)?.covers ?? []).map(s => ({
      mesh: s.meshName, start: s.start, end: s.end, center: s.center.toArray(), radius: s.r,
      ...(s.triangle ? {triangle:s.triangle.map(p=>new THREE.Vector3(...p).applyMatrix4(s.matrix).toArray())} : {}),
    })),
    // Observational only: replay the original direct sweep without changing
    // roots, covers, support ownership or acceptance.
    inspectRootSweep: (f, proposed) => {
      const history = histories.get(f);
      if (!history?.covers) return null;
      const move = proposed.clone().sub(history.position), point = new THREE.Vector3();
      const blockers = [];
      history.covers.forEach((s, index) => {
        const trace = {};
        const fraction = contactFraction(s.center, point.copy(s.center).add(move),
          s.r, s.r, s.support, false, trace, f.finiteSupportLanding ? history.support : null);
        if (fraction < 1) blockers.push({ index, mesh: s.meshName, start: s.start, end: s.end,
          center: s.center.toArray(), radius: s.r,
          support: s.support ? { normal: s.support.normal.toArray(), constant: s.support.constant } : null,
          fraction, hit: trace.hit });
      });
      return { root: history.position.toArray(), proposed: proposed.toArray(),
        move: move.toArray(), covers: history.covers.length, blockers };
    },
    finiteFlightBlocked: (f, dt) => {
      const history = histories.get(f);
      if (!usesFiniteFlightClearance(f)) return false;
      const distance = Math.cos(f.pitch) * f.speed * dt;
      const move = new THREE.Vector3(Math.sin(f.heading) * distance, 0, Math.cos(f.heading) * distance);
      const point = new THREE.Vector3();
      return history.covers.some(s =>
        contactFraction(s.center, point.copy(s.center).add(move), s.r, s.r, s.support, true,
          null, f.finiteSupportLanding ? history.support : null) < 1);
    },
    handlesTerrain: f => !!ground && previous.has(f),
    beginStep: f => {
      if(f._admitPresentation)f._admitPresentation._clearSourceBounds=clearSourceBounds;
      const history = histories.get(f);
      if (history?.position.distanceToSquared(f.position) > 1e-8 ||
          (poseTransactions.has(f) && history?.arrivalRevision !== f.arrivalRevision)) histories.delete(f);
      previous.set(f, f.position.clone());
    },
    resolve,
    projectSphere,
    protectObject,
    beginPose,
    usesAcceptedPoseTransaction: f => poseTransactions.has(f),
    useContactAwareAdvancement: f => {
      if (!poseTransactions.has(f)) throw Error('Accepted pose transactions are required');
      contactAdvancement.add(f);
      return () => { contactAdvancement.delete(f); clearExactSupport(f); };
    },
    useAcceptedPoseTransaction: f => {
      if (!posedBodies.has(f) || !histories.get(f)?.covers)
        throw Error('Complete posed covers are required before enabling pose transactions');
      poseTransactions.add(f);
      return () => { poseTransactions.delete(f); pendingPoses.delete(f); contactAdvancement.delete(f);
        clearExactSupport(f); };
    },
    // Caller owns this default-off trial and its lifetime. Registration requires
    // a real posed history; arrival invalidation restores the nominal fallback.
    usePosedBodyEnvelope: f => {
      // A clear-frame baseline keeps the root history but has no measured
      // covers (the skip path clears them). Accepting that here makes the very
      // next useAcceptedPoseTransaction throw, which permanently disables the
      // display on the frame the dragon first boots over open water. Require
      // the complete posed history this contract promises; the display already
      // retries the opt-in on a later near-solid frame.
      if (!histories.get(f)?.covers)
        throw Error('A measured posed body is required before opting in');
      posedBodies.add(f); posedPositions.set(f.position, f);
      return () => {
        posedBodies.delete(f); posedPositions.delete(f.position);
        poseTransactions.delete(f); pendingPoses.delete(f); contactAdvancement.delete(f);
        clearExactSupport(f);
      };
    },
    clipCamera,
    nearest: (p, maxDist) => nearest(p, maxDist),
    insideAbove: (p) => insideAbove(p),
    radius,
    assetsReady,
    get triCount() { return triCount; },
    get cellCount() { return cells.size; },
    get componentCount() { return componentCount; },
  };
}
