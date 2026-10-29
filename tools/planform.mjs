/**
 * Chord-vs-span of the posed wing, straight out of the rig — no browser.
 *
 * The wing is a fan now, so measuring rib0 against rib4 at matching samples is
 * meaningless (the sample that is mid-arm on the leading edge is at the wrist on
 * the trailing one). Instead the whole outline is projected onto the wing's own
 * span and chord axes and binned by span: that is the number a planform is.
 */
import * as THREE from 'three';
import { DragonRig } from '../src/dragon/anatomy.js';
import { createControls } from '../src/dragon/flight.js';

const rig = new DragonRig({ lod: 'near' });
const c = createControls();
rig.pose(c, 0);
const w = rig.j.wings[0];
const S = new THREE.Vector3().subVectors(w.wrist, w.shoulder).normalize();
const chord = new THREE.Vector3().subVectors(w.fingers[3][3], w.wrist);
chord.addScaledVector(S, -chord.dot(S)).normalize();
const origin = w.shoulder;
const span = (p) => p.clone().sub(origin).dot(S);
const ch = (p) => p.clone().sub(origin).dot(chord);

const pts = [];
for (let k = 0; k < w.ribPoints[0].length; k++) pts.push(w.ribPoints[0][k]);
for (const r of w.armRibs) for (const p of r) pts.push(p);
for (const f of [1, 2, 3, 4]) for (const p of w.fingers[f]) pts.push(p);
const bodyRib = w.ribPoints[w.ribPoints.length - 1];
for (let k = bodyRib.length - 1; k >= 0; k--) pts.push(bodyRib[k]);

const maxS = span(w.fingers[0][3]);
const bins = 12;
const rows = Array.from({ length: bins + 1 }, () => [Infinity, -Infinity]);
for (const p of pts) {
  const s = span(p), q = ch(p);
  if (s < 0 || s > maxS) continue;
  const b = Math.round((s / maxS) * bins);
  rows[b][0] = Math.min(rows[b][0], q);
  rows[b][1] = Math.max(rows[b][1], q);
}
let best = 0, bestAt = 0;
rows.forEach(([a, b], i) => {
  if (!isFinite(a)) return;
  const width = b - a;
  if (width > best) { best = width; bestAt = (i / bins) * maxS; }
  console.log(`${((i / bins) * maxS).toFixed(2)}  chord ${width.toFixed(2)}`);
});
console.log(`span ${maxS.toFixed(2)}  max chord ${best.toFixed(2)} at ${bestAt.toFixed(2)}`);
console.log(`span / chord ${(maxS / best).toFixed(2)}   (the painting is ~2.4)`);
