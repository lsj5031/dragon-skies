# Pose transaction 41: default-off source experiment, gameplay RED

Trusted local start: `cg/posetransaction41-20261101`,
`09277dec6efbb17fe8a1246543910eb37b0e649c`. Cwd, branch and exact SHA were
verified before edits. No remote exists or was used.

## Outcome

The independent animated-head crossing is repaired by rejection/rollback in
the opt-in experiment. **The experiment is not accepted for gameplay.**
The real natural-stand → E takeoff → held-D turn stalls with rollback enabled:
root displacement **0m** over **0.7s**, versus **8.2372054365m** with rollback
disabled. Both raw game reports retain the unchanged historical **3.39m root
clearance FAIL**. No production behavior is enabled or replaced.

This is the requested smallest source experiment plus a precise red
counterexample, not a speculative collision/controller rewrite. Root translation
alone does not repair an independently crossing animation. Conversely, merely
freezing the last clear pose does not preserve playable takeoff.

## Boundary and restoration

Only `src/world/collision.js` and one line in `Dragon.update()` change in app
source. Flight, main, geometry generation, assets, limb lengths, controls and
time integration are unchanged.

Activation requires both the existing complete-posed-cover opt-in and a seeded
cover history:

```js
const stop = collision.useAcceptedPoseTransaction(dragon.flight);
// Dragon.update snapshots after flight.update, before pose writes.
// The existing main protectObject call validates before committing history.
stop();
```

There is no product URL activation. The pinned test adapter explicitly enables
it on the existing developer entry. The nominal production radius remains 3.4m.

The snapshot preserves object transforms/visibility, every geometry attribute,
geometry bounds, rig pose values, support blend/revision and all four membrane
lag buffers, hinge frames and palette history. Rejected support-pose side
effects on root/speed/pitch/vertical speed/target altitude are restored to the
post-flight, pre-pose state. Controller intent, clock, arrival state and input
actions are not rewound. The restored rendered pose can retain valid resolved
root translation. Physical cover history is committed only after validation;
rejection counters deliberately remain as audit history. Persistent cover
splits retain parent history identities. Same-position arrivals invalidate the
transaction history, and disabling the posed envelope also disables rollback.

`accepted` means the returned pose passed this existing **linear cover-sweep**
contract, not gameplay, CG, literal contact, nonlinear continuous safety or a
global certificate. Recovery remains explicitly unaccepted.

## Exact evidence

Root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/posetransaction41`

- `first-crossing.json` was saved at **00:22:02.239Z**, about 42 seconds after
  the verified 00:21:20Z start, before source edits. It reproduces the original
  independent head crossing, with clear endpoints and a rejected sweep left
  visible by the old resolver.
- `head-complete/actual-head.json` uses the actual fully posed near Dragon:
  **79,088 triangles**, including **49,528 head triangles**. Across an actual
  80mm wall the original head maximum X is -14.6660346m; the unsafe candidate's
  minimum X is +24.6133571m. Disabled rollback presents that candidate.
  Enabled rollback restores the exact original head bounds and leaves the root
  unchanged. This is an explicit independent transform adversary, not a claim
  about an authored animation clip.
- The same actual Dragon also passes fast thinwall, downward floor, grazing,
  500ms translation spike, openroof and roof-underside cases. Independent
  rendered-vertex signed plane witnesses do not call collision.nearest.
  Free tangent/openroof root movement remains exact in these fixtures.
- `enabled-final/` and `disabled-final/` retain the real authored-atrium ordered
  run, trusted E/D input, exact fixed steps, camera/state, source hashes,
  instrumented source and **nine original 1600×900 PNGs each**.
  `evidence-summary.json` verifies all 18 dimensions and SHA-256 hashes.
- Both calibrated poses contain every one of the 79,088 triangles, with **zero
  uncovered triangles and 26,447 covers**. Enabled foot gaps are
  **54.380095 / 54.380110 / 37.850741 / 37.850988mm**; non-limb clearance to the
  independently witnessed authored floor plane is **243.664469mm**.
  Disabled reproduces the parent's **54.376912 / 37.850450mm**, with
  **244.571654mm** non-limb clearance.

The enabled pose has minimum padded-cover floor clearance **0.001000995713m**.
The unchanged conservative advancement subtracts 0.001m and stops when the
remaining clearance is below 0.000001m. That near-contact boundary and repeated
rejection leave the pose frozen while the clock and intent continue. The
disabled comparison proves this experiment does not preserve the ordered
takeoff, even though isolated free root translation passes. No threshold,
radius, geometry, padding or iteration budget was weakened to hide it.

## Measured cost, not FPS

Final game runs sampled 55 states each, including the **26,447-cover** calibrated
pose. Counts range 25,662–26,473 as stable patches subdivide. Enabled sampled
protectObject CPU time: median **22.3ms**, max **94.4ms**. Rejected candidate plus
restored-pose validation: median **58.7ms**, max **152.7ms** across 23 sampled
rejections. Geometry snapshots copy **2,037,952 bytes** per step, excluding rig/
membrane metadata; sampled snapshot median **0.3ms**, max **0.5ms**.
Disabled sampled protectObject median is **23.9ms**, max **93ms**.
These concurrent headless SwiftShader diagnostics are not a controlled speed
comparison, sustained benchmark, GPU measurement or FPS claim.

## Validation and reproduction

Use the existing packages, no installation:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5280 --strictPort
node tools/posetransaction41-regression.mjs
node tools/posetransaction41-parity.mjs
ORIGIN=http://127.0.0.1:5280 node tools/posetransaction41-head.mjs /absolute/head-output
EXPERIMENT=1 ORIGIN=http://127.0.0.1:5280 node tools/posetransaction41-game.mjs /absolute/enabled-output
ROLLBACK_DISABLED=1 EXPERIMENT=1 ORIGIN=http://127.0.0.1:5280 node tools/posetransaction41-game.mjs /absolute/disabled-output
npm run build
```

