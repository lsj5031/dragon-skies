import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]);
const baseline = JSON.parse(readFileSync(resolve(out, 'baseline-matched.json')));
const candidate = JSON.parse(readFileSync(resolve(out, process.argv[3] ?? 'candidate-runtime-serial.json')));
for (const report of [baseline, candidate]) {
  assert(!report.error);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.viewport, [1600, 900]);
  assert.equal(report.fixture.radius, 3.4);
  assert.equal(report.cases.length, 4);
  for (const capture of report.captures) {
    const bytes = readFileSync(capture.path);
    assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), capture.sha256);
  }
}
const difference = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const summary = report => report.cases.map(c => {
  assert(c.events.length > 0 && c.events.every(e => e.trusted));
  assert.deepEqual(c.checkpoints.map(s => s.frame), [0, 1, 12, 16, 30, 60]);
  assert(c.checkpoints.every(s => s.camera.mode === 'cinematic'));
  assert(difference(c.checkpoints[0].camera.position, c.checkpoints.at(-1).camera.position) > 1);
  const trace = c.checkpoints.at(-1).trace;
  assert.equal(trace.length, c.spec.spike ? 149 : 140, 'real varied-dt fixed steps and ten-step spike cap');
  const embedded = trace.filter(t => t.result.recoveryWitness || t.result.recoveryLimited);
  assert(embedded.length > 0);
  assert(embedded.every(t => t.step <= .250000001), 'actual integration/body/posed share the original step ball');
  assert(trace.every(t => t.after.position.every(Number.isFinite)));
  assert(trace.every(t => !(t.after.inside || t.after.distance >= 0 && t.after.distance < 3.39)
    || t.result.recovering), 'retain actual overlap failures');
  const escape = embedded.filter(t => t.result.recoveryWitness?.linearResidual > .01);
  const tangent = escape.filter(t => Math.hypot(t.after.position[0] - t.before.position[0],
    t.after.position[2] - t.before.position[2]) > 1e-8);
  const aligned = tangent.filter(t => {
    const requested = t.proposed.position.map((v, i) => v - t.before.position[i]);
    const n = t.body.contact?.normal;
    if (n) {
      const normal = [n.x, n.y, n.z], inward = Math.min(0, requested.reduce((s, v, i) => s + v * normal[i], 0));
      requested.forEach((v, i) => { requested[i] = v - inward * normal[i]; });
    }
    const x = t.after.position[0] - t.before.position[0], z = t.after.position[2] - t.before.position[2];
    return x * requested[0] + z * requested[2] > 0 &&
      Math.abs(x * requested[2] - z * requested[0]) < 1e-7;
  });
  if (c.spec.turn) {
    assert.equal(c.checkpoints.find(s => s.frame === 12).actor.input.turn, 1);
    assert.equal(c.checkpoints.find(s => s.frame === 16).actor.input.turn, -1);
  }
  const final = trace.at(-1);
  return { name: c.spec.name, steps: trace.length, embedded: embedded.length,
    maxEmbeddedStep: Math.max(...embedded.map(t => t.step)), conflictingSteps: escape.length,
    conflictingStepsWithHorizontalControl: tangent.length,
    alignedTangentialControlSteps: aligned.length,
    originalInstantaneousFailures: trace.filter(t => t.after.inside ||
      t.after.distance >= 0 && t.after.distance < 3.39 || (t.result.solidResidual ?? 0) >= .01).length,
    final: { position: final.after.position, distance: final.after.distance, inside: final.after.inside,
      recovering: final.result.recovering, residual: final.result.solidResidual },
    cameraCheckpointsOutsideRootFrustum: c.checkpoints.filter(s => {
      const [x, y, z] = s.camera.ndc; return Math.abs(x) > 1 || Math.abs(y) > 1 || Math.abs(z) > 1;
    }).map(s => s.frame),
    solverCpuMs: trace.map(t => t.result.ms) };
});
const before = summary(baseline), after = summary(candidate);
for (let i = 0; i < before.length; i++) {
  assert.equal(before[i].name, after[i].name);
  assert.deepEqual(baseline.cases[i].checkpoints[0].actor.position, candidate.cases[i].checkpoints[0].actor.position);
  for (const key of ['position', 'quaternion']) assert(difference(baseline.cases[i].checkpoints[0].camera[key],
    candidate.cases[i].checkpoints[0].camera[key]) < 1e-12, 'same initial camera placement');
  assert.equal(baseline.cases[i].checkpoints[0].actor.flightTime, candidate.cases[i].checkpoints[0].actor.flightTime);
  assert.equal(before[i].conflictingStepsWithHorizontalControl, 0);
  assert(after[i].conflictingStepsWithHorizontalControl > 0, 'real game no longer discards all integrated tangent');
  assert.equal(after[i].alignedTangentialControlSteps, after[i].conflictingStepsWithHorizontalControl,
    'actual movement follows this tick input/body-slide direction, not arbitrary horizontal drift');
}
const report = { status: 'PASS scoped control/budget criterion only', before, after,
  playback: 'Ordered original checkpoints, 0.5 seconds each, not realtime or an FPS demonstration.',
  limits: 'No release, global recovery, overhead safety, visual quality, GPU or FPS acceptance. Original instantaneous failures remain.' };
writeFileSync(resolve(out, 'control-evidence.json'), JSON.stringify(report, null, 2));
for (const [name, source] of [['baseline', baseline], ['candidate', candidate]]) {
  const manifest = source.captures.map(c => `file '${c.path.replaceAll("'", "'\\''")}'\nduration 0.5`).join('\n');
  writeFileSync(resolve(out, `${name}-frames.ffconcat`), `ffconcat version 1.0\n${manifest}\nfile '${source.captures.at(-1).path}'\n`);
}
console.log(JSON.stringify({ ...report, before: before.map(({ solverCpuMs, ...r }) => r),
  after: after.map(({ solverCpuMs, ...r }) => r) }));
