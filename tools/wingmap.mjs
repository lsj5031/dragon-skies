/**
 * ASCII planform of the posed wing, in the wing's own span/chord frame.
 *
 *   node tools/wingmap.mjs [flapAmp] [flapPhase]
 *
 * X = outboard, Y = toward the trailing edge. '#' is sheet, '|' a finger bone,
 * 'o' ribs, 'W' the wrist.
 */
import * as THREE from 'three';
import { DragonRig } from '../src/dragon/anatomy.js';
import { createControls } from '../src/dragon/flight.js';

const amp = Number(process.argv[2] ?? 0);
const phase = Number(process.argv[3] ?? 0);
const rig = new DragonRig({ lod: 'near' });
const c = createControls();
c.flapAmp = amp;
c.flapPhase = phase;
for (let i = 0; i < 60; i++) rig.pose(c, i / 60);
const w = rig.j.wings[0];

const S = new THREE.Vector3().subVectors(w.wrist, w.shoulder).normalize();
const C = new THREE.Vector3().subVectors(w.fingers[4][3], w.wrist);
C.addScaledVector(S, -C.dot(S)).normalize();
const O = w.shoulder;
const span = (p) => p.clone().sub(O).dot(S);
const ch = (p) => p.clone().sub(O).dot(C);

// collect sheet samples: rib lines are enough to show the outline
const pts = [];
for (const rib of w.ribPoints) for (const p of rib) pts.push(p);
for (const rib of w.armRibs) for (const p of rib) pts.push(p);

const xs = pts.map(span), ys = pts.map(ch);
const x0 = Math.min(...xs), x1 = Math.max(...xs);
const y0 = Math.min(...ys), y1 = Math.max(...ys);
const W = 76, H = 34;
const grid = Array.from({ length: H }, () => new Array(W).fill(' '));
const put = (p, ch2) => {
  const px = Math.round(((span(p) - x0) / (x1 - x0)) * (W - 1));
  // trailing edge at the bottom: flip chord
  const py = Math.round(((y1 - ch(p)) / (y1 - y0)) * (H - 1));
  if (px >= 0 && px < W && py >= 0 && py < H) grid[py][px] = ch2;
};
for (const rib of w.ribPoints) for (const p of rib) put(p, 'o');
for (const rib of w.armRibs) for (const p of rib) put(p, 'o');
for (let f = 0; f < 5; f++) for (const p of w.fingers[f]) put(p, '|');
put(w.wrist, 'W');
put(w.elbow, 'E');
put(w.shoulder, 'S');
console.log(`span ${(x1 - x0).toFixed(2)}   chord ${(y1 - y0).toFixed(2)}   ratio ${((x1 - x0) / (y1 - y0)).toFixed(2)}`);
console.log(`shoulder ${span(w.shoulder).toFixed(2)},${ch(w.shoulder).toFixed(2)}  wrist ${span(w.wrist).toFixed(2)},${ch(w.wrist).toFixed(2)}  elbow ${span(w.elbow).toFixed(2)},${ch(w.elbow).toFixed(2)}`);
for (let f = 0; f < 5; f++) {
  const p = w.fingers[f][3];
  console.log(`finger ${f} tip ${span(p).toFixed(2)},${ch(p).toFixed(2)}  (out ${(span(p) - span(w.wrist)).toFixed(2)}, back ${(ch(p) - ch(w.wrist)).toFixed(2)})`);
}
const bodyRib = w.ribPoints[5];
const hip = bodyRib[bodyRib.length - 1];
console.log(`body rib end ${span(hip).toFixed(2)},${ch(hip).toFixed(2)}  (out ${(span(hip) - span(w.wrist)).toFixed(2)}, back ${(ch(hip) - ch(w.wrist)).toFixed(2)})`);
const armFl = w.armRibs[1];
console.log(`arm flank start ${span(armFl[0]).toFixed(2)},${ch(armFl[0]).toFixed(2)}  mid ${span(armFl[11]).toFixed(2)},${ch(armFl[11]).toFixed(2)}`);
console.log(grid.map((r) => r.join('')).join('\n'));
