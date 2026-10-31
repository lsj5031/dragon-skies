# Framing39: isolated architectural chase camera

Trusted local continuation: `cg/framing39-20261101`, base
`1163122c87a9c7bc595d0f0955e5fe56dfd89daa`. No remote operation.

## Scope and reproduction

Only the camera-rig block in `src/main.js` changes. The original release rig
remains the default, and production removes the experiment. No dragon,
controller, collision algorithm, geometry, material, asset, or load-timeout
changes. Existing U/I/V, C/H/orbit, atlas and player input remain owned by their
original systems.

On the assigned local development server, open:

`http://127.0.0.1:5276/src/assettrial/framing39.html?q=high`

Append `&framing=0` for the original chase rig in the same repaired-UV scene.
The fixed shoulder is heading-relative, not an inspection orbit. It uses
`(-9, 4.5, -14)` metres, a 46-degree target FOV, and a modest forward composition
bias. It does not retry abruptly higher elevations. Existing collision clipping
is supplemented by rendered architectural sightlines and a previous-lens
segment constraint, including banners/rails that are not body solids.
The final lens movement is bounded to 60m/s along the already checked segment.

## Evidence and checks

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/framing39`

```sh
ORIGIN=http://127.0.0.1:5276 node tools/framing39-trial.mjs /absolute/output
ORIGIN=http://127.0.0.1:5276 FLIGHT_ONLY=1 node tools/framing39-trial.mjs /absolute/flight-output
ORIGIN=http://127.0.0.1:5276 node tools/framing39-regression.mjs /absolute/release-output
npm run build
node tools/framing39-integrity.mjs /absolute/output /absolute/verification.json
```

`bounded/` contains the final ordered original 1600×900 entry, flight, turning,
approach, landing, perch, takeoff and departure pairs, full fixed-step camera
traces, state and PNG hashes. Matched actor/control/time hashes must be equal.
The new camera-path check independently raycasts consecutive lens segments
against actual rendered Sponza meshes, excluding only the explicit entry reset.
It is a centre-line check, not proof of an unobstructed entire near plane.
`bounded-flight/` retains twelve consecutive 0.1-second flight frames per rig.

The harness disables intermediate rendering, not simulation or collision.
Captures render the actual game. Real coast files are warmed and the fixture
waits for the unchanged coast load before software shader compilation. The
coast 5-second and Sponza 15-second gates are unchanged. This is not cold-load,
GPU, display-FPS, native-input or global-safety evidence.

New checks cover exact matched states, E landing/perch/takeoff, C/H mode
transitions, actual DOM keys, atlas pause, camera segments, source ownership,
asset preservation and production exclusion. Existing landing-support38,
contact-controller, authored-UV and courtyard asset-integrity checks are also
run. The existing build large-chunk warning remains.

`release-regression/` compares a cloned camera running the exact trusted rig
against the unchanged default rig on each fixed tick, with the retained
landing/takeoff sequence and original 284-crown/124-membrane ray strides.
Its initial run has one extra pre-teleport warmup tick; keep that qualification
separate from the older exact dense244 evidence. The checked-in harness
corrects the warmup count for subsequent reproduction. No archived failure
is replaced or relaxed.

## Actual image inspection and retained negatives

Personally inspected the original PNGs, not a substitute scene. The first
wide shoulder (`final/`, `flight/`) puts the entry camera behind a banner and
rail. It is rejected and retained, despite better later flight separation.
The refined entry and flight keep the corridor visible on the right and show
the tail/body/head at a more readable three-quarter angle. This is a bounded
presentation improvement, not acceptance of the anatomy, feet contact, art
direction or full CG quality. See the final evidence inspection for the
remaining landing/takeoff limitations.

The intermediate `refined/` run passes the actual camera segment check, but
has a 2.346m maximum relative lens step. It is retained as a continuity negative,
not the final result. The final bounded variant adds an independently checked
0.5m maximum world-space lens step per 120Hz tick. The previously inspected
refined perch/takeoff views still leave the feet small/overlapped, so contact
readability is not accepted or claimed fixed.

`first/` retains the observer-initialization failure. `second/` retains the
deliberately stopped slow intermediate-rendering attempt. Neither is a pass.
The earlier wingasset34 whole-source integrity script fails its historical
`src/main.js` hash because this task intentionally changes that file; it is
not weakened. The new ownership check verifies all non-camera source and
protected assets against the authorized base instead.

Original strictoutside7max1, membrane and dense244 occlusion negatives remain
OPEN. Current exact 12-phase fold 0/0 is distinct from historical 392/373
expected FAIL; this camera task makes no new fold claim. Historical B images
use the old UV and do not contradict A's independently accepted UV repair.

Parent remains the sole integrator/publisher. Collector-owned `result.md`,
`progress.jsonl` and wrapper-owned `exit.json` are untouched. Only the proven
owned port5276 listener is stopped at handoff; ports5175/5178 are untouched.
