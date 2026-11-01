import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';

const dir = resolve(process.argv[2]), out = resolve(process.argv[3]);
const game = JSON.parse(readFileSync(resolve(dir, 'game.json')));
const root = new URL('../', import.meta.url).pathname;
const source = execFileSync('git', ['-C', root, 'show', 'ea338be:src/world/collision.js'],
  {encoding:'utf8'}).replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`);
const previous = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).createCollision;
function fixture(create) {
  const solid = new T.Mesh(new T.BufferGeometry());
  solid.geometry.setAttribute('position', new T.Float32BufferAttribute(game.setup.triangles.flatMap(s =>
    [[0,1,2],[0,2,3]].flatMap(ids => ids.flatMap(i => s.corners[i]))), 3));
  const group = new T.Group(), geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([0,0,0,.01,0,0,0,.01,0], 3));
  const mesh = new T.Mesh(geometry); mesh.name = 'anonymous'; mesh.position.set(-650,121,503.5); group.add(mesh);
  const f = {position:new T.Vector3(-650,128,500), arrivalRevision:0, state:{}, targetAlt:128, verticalSpeed:0};
  const c = create({sources:[solid], geometricCoverRefinement:true});
  c.beginStep(f); c.protectObject(group,f); c.usePosedBodyEnvelope(f);
  c.protectObject(group,f); c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f);
  c.useExactLimbSupport(f); c.protectObject(group,f);
  f.finiteSupportLanding = true; f.perched = true;
  return {c,f,group,geometry};
}
function attempt(create) {
  const s = fixture(create), before = s.f.position.clone();
  s.c.beginStep(s.f); s.c.beginPose({flight:s.f,group:s.group});
  const p = s.geometry.attributes.position;
  for (let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)+.8);
  p.needsUpdate = true;
  const envelope = s.c.protectObject(s.group,s.f);
  return {...s, envelope, move:s.f.position.clone().sub(before)};
}
const on = attempt(createCollision), removed = attempt(previous);
const rootCase = fixture(createCollision), rootBefore = rootCase.f.position.clone();
const desiredRoot = rootBefore.clone().add(new T.Vector3(0, -.02, .8));
const firstBlock = rootCase.c.inspectRootSweep(rootCase.f, desiredRoot).blockers[0];
assert(firstBlock.hit.signedSupport && firstBlock.hit.activePlane);
assert(firstBlock.hit.contactNormal[2] < 0);
rootCase.c.beginStep(rootCase.f); rootCase.f.position.copy(desiredRoot);
rootCase.c.resolve(rootCase.f, 1/120);
assert.equal(rootCase.c.inspectRootSweep(rootCase.f, rootCase.f.position).blockers.length,0);
assert(Math.abs(rootCase.f.position.y - desiredRoot.y) < 1e-12, 'root retains requested descent, no lift');
assert(rootCase.f.position.z < desiredRoot.z, 'root uses bounded signed side-plane response');
for (const factor of [1, 12]) {
  const s = fixture(createCollision), before = s.f.position.clone();
  s.c.beginStep(s.f); s.f.position.add(new T.Vector3(0, -.02, .8).multiplyScalar(factor));
  s.c.resolve(s.f, factor/120);
  assert.equal(s.c.inspectRootSweep(s.f,s.f.position).blockers.length,0,
    'bounded signed response remains safe at 1x/12x dt');
  assert(s.f.position.y <= before.y, 'high-dt response cannot add lift');
}
assert(on.move.z < 0, 'signed-only entry separates opposite the bounded side-plane normal');
assert.equal(on.move.y, 0, 'signed response authors no lift');
assert(!on.envelope.poseRejected && on.envelope.accepted, 'feasible signed tangent accepts the whole pending pose');
assert(!on.envelope.solidSweepBlocked);
assert.equal(on.c.inspectRootSweep(on.f,on.f.position).blockers.length,0);
assert(removed.envelope.poseRejected, 'removing unified signed response kills acceptance');
const result = {passed:true, sourceBase:'ea338be', anonymousGeometry:true,
  response:on.move.toArray(), envelope:on.envelope,
  removal:{poseRejected:removed.envelope.poseRejected, response:removed.move.toArray()},
  root:{desired:desiredRoot.clone().sub(rootBefore).toArray(),
    response:rootCase.f.position.clone().sub(rootBefore).toArray(),firstBlock},
  highDtFactors:[1,12], noLift:true, completePendingPoseAccepted:true};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
