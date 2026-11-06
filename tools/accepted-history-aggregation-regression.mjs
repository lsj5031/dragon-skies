import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('src/world/collision.js', root), 'utf8');
async function load(text) {
  text = text.replace(
    '    // Derive the plane from an actual registered upward triangle, never from',
    '    __tight:tightContactTriangle,\n    // Derive the plane from an actual registered upward triangle, never from')
    .replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'",
      `from ${JSON.stringify(new URL('src/world/triangle-contact.js', root).href)}`);
  return import('data:text/javascript;base64,' +
    Buffer.from(text + '\nexport {AcceptedCoverFrame};').toString('base64'));
}
const module = await load(source);
const tight = module.createCollision({sources: []}).__tight;

// Retain the1838 scalar-bound witness; the controller now owns source sweeps.
// The fixture explicitly publishes a complete point triangle as one cover.
function setup() {
  const saved = new module.AcceptedCoverFrame(new WeakMap()), node = {};
  const pose = (points, split) => {
    const leaves = [];
    tight(...points.map(v => new T.Vector3(...v)), node, leaves, split, true, false);
    return leaves;
  };
  const publish = (leaves, offset = new T.Vector3()) => saved.publish({
    changed: true, sources: leaves.slice(), indices: new Map(leaves.map((n, i) => [n, i])),
    worlds: leaves.map(n => ({_acceptedApplied: false, center: n.center.clone(), r: n.r})),
    start: 0, offset,
  });
  pose([[-.1, 0, -.00001], [.1, 0, -.00001], [0, 0, .00001]], () => false);
  publish([node]);
  const stale = {center: saved.get(node).center.clone(), r: saved.get(node).r};
  publish(pose([[-1, 0, -.0001], [1, 0, -.0001], [0, 0, .0001]], () => true));
  const before = pose([[-.0001, 0, -1], [.0001, 0, -1], [0, 0, 1]], () => true);
  publish(before);
  const endpoints = before.map(n => ({node: n, center: saved.get(n).center.clone(), r: saved.get(n).r}));
  pose([[1, 0, 0], [1, 0, 0], [1, 0, 0]], () => false);
  return {saved, node, pose, publish, before, stale, endpoints};
}
function hit(a, ar, b, br, point) {
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000;
    if (a.clone().lerp(b, t).distanceTo(point) < ar * (1-t) + br * t) return true;
  }
  return false;
}
const s = setup(), aggregate = s.saved.previous(s.node);
const obstacle = new T.Vector3(.5, 0, .4), end = new T.Vector3(1, 0, 0);
assert(!hit(s.stale.center, s.stale.r, end, .03, obstacle), 'stale parent misses');
assert(hit(aggregate.center, aggregate.r, end, .03, obstacle), 'aggregate retains true crossing');
const sourceTriangle = new T.Triangle(
  new T.Vector3(-.0001, 0, -1), new T.Vector3(.0001, 0, -1), new T.Vector3(0, 0, 1));
const sourcePoint = new T.Vector3(0, 0, .8);
assert(sourceTriangle.containsPoint(sourcePoint), 'crossing point belongs to actual source triangle');
assert.deepEqual(sourcePoint.lerp(end, .5).toArray(), obstacle.toArray());
for (const old of s.endpoints)
  assert(aggregate.center.distanceTo(old.center) + old.r <= aggregate.r,
    'aggregate contains every immediately accepted padded descendant');

const frame = s.saved.frame;
s.pose([[0, 4, 0], [0, 4, 0], [0, 4, 0]], () => false);
assert.equal(s.saved.frame, frame);
assert.equal(s.saved.previous(s.node), aggregate, 'unpublished geometry cannot replace accepted aggregate');
s.pose([[1, 0, 0], [1, 0, 0], [1, 0, 0]], () => false);
const retired = s.publish([s.node]);
assert.equal(retired, 0, 'accepted coarse ancestor replaces descendant history ownership');
assert(s.endpoints.every(e => s.saved.legacy.get(e.node) === undefined),
  'retired descendants have no redundant frozen records');
const acceptedCoarse = s.saved.get(s.node);
const refined = s.pose([[-.0001, 0, -1], [.0001, 0, -1], [0, 0, 1]], () => true);
assert.equal(s.node.edge, 0, 'original midpoint identity remains');
assert(refined.every(n => s.saved.previous(n) === acceptedCoarse),
  'reappearing descendants use immediate coarse accepted pose, not stale legacy');

const second = setup();
second.publish([second.node], new T.Vector3(7, 3, -2));
const shifted = second.saved.get(second.node);
assert.deepEqual(shifted.center.toArray(), [8, 3, -2]);
assert.equal(second.saved.get(second.node), shifted, 'accepted offset is applied once');

const support = new T.Plane(new T.Vector3(0, 1, 0), 0), context = setup();
for (const world of context.saved.frame.worlds) world.support = support;
context.saved.previous(context.node);
assert(context.saved.frame.worlds.every(w => w.support === support),
  'aggregation does not reassign support ownership');
