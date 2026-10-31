import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { contactInterval } from '../src/assettrial/bodycalibration40.js';

// Red/green contract: foot fit alone is not body protection.
const feetOnly = contactInterval(-Infinity, [2, 2, 2, 2]);
assert(feetOnly.feasible);
const bodyProtected = contactInterval(-1, [2, 2, 2, 2]);
assert(!bodyProtected.feasible);
assert(Math.abs(bodyProtected.deficit - .94) < 1e-12);
assert(!contactInterval(-10, [2, 2, 2.2, 2.2]).feasible,
  'one root translation cannot hide unequal paw gaps');
assert(contactInterval(-10, [2, 2.01, 2.02, 2.03]).feasible);
assert(!contactInterval(0, [.061, .061, .061, .061]).feasible);
assert(contactInterval(0, [.06, .06, .06, .06]).feasible);

if (process.argv[2]) {
  const m = JSON.parse(readFileSync(process.argv[2]));
  assert.equal(m.feet.length, 4);
  assert(m.totals.meshes > 50 && m.totals.triangles > 50000);
  assert(m.totals.coverActors > 1000);
  assert(m.rows.some(r => r.category === 'body-including-keel'));
  assert(m.rows.some(r => r.category === 'head'));
  assert.equal(m.nominalRadius, 3.4);
  const rejected = m.feet.map(f => {
    const shift = .03 - f.minimum;
    return { alternative: 'translate current pose to leg ' + f.leg + ' contact', shift,
      contact: contactInterval(m.samePoseRigidTranslation.requiredBodyShift,
        m.feet.map(v => v.minimum)),
      bodyMinimumGap: Math.min(...m.rows.filter(r => r.category !== 'limb').map(r => r.lowest.gap + shift)),
      conservativeCoverMinimumGap: Math.min(...m.coverRows.map(s => s.minimumY - s.floor + shift)),
      historicalRootDistanceAfterShift: m.root[1] + shift - m.feet[0].floor,
      rejected: 'Negative cover clearance or historical root clearance below 3.39 cannot be accepted.',
      otherFootGaps: m.feet.map(v => v.minimum + shift) };
  });
  writeFileSync(process.argv[2].replace(/\.json$/, '-rejected.json'), JSON.stringify(rejected, null, 2) + '\n');
}
console.log(JSON.stringify({ passed: true, tests: 6, red: bodyProtected, green: feetOnly }));
