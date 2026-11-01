import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as T from 'three';
import {checkSweep} from './departurecover58-oracle.mjs';

const dir = resolve(process.argv[2]), out = resolve(process.argv[3]);
const game = JSON.parse(readFileSync(resolve(dir, 'game.json')));
const first = game.rows.find(r => !r.physical.clear);
assert(first, 'retain the first original signed failure');
const pose = JSON.parse(readFileSync(resolve(dir, first.name + '-pose.json')));
const solids = game.setup.triangles.flatMap(s =>
  [[0, 1, 2], [0, 2, 3]].map(ids => ids.map(i => s.corners[i])));
const exact = checkSweep(pose.meshes, [0, 0, 0], solids);
assert.equal(exact.triangles, 79088);
assert.equal(pose.meshes.length, 70);
const worst = first.physical.worst;
const source = game.setup.triangles.find(s => s.name === worst.solid);
const normal = new T.Vector3(...source.normal);
const signed = new T.Vector3(...worst.world).sub(new T.Vector3(...source.corners[0])).dot(normal);
assert(signed < -1e-7);
assert(Math.abs(signed - worst.signedDistance) < 1e-7);
const result = {
  source: dir, first: first.name, worst, independentlyComputedSignedDistance: signed,
  completeOracle: {triangles: exact.triangles, pairs: exact.pairs, intersections: exact.hits.length},
  coverGrowth: game.rows.map(r => ({name: r.name, covers: r.envelope.spheres,
    limbCovers: r.coverProof.filter(p => /^(leg|toe|footclaw)\d/.test(p.mesh))
      .reduce((n, p) => n + p.covers, 0)})),
  owners: ['controller intent', 'root collision', 'pending pose acceptance', 'exact limb support'],
  diagnosis: 'Geometry mode reassigned limb cover construction away from its established support path. Restore that path; do not add a motion owner. Zero finite triangle intersections does not satisfy the signed finite-support gate.',
  signedGateRemainsFailed: true
};
writeFileSync(out, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
