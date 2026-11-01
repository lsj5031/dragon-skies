# Contact advancement 42: bounded stall repair, default off

Verified before edits: assigned cwd and branch `cg/contactadvance42-20261101`,
HEAD `ac13dace6b34cbe1157c80a64779ff6886b6913a`. Authorized local base only.
No remote Git or external publication. Parent remains sole integrator.

## Outcome and retained rejection

The exact natural landing → nearfloor stand → trusted E takeoff → held D
sequence now advances root **8.5474500699m over 0.7s** with rollback and contact
advancement enabled. The unchanged rollback baseline reproduces **0m**; disabled
rollback reproduces **8.2372054365m** exactly.

**All three raw game reports still FAIL the unchanged 3.39m root-clearance
gate. This is not release or gameplay acceptance.** The bounded stall repair
has positive independent floor evidence, not an all-world continuous certificate.

Only application-source file `src/world/collision.js` changes. No controller,
main/update, authored pose, geometry, limb, camera, asset or dependency changes.
Activation requires seeded complete posed covers and accepted-pose transactions:

```js
const stopTransaction = collision.useAcceptedPoseTransaction(flight);
const stopAdvancement = collision.useContactAwareAdvancement(flight);
// ...
stopAdvancement();
stopTransaction();
```

There is no product URL activation. Default behavior is unchanged.

## Root cause and bounded algorithm

The old sweep subtracts the existing 1mm skin from distance, then stops below
the existing 1µm clearance tolerance regardless of motion direction. Near-floor
tangent/separating movement therefore repeatedly rejects valid translation and
animation. Increasing a cover radius also incorrectly applies the larger
endpoint radius at the start when using a constant maximum-radius sweep.

The opt-in sweep visits every triangle in the swept bounds, using the existing
local indices. At each closest point, a triangle's convex supporting plane
provides a conservative advancement bound using **directional closing speed**.
A departing floor cannot mask an entering second wall. Root translation and
every stable posed-cover trajectory use this sweep.

Actual endpoint cover radii, full triangle containment and 3cm padding remain
unchanged. Radius interpolates linearly along the existing linear-cover
contract, including its growth in closing speed. It is not an arbitrary reduced
radius: endpoint-contained corresponding vertices remain inside interpolated
spheres along their linear trajectories. Persistent split children inherit
their old parent enclosure. This does not certify nonlinear authored motion
between fixed-step endpoints.

The existing 1mm skin, 1µm stop tolerance, 64-iteration budget, 3.4m nominal
radius, terrain cap, and 3.39m acceptance gate remain. Advancement stops on the
clear side of the existing tolerance instead of rounding a planar hit into
overlap. Budget exhaustion still rejects. Existing transaction rollback still
blocks independent animated-head crossings; animation is not globally disabled.

## Evidence and actual inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/contactadvance42`

- First original game PNG appeared **66.49s** after the wrapper start.
- `baseline/`, `disabled/`, `candidate-final/`: **27 original 1600×900 PNGs**,
  exact fixed-step/trusted-input states, source hashes and expanded pinned
  adapter sources. `contactadvance42-evidence.json` verifies every dimension
  and byte hash. The 5280 adapter is pinned by SHA-256
  `647f6b99d59b7a518665a1ad530736dca6208fd584f27d1cfd7d47cb94c9a4a7`,
  then adapted only to owned port 5282 and observation/opt-in hooks.
- `regression-red.json` records the pre-fix 0m tangent/0 pose failure.
  `regression-green-final.json` and `regression-final.log` retain the enabled
  0.1m tangent/0.01m separating pose, disabled negative, independent second-wall
  blocking and opt-in lifecycle checks.
- `candidate-final/posetransaction41.json` includes **805 fixed-step states**,
  each witnessing all **79,088 rendered triangles' vertices** against the
  independently ray-identified authored floor plane. Minimum signed gap is
  **0.0378488717m**. All 84 takeoff steps are accepted presentations and have
  84 distinct local wing checksums. **One actual first-takeoff pose rolls back**,
  retaining resolved root movement; later progression continues. The 55 sampled
  states miss that single rollback, so their zero-rejection count is not used
  as an all-step zero claim.
- Actual stand calibration: **zero uncovered triangles**, 26,447 covers;
  feet approximately **54.378/54.378/37.851/37.851mm**, non-limb floor clearance
  **244.572mm**. Positive foot gaps remain, not literal contact.
- `head-final/actual-head.json`: actual complete Dragon independent head
  adversary remains blocked, plus thinwall, downward floor, grazing, 500ms
  translation, openroof and roof-underside fixtures. Signed rendered-vertex
  plane witnesses do not use collision.nearest. These are separate fixtures,
  not independent measurements against every authored atrium triangle.

Directly inspected baseline/disabled final-turn PNGs and candidate takeoff/final
turn originals. Baseline remains folded at its old position. Candidate rises
and opens its wings, like the disabled reference. Feet still read suspended;
early inherited side/underside views can be curtain-occluded. No geometry was
hidden, camera change is inspection-only, and no CG acceptance is awarded.

## Checks and reproducibility

Existing pose-transaction ten cases, body-envelope, terrain-envelope
(1,483,488 samples / 51,600 sweep samples), four controller contact cases and
bodycalibration collision negatives pass. New focused contact regression and
eight actual-Dragon cases pass. Exact authorized-base default-off parity:
**32,634 collision comparisons + 720 controller/pose/support steps pass**.
Production build passes with its existing large-chunk warning.

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5282 --strictPort
node tools/contactadvance42-regression.mjs /absolute/regression.json
node tools/contactadvance42-parity.mjs
ORIGIN=http://127.0.0.1:5282 node tools/contactadvance42-head.mjs /absolute/head
EXPERIMENT=1 ORIGIN=http://127.0.0.1:5282 node tools/contactadvance42-game.mjs /absolute/baseline
ROLLBACK_DISABLED=1 EXPERIMENT=1 ORIGIN=http://127.0.0.1:5282 node tools/contactadvance42-game.mjs /absolute/disabled
CONTACT_ADVANCE=1 EXPERIMENT=1 ORIGIN=http://127.0.0.1:5282 node tools/contactadvance42-game.mjs /absolute/candidate
npm run build
```

The inherited eight-minute stale watchdog is unchanged. Every game browser
reports closed. The first candidate used a slow coarse-index scan and was
explicitly closed through its owned browser endpoint; its TargetCloseError is
retained in `candidate/`. It is not a completed successful run. Initial adapter
quoting failures and an initial parity data-URL resolution failure were fixed;
final commands pass except the deliberately retained strict root game gate.

Headless SwiftShader only. Sampled candidate protection time max 69.4ms is an
uncontrolled diagnostic, not GPU/FPS or a performance comparison.
Current exact 12-phase fold 0/0 remains distinct from historical 392/373
expected FAIL; neither is rerun or relabeled. Original strictoutside7max1,
membrane and dense244 occlusion negatives remain OPEN.

No agents/messages, remote Git, configuration/scheduler/install/spend/native
GUI, or asset changes. Existing primary/annotated1.0, assets, user work and ports
5175/5178 are preserved. Collector-owned result.md/progress.jsonl/exit and
wrapper-owned exit.json are untouched. Listener proof and closure are recorded
separately; only the owned actual 5282 listener child is stopped.
