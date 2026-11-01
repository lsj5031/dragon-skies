import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as T from 'three';

const dir = resolve(process.argv[2]), out = resolve(process.argv[3]);
const game = JSON.parse(readFileSync(resolve(dir, 'game.json')));
const support = new T.Plane(new T.Vector3(0, 1, 0), -120);
const rows = [];
for (const phase of ['second-settle', 'outside']) {
  const row = game.observations.find(r => r.phase === phase && r.envelope.candidate?.blockedCover);
  const block = row.envelope.candidate.blockedCover;
  const a = new T.Vector3(...block.before), b = new T.Vector3(...block.after);
  const move = b.clone().sub(a), dr = block.radiusAfter - block.radiusBefore;
  const hits = [];
  for (const surface of game.setup.triangles) for (const ids of [[0, 1, 2], [0, 2, 3]]) {
    const vertices = ids.map(i => new T.Vector3(...surface.corners[i]));
    const n = vertices[1].clone().sub(vertices[0]).cross(vertices[2].clone().sub(vertices[0])).normalize();
    if (n.y < 0) n.negate();
    if (vertices.every(v => support.distanceToPoint(v) <= 0)) continue;
    const planes = [new T.Plane(n.clone().negate(), n.dot(vertices[0])), support];
    for (let i = 0; i < 3; i++) {
      const inward = n.clone().cross(vertices[(i + 1) % 3].clone().sub(vertices[i])).normalize();
      planes.push(new T.Plane(inward, -inward.dot(vertices[i])));
    }
    let lo = 0, hi = 1, active = null;
    const intervals = planes.map((p, index) => {
      const gap = p.distanceToPoint(a) + block.radiusBefore + .001;
      const rate = p.normal.dot(move) + dr;
      if (Math.abs(rate) < 1e-14) { if (gap < 0) hi = -1; }
      else if (rate > 0) {
        if (-gap / rate > lo) { lo = -gap / rate; active = index; }
      } else hi = Math.min(hi, -gap / rate);
      return {index, normal: p.normal.toArray(), constant: p.constant, gap, rate};
    });
    if (lo <= hi && lo < 1) hits.push({surface: surface.name, ids, fraction: Math.max(0, lo - 1e-7),
      activePlane: intervals[active], contactNormal: active === null ? null :
        planes[active].normal.clone().negate().toArray(), intervals});
  }
  rows.push({phase, time: row.time, block, desiredMove: move.toArray(), hits,
    rootProposal: row.proposal.root, retainedRoot: row.root,
    responsePath: 'signed finite-volume sweep rejects candidate; complete pose rollback; nearest zero-thickness skin alone chooses stance retreat; legacy fallback may assign +0.25 support-normal lift'});
}
writeFileSync(out, JSON.stringify({source: dir, baseline: 'ea338be76437425f88978ad8c035bc755b7dfcd4',
  owners: ['controller intent', 'root collision', 'pending-pose transaction', 'exact limb support'],
  duplicateResponseAssignments: ['nearest-skin stance retreat after signed rejection', 'fallback support-normal lift after retreat clipping'],
  rows}, null, 2));
console.log(JSON.stringify(rows.map(r => ({phase: r.phase, mesh: r.block.mesh, hits: r.hits}))));
