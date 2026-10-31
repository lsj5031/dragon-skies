import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';

const rows = [], failures = [];
for (const spec of [
  ...[false, true].flatMap(roof => [false, true].map(control => ({ roof, control }))),
  { roof: true, control: true, edge: true },
  { roof: true, control: false, raisedPose: true },
]) {
  const { roof, control, edge, raisedPose } = spec;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 30));
  const sources = [wall];
  if (roof) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(12, 1, 12));
    mesh.position.set(0, 5, 0); sources.push(mesh);
  }
  const c = createCollision({ sources }), group = new THREE.Group();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-4, -.4, -.4, -4, .4, -.4, -4, 0, .4], 3));
  const mesh = new THREE.Mesh(geometry); mesh.name = 'opposed-posed-triangle'; group.add(mesh);
  if (raisedPose) {
    const raised = mesh.clone(); raised.position.y = 3.2; raised.name = 'raised-roof-witness'; group.add(raised);
  }
  const f = { position: new THREE.Vector3(3, 0, 0), heading: 0, pitch: 0, speed: 20,
    verticalSpeed: 0, targetAlt: 0, turnRate: 0, state: {}, arrivalRevision: 0 };
  if (edge) f.position.z = 5;
  const trace = [];
  for (let i = 0; i < 48; i++) {
    const before = f.position.clone();
    c.beginStep(f);
    const requested = new THREE.Vector3(0, 0, control ? (edge || i < 16 ? .2 : -.2) : 0);
    f.position.add(requested); c.resolve(f, 1 / 120);
    const body = f.position.clone();
    group.position.copy(f.position);
    const result = c.protectObject(group, f), motion = f.position.clone().sub(before);
    assert(motion.length() <= .250000001, 'unchanged endpoint bound');
    // The original finite roof has underside y=4.5. A previously below-roof
    // 3.4m body must not enter it, including intermediate body/posed segments.
    if (roof) for (const [stage, end] of [['body', body], ['posed', f.position]]) {
      for (let sample = 0; sample <= 16; sample++) {
        const p = before.clone().lerp(end, sample / 16);
        const dx = Math.max(Math.abs(p.x) - 6, 0), dz = Math.max(Math.abs(p.z) - 6, 0);
        const dy = Math.max(4.5 - p.y, 0, p.y - 5.5);
        if (Math.hypot(dx, dy, dz) < 3.39)
          failures.push({ roof, control, i, stage, sample, reason: 'new roof overlap/crossing', position: p.toArray() });
        if (stage === 'posed') for (const object of group.children) {
          const a = object.geometry.attributes.position;
          for (let v = 0; v < a.count; v++) {
            const q = new THREE.Vector3().fromBufferAttribute(a, v).add(object.position).add(p);
            if (Math.abs(q.x) < 6 && Math.abs(q.z) < 6 && q.y > 4.5 && q.y < 5.5)
              failures.push({ i, sample, reason: 'posed vertex crosses roof', vertex: q.toArray() });
          }
        }
      }
    }
    if (control && !(motion.z * requested.z > .0001))
      failures.push({ roof, control, i, reason: 'ordinary tangent input lost', motion: motion.toArray() });
    const inside = c.insideAbove(f.position), distance = c.nearest(f.position, 4);
    assert(!(inside || distance >= 0 && distance < 3.39) || result.recovering,
      'preserve honest existing-overlap reporting');
    trace.push({ before: before.toArray(), body: body.toArray(), after: f.position.toArray(), result });
  }
  if (roof && !control) assert(trace.at(-1).result.recovering, 'closed roof remains honestly recovering');
  if (edge) assert(f.position.z > 9 && f.position.y > 1.1, 'ordinary tangent movement reaches free edge before rising');
  rows.push({ ...spec, final: f.position.toArray(), trace });
}
console.log(JSON.stringify({ passed: !failures.length, failures, rows }));
assert.equal(failures.length, 0, 'no new roof overlap and retained tangent input');
