import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const path = resolve(process.argv[2]), report = JSON.parse(readFileSync(path));
const stats = values => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return { n: sorted.length, median: sorted[Math.floor(sorted.length / 2)],
    p95: sorted[Math.floor(sorted.length * .95)], max: sorted.at(-1) };
};
const summary = { status: report.status, sources: report.sources, executedCollisionSha256: report.executedCollisionSha256,
  registration: report.registration, disposal: report.disposal, checks: report.checks, errors: report.errors,
  captures: report.captures.length, cases: report.cases.map(c => {
    const envelopes = c.trace.filter(t => t.kind === 'envelope'), body = c.trace.filter(t => t.kind === 'body');
    return { name: c.name, minDistance: c.minDistance, minSubstepDistance: c.minSubstepDistance, passed: c.passed,
      settled: c.settled, worst: c.samples.reduce((a, b) => a.distance < b.distance ? a : b),
      bodyMs: stats(body.map(t => t.ms)), envelopeMs: stats(envelopes.map(t => t.result.ms)),
      pushes: stats(envelopes.map(t => t.result.pushes || 0)), bodyPushes: stats(envelopes.map(t => t.result.bodyPushes || 0)),
      residual: stats(envelopes.map(t => t.result.solidResidual || 0)),
      recoveringCalls: envelopes.filter(t => t.result.recovering).length,
      bodyInvalidated: envelopes.filter(t => t.before.distance >= 3.39 && t.after.distance < 3.39).length,
      firstInvalidation: envelopes.find(t => t.before.distance >= 3.39 && t.after.distance < 3.39) };
  }) };
writeFileSync(resolve(path, '../summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify(summary.cases.map(c => ({ name: c.name, min: c.minDistance,
  passed: c.passed, envelopeMs: c.envelopeMs, recoveringCalls: c.recoveringCalls, residual: c.residual.max }))));
