/**
 * Silhouette ratios of the posed rig — no browser.
 *
 * The reference painting measures out (616x338, foreshortened 3/4 view from
 * below) at roughly: head ~0.95 of the torso, neck 0.4-0.8, tail ~2, and a
 * wingspan about 2.4x the nose-to-tail length. Those four numbers are what make
 * the thing read as the same animal; paint and detail are the rest. Run this
 * before and after a change instead of squinting at a render.
 */
import { DragonRig, HEAD_SCALE } from '../src/dragon/anatomy.js';
import { createControls } from '../src/dragon/flight.js';

const rig = new DragonRig({ lod: 'near' });
const c = createControls();
c.flapAmp = 0;
const j = rig.pose(c, 0);

const arc = (pts) => {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]);
  return L;
};
const T = rig.TAIL_N, TO = rig.TORSO_N, R = rig.rings;
const tailL = arc(j.body.slice(0, T + 1));
const torsoL = arc(j.body.slice(T, T + TO + 1));
const neckL = arc(j.body.slice(T + TO, R));

// head: the skull's own stations run -0.32 .. 0.815 in head space
const headLen = 1.135 * HEAD_SCALE;

const span = j.wings[0].fingers[0][3].distanceTo(j.wings[1].fingers[0][3]);
const total = tailL + torsoL + neckL + headLen;
const rm = (v) => v.toFixed(2);
const ratio = (a, b) => (a / b).toFixed(2);

console.log(`head ${rm(headLen)}  neck ${rm(neckL)}  torso ${rm(torsoL)}  tail ${rm(tailL)}`);
console.log(`head/torso ${ratio(headLen, torsoL)}   neck/torso ${ratio(neckL, torsoL)}`
  + `   tail/torso ${ratio(tailL, torsoL)}`);
console.log(`span ${rm(span)}   span/total ${ratio(span, total)}   span/head ${ratio(span, headLen)}`);

console.log(`ring gap ${rm(torsoL / TO)}`);
