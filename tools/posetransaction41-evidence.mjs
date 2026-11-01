import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = new URL('..', import.meta.url).pathname, out = resolve(process.argv[2]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const stats = values => {
  values = values.filter(Number.isFinite).sort((a, b) => a - b);
  return values.length ? { count: values.length, min: values[0], median: values[Math.floor(values.length / 2)],
    max: values.at(-1) } : null;
};
const report = { sources: {}, runs: {}, renderer: 'headless SwiftShader, synchronous CPU diagnostics only; no GPU/FPS claim' };
for (const path of ['src/world/collision.js', 'src/dragon/dragon.js', 'src/dragon/flight.js',
  'tools/posetransaction41-game.mjs', 'tools/posetransaction41-head.mjs',
  'tools/posetransaction41-regression.mjs', 'tools/posetransaction41-parity.mjs',
  'tools/posetransaction41-evidence.mjs', 'public/courtyard35/PROVENANCE.json'])
  report.sources[path] = hash(readFileSync(resolve(root, path)));
for (const name of ['enabled-final', 'disabled-final']) {
  const path = resolve(out, name, 'posetransaction41.json');
  if (!existsSync(path)) continue;
  const run = JSON.parse(readFileSync(path));
  for (const source of ['src/world/collision.js', 'src/dragon/dragon.js', 'src/dragon/flight.js'])
    if (run.sources[source] !== report.sources[source]) throw Error('Run source hash changed: ' + source);
  if (hash(readFileSync(resolve(out, name, 'observed-collision.js'))) !== run.observedCollisionSHA256)
    throw Error('Observed solver hash changed: ' + name);
  const c = run.calibration, plane = c?.independent.plane;
  const spherePlaneGaps = plane ? c.coverRows.map(s => s.center.reduce((n, x, i) =>
    n + x * plane.normal[i], plane.constant) - s.r) : [];
  report.runs[name] = { status: run.status, error: run.error, teardown: run.teardown,
    motion: run.transaction?.motion, rejections: run.transaction?.rejections,
    devContract: run.devContract, totals: c?.totals, feet: c?.feet,
    bodyPlaneGap: c?.independent.minimumNonLimbPlaneGap,
    uncoveredTriangles: c?.independent.uncoveredTriangles,
    minimumPaddedCoverPlaneGap: Math.min(...spherePlaneGaps),
    sampledCoverCounts: stats(run.samples.map(s => s.envelope?.spheres)),
    protectMs: stats(run.samples.map(s => s.envelope?.ms)),
    snapshotMs: stats(run.samples.map(s => s.envelope?.snapshotMs)),
    snapshotBytes: stats(run.samples.map(s => s.envelope?.snapshotBytes)),
    rejectedTransactionMs: stats(run.samples.map(s => s.envelope?.transactionMs)),
    captures: run.captures.map(capture => {
      const bytes = readFileSync(capture.path);
      const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
      if (width !== 1600 || height !== 900 || hash(bytes) !== capture.sha256)
        throw Error('Original capture integrity failed: ' + capture.path);
      return { name: capture.name, path: capture.path, sha256: capture.sha256, width, height };
    }) };
}
report.firstConcreteArtifact = { path: 'first-crossing.json',
  modified: statSync(resolve(out, 'first-crossing.json')).mtime.toISOString(),
  sha256: hash(readFileSync(resolve(out, 'first-crossing.json'))) };
report.actualHead = JSON.parse(readFileSync(resolve(out, 'head-complete/actual-head.json')));
writeFileSync(resolve(out, 'evidence-summary.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, actualHead: report.actualHead.cases.map(r => ({
  enabled: r.enabled, before: r.before, candidate: r.candidate, presented: r.presented,
  spheres: r.seedSpheres, rejected: r.envelope.poseRejected, accepted: r.envelope.accepted,
})) }, null, 2));