const noHistory = new module.AcceptedCoverFrame(new WeakMap());
assert.equal(noHistory.previous({children: [{}]}), undefined);
const legacyOnly = new module.AcceptedCoverFrame(new WeakMap()), unknown = {};
legacyOnly.set(unknown, {center: new T.Vector3(4, 5, 6), r: .2});
assert.equal(legacyOnly.previous(unknown).r, .2, 'disconnected legacy fallback retained');

// A scalar conservative old ball fills empty space. Existing terrain sweeps
// have no actual-triangle discharge, unlike ordinary solid endpoint response.
const falseBlock = new T.Vector3(.3, .3, 0);
assert(hit(aggregate.center, aggregate.r, end, .03, falseBlock));
assert(falseBlock.y > .03, 'actual moving source stays in y=0, outside the strict skin');
const terrain = new T.Mesh(new T.BufferGeometry().setFromPoints([
  new T.Vector3(.28, -.25, -.02), new T.Vector3(.32, -.25, -.02), new T.Vector3(.3, -.25, .02),
]));
const ground = module.createTerrainEnvelope(terrain);
assert.equal(ground.sweep(aggregate.center, aggregate.r, end, .03), false,
  'production terrain sweep sees artificial aggregate overlap');
assert(s.endpoints.every(e => ground.sweep(e.center, e.r, end, .03)),
  'every original padded-leaf sweep is clear');
const report = {
  pass: true, oldLeaves: s.before.length, currentTestFrontier: 1,
  aggregateRadius: aggregate.r, allOldBallsContained: s.endpoints.length,
  trueCrossingFraction: .5, naiveRejected: true, rollbackPreserved: true,
  dormantReexpansionImmediate: true, retiredFrozenPublications: retired,
  supportUnchanged: true, missingPreserved: true, conservativeNotExact: true,
  productionTerrainAggregateBlocked: true, originalTerrainSweepsClear: s.endpoints.length,
  scalarSweepLimitation: 'Scalar ground.sweep remains broad; protectObject dispatches aggregate overlap to bounded source-specific swept work.',
};
function smallCase(Class) {
  const saved = new Class(new WeakMap());
  const root = {center: new T.Vector3(), r: .05};
  const left = {parent: root, center: new T.Vector3(-1, 0, 0), r: .04};
  const right = {parent: root, center: new T.Vector3(1, 0, 0), r: .04};
  root.children = [left, right];
  const publish = nodes => saved.publish({changed: true, sources: nodes,
    indices: new Map(nodes.map((n, i) => [n, i])), start: 0, offset: new T.Vector3(),
    worlds: nodes.map(n => ({center: n.center.clone(), r: n.r, _acceptedApplied: true}))});
  publish([root]);
  assert.equal(publish([left, right]), 0, 'refinement does not duplicate parent history');
  const bound = saved.previous(root);
  assert(bound, 'collapsed source has an accepted descendant bound');
  for (const n of [left, right])
    assert(bound.center.distanceTo(n.center) + n.r <= bound.r, 'all accepted balls contained');
  const owner = {tight: root}; root.parent = owner;
  assert(saved.previous(owner), 'tight-root lineage is included');
  root.center.set(2, 0, 0); root.r = .03;
  assert.equal(publish([root]), 0, 'coarsening does not duplicate descendant history');
  assert.equal(saved.legacy.get(left), undefined);
  const accepted = saved.get(root), stale = {center: new T.Vector3(-9, 4, 0), r: .03};
  saved.legacy.set(left, stale);
  assert.equal(saved.previous(left), accepted, 'immediate accepted ancestry beats stale legacy');
  left.center.set(3, 0, 0); right.center.set(4, 0, 0);
  publish([left, right]);
  assert.equal(saved.legacy.get(left), undefined, 'publication removes duplicate current ownership');
  const next = saved.previous(root);
  assert.notEqual(next, bound, 'aggregate cache is owned by accepted generation');
  assert(next.center.x > 2, 'deformation uses new accepted world endpoints');
  const frame = saved.frame;
  left.center.set(-20, 0, 0);
  assert.equal(saved.frame, frame);
  assert.equal(saved.previous(root), next, 'unpublished proposal cannot change old history');
}
smallCase(module.AcceptedCoverFrame);
const mutations = [
  ['stale-parent', source.replace('const aggregate = this.aggregate(source);', 'const aggregate = undefined;')],
  ['undersized-bound', source.replace('bounds.min.distanceTo(bounds.max) * .5 + margin', '.01')],
  ['stale-dormant-child', source.replace('if (this.frame?.indices.has(node))',
    'if (node === source && this.frame?.indices.has(node))')],
  ['duplicate-history-owner', source.replace('if (ancestor || refined.has(source)) continue;',
    'if (false) continue;')],
];
const killed = [];
for (const [name, mutated] of mutations) {
  assert.notEqual(mutated, source, name + ' applies');
  let failed = false;
  try { smallCase((await load(mutated)).AcceptedCoverFrame); }
  catch (error) {
    if (!(error instanceof assert.AssertionError)) throw error;
    failed = true;
  }
  assert(failed, name + ' must be detected');
  killed.push(name);
}
console.log(JSON.stringify({...report, mutantsKilled: killed}));