The new adapter hashes the trusted old **5278** adapter before adapting it to
**5280**: SHA-256
`83c4cb5e111985a48ad518a9f19905e0fd76350c3c090e14d7fbeb9d2f562017`.
The inherited game harness retains its **8-minute stale watchdog** and own
browser teardown. Both final browser reports say `closed`.

New checks pass: ten focused synthetic transaction/history/recovery cases;
eight actual-Dragon head/translation cases; **32,634** exact collision
comparisons against the authorized `09277de` base; **720** default-off real
controller/rig/support steps against its exact old Dragon.update body.
The parity sequence includes perch, takeoff, sprint/turn and arrival.

Existing bodycalibration40 collision negatives, body-envelope, terrain-envelope
(1,483,488 samples / 51,600 sweep samples), four controller contact cases and
twelve shell-support cases pass. Production build and diff whitespace pass;
the pre-existing chunk warning remains. Both real game acceptance reports
**FAIL**, as described above. The historical contact9 comparison failure against
`6efe47e` is not edited; the earlier parity tool reproduces it on trusted
`1163122`, while this task's exact-base parity passes.

## Actual image inspection and retained limitations

The final enabled/disabled turn originals were inspected directly. Enabled
remains in its folded near-floor presentation while the disabled actor rises
and opens its wings. These are a visible freeze counterexample, not animation
or CG acceptance. The feet still read suspended. Early inherited side-camera
captures are occluded by curtains; they remain untouched. Later turn captures
use an independently ray-checked, unobstructed inspection camera only.
No actor/world geometry was hidden.

The first adapter launch failed before browser startup because a data-URL
adapter could not resolve Puppeteer. Its log is retained; the pinned resolver
fix is in the final tool. `enabled-v2/` predates cost instrumentation and has
occluded turn cameras, so final claims use `enabled-final/`. Initial `head/`
omitted the first pose write and is not full-actor evidence; `head-final/`
corrected that, and `head-complete/` adds all six actual-mesh motion cases.

Literal zero foot contact remains **RED** because positive envelope padding
is retained. Current exact 12-phase fold 0/0 remains distinct from historical
392/373 expected FAIL; neither is rerun or relabeled here. Original
strictoutside7max1/membrane/dense244 occlusion negatives remain **OPEN**.
No global continuous, release, CG or GPU/FPS award.

No agents, remote Git, external messages/publication, configuration, scheduler,
install, spend, native GUI or asset edits. Primary/annotated1.0, existing user
work and ports 5175/5178 are untouched. Parent remains the sole integrator/
publisher. Collector result.md/progress.jsonl/exit and wrapper exit.json are
untouched. Only the owned 5280 listener is closed, with PID/command/cwd proof
and post-stop closure recorded separately.
