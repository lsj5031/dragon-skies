# Continuous row76 regression

Run `node tools/subjectcamera88-regression.mjs` from the repository. No old task
directory, saved source file, browser or asset download is required.

The input restores the actual private controller state immediately before
time33.67499999999873, after the original contiguous route through dense row75.
It contains the incoming camera, complete posed Box3, all408 world endpoints,
roll, target, previous pose and retained goal/search state. This is not an
initial-state teleport.

The historical target-only planner published minY=-.934879697926469; the first
center-only correction published-.8925554460219599. Later bounded-pose fitting
may choose another pose. The current test requires unchanged.9 full-bounds
framing,408 independent raw rays clear, honest completeness, and the original
motion/query limits, not equality with one incidental corrected pose.

`--target-mutant` only changes the orientation anchor. It is not a reproduction
of the entire historical planner after bounded-pose fitting was introduced.
The historical `--expect-unframed` mode is not a current negative oracle.

The original15,778,555-byte scene was reduced to267,857 bytes by retaining every
triangle whose world AABB intersects the conservative union of both versions'
query segments. Material sides, layers and reflected winding are preserved.
The recipe checked2,029 distinct rays against both full and reduced scenes
using the original Three Raycaster: zero Boolean mismatches. The test rejects
any later query outside that covered region instead of treating unknown space
as clear. This fixture does not establish whole-route visibility.

Optional regeneration from a full captured snapshot and recorded ray tapes:

```
node tools/subjectcamera88-fixture.mjs FULL_SNAPSHOT BEFORE_RAYS AFTER_RAYS OUTPUT
```

`subjectcamera80-regression.mjs OUT capture target-mutant` can capture the
current target-anchor variant without modifying production. Initialize OUT's
completion.json with the normal route baseline first. To record query tapes:

```
node tools/subjectcamera88-regression.mjs --input FULL_SNAPSHOT --target-mutant --record-rays BEFORE_RAYS
node tools/subjectcamera88-regression.mjs --input FULL_SNAPSHOT --record-rays AFTER_RAYS
```

The checked-in provenance records the original snapshot SHA and retained/full
triangle counts. The reducer is a test-data recipe, not a production ray index
or a replacement for the independent full-route oracle.
