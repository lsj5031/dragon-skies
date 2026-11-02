import * as THREE from 'three';

const closest = new THREE.Vector3(), hit = new THREE.Vector3();
const direction = new THREE.Vector3(), ray = new THREE.Ray();
const d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), r = new THREE.Vector3();
const first = new THREE.Vector3(), second = new THREE.Vector3();
function segmentsWithin(p, q, a, b, limit) {
  d1.subVectors(q, p); d2.subVectors(b, a); r.subVectors(p, a);
  const aa = d1.lengthSq(), ee = d2.lengthSq(), f = d2.dot(r);
  let s = 0, t = 0;
  if (aa === 0 && ee === 0) return p.distanceToSquared(a) <= limit;
  if (aa === 0) t = THREE.MathUtils.clamp(f / ee, 0, 1);
  else {
    const c = d1.dot(r);
    if (ee === 0) s = THREE.MathUtils.clamp(-c / aa, 0, 1);
    else {
      const bb = d1.dot(d2), denominator = aa * ee - bb * bb;
      if (denominator > 0) s = THREE.MathUtils.clamp((bb * f - c * ee) / denominator, 0, 1);
      t = (bb * s + f) / ee;
      if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / aa, 0, 1); }
      else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((bb - c) / aa, 0, 1); }
    }
  }
  first.copy(p).addScaledVector(d1, s); second.copy(a).addScaledVector(d2, t);
  return first.distanceToSquared(second) <= limit;
}

// Vertex/face and edge/edge minima cover disjoint triangles. Segment/face
// intersections additionally cover an edge piercing the other face's interior.
export function trianglesWithinSkin(a, b, skin) {
  const av = [a.a, a.b, a.c], bv = [b.a, b.b, b.c], limit = skin * skin;
  for (const p of av) {
    b.closestPointToPoint(p, closest);
    if (p.distanceToSquared(closest) <= limit) return true;
  }
  for (const p of bv) {
    a.closestPointToPoint(p, closest);
    if (p.distanceToSquared(closest) <= limit) return true;
  }
  for (const [vertices, face] of [[av, b], [bv, a]]) for (let i = 0; i < 3; i++) {
    const p = vertices[i], q = vertices[(i + 1) % 3];
    direction.subVectors(q, p);
    const length = direction.length();
    if (length === 0) continue;
    ray.set(p, direction.multiplyScalar(1 / length));
    if (ray.intersectTriangle(face.a, face.b, face.c, false, hit) &&
        hit.distanceToSquared(p) <= length * length) return true;
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    if (segmentsWithin(av[i], av[(i + 1) % 3], bv[j], bv[(j + 1) % 3], limit)) return true;
  return false;
}
