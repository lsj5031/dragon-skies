# Overhead31: finite-roof recovery, scoped local evidence

Prepared trusted local continuation: branch `cg/overhead31-20261101`, base
`8e39a46e95d41324da374075755e066a80c13c9b`. Cwd, branch, base and clean tracked
state were verified before editing. No remote, agent, message, install, scheduler,
publication or native GUI operation was used. Existing assets/evidence and the
untracked `node_modules` link are preserved.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/overhead31`.
The wrapper owns `exit.json`; the existing collector owns durable delivery.

## Reproduction and implementation

The existing 1×4×30 wall and 12×1×12 overhead box are unchanged. The original
body/posed witness records two opposed constraints: body normal +X, depth
0.652 m, and posed-triangle normal −X, depth 0.347685 m. The stationary overhead
run records 18 locally conflicting ticks; its tangent-input counterpart records
22. These are bounded local plane conflicts, not global impossibility proofs.

The new red test catches a **new roof overlap during tick 5**, not merely an
eventual outcome or an honest `recovering` flag. The first rejected intermediate
body position is `[3, 1.125, 0]`. The original 3.4 m sphere already violates the
unchanged 3.39 m safety gate there. Original red records are in `red-unit.log`.

The prior solver bounded the endpoint but accepted persistent upward escape
without checking other initially clear solid faces. The patch uses the existing
coarse/fine/scan triangle indexes, connected-shell IDs and closest-triangle
routine. No collision library or dependency was needed. Recovery now clips its
preferred displacement against local separating supports for the body and
complete current posed sphere covers. Initially separated shells include edge
supports, not just the nearest face. For an already-overlapping shell, only
separated face-interior supports participate, avoiding artificial barriers from
internal triangle edges or the cap around which the actor is already escaping.

Both the body-stage accepted position and the post-pose accepted position use
the original shared 0.25 m ball. The iteration cap is fixed; an unfinished
projection returns zero rather than crossing a known separated plane. Up is
only a preference, not permission or a clearance certificate. Witnesses include
plane count, rejected movement, up to eight exact body/posed/solid blockers, and
`stalled`. Existing residual queries still decide `recovering`.

No teleport, roof removal, geometry change, body/gate relaxation, accumulator
change, extra recovery-time allowance, camera change or visibility change is
included. The first complete-triangle-edge attempt unnecessarily stalled
feasible29 and was rejected (`stationary-unit.log`). A face-only attempt then
failed the added free-edge witness (`overhead31-extended.log`). Both failed
attempts and their captures remain evidence, not passes.

## Focused results

The six final unit scenarios pass (`unit-projected-final.log`):

- No roof, stationary: clears in 18 ticks, as before.
- No roof, tangent input/reversal: clears; controls are not swallowed.
- Closed roof, stationary: stops at root y=1.1 and remains recovering.
- Closed roof, tangent input/reversal: input remains active, roof is not crossed.
- Finite free edge: normal tangent input reaches the edge before rising and clears.
- Raised posed triangle: stops at y=0.704315, below the body-only stop, and
  remains recovering. This tests the posed roof constraint independently.

Existing `recoveryplay30-regression.mjs` still passes the old honest-overlap,
tangent-control and same-position arrival-reset assertions. Existing
`feasible29-regression.mjs` retains **18 steps / max step 0.25 m**, not a larger
eventual time allowance.

## Actual game and provenance

`overhead31-runtime.mjs` runs the real game at 1600×900, with the actual dragon,
trusted DOM keyboard events, normal fixed-step flight and dynamic cinematic
follow camera. Only the browser fixture substitutes the exact finite wall/roof
collision source and adds their visible meshes at altitude. It does not replace
flight, posing, controls or camera logic. No actor writes occur along the
trajectory. The setup arrival is explicitly recorded as fixture setup.

Four cases hold forward flight, approach the free edge, reverse held turn input,
and hold downward input through a 0.6 s frame spike. They retain 64 ticks, or
72 with the original ten-step spike cap. Each tick records integrated proposal,
body result/contact, posed result, actual posed vertex/roof witnesses and
residuals. Checkpoints contain camera position/quaternion, ordered original PNGs,
SHA-256 hashes and source hashes.

`runtime/before.json` serves the authorized base collision module by page-local
request interception, with source/transport hashes. Only its `three` import URL
is resolved. `runtime/after-projected.json` uses final source. Other intermediate
`after*` reports are retained and are not final-source evidence.

The baseline enters the roof in all four cases, with minimum body gaps
−3.4 / −1.102043 / −3.4 / −3.4 m and actual posed vertex hits
21 / 8 / 21 / 21. Final accepted body-stage/posed-stage segments stay outside the
roof at the original gate. Per-tick posed vertex hits become zero in all four.
The largest measured embedded step is about 0.250000000000019 m.

The independent evidence checker computes the minimum sphere/box distance along
both accepted stage segments, not just endpoints. Its output and exact
synchronous headless CPU costs are in `overhead-evidence.json`. Ordered manifests
use 0.5 s per checkpoint; they are not realtime playback or an FPS demonstration.

The cost/convergence tradeoff is explicit. Overhead case solver medians change
from 1.6/1.3/1.4/1.4 ms to 3.3/2.5/2.6/3.0 ms. Across the original six natural
cases (296 ticks), median changes **131.0 → 260.8 ms**, p95
**368.9 → 1273.3 ms**. These are exact synchronous headless observations with
uncontrolled contention, not a controlled speed comparison or GPU/FPS result.
The closed-forward runtime remains recovering for all 64 ticks rather than
escaping through the roof. The free-edge case ends clear; the stationary closed
unit intentionally stays stalled. No blanket convergence improvement is claimed.

Actual image inspection includes the baseline tick-8 view inside the dragon,
final under-roof tick-8 framing and final free-edge tick-32 framing. These images
do **not** resolve the pre-existing general camera occlusion problem. No camera
solver or aesthetic/CG acceptance is offered.

## Retained original gates and limitations

The original six instantaneous natural-scene verdicts retain their 48-tick
timelines (56 for the spike). No eventual criterion replaces them. Matched
authorized-base/final-source reports are `original-before/baseline.json` and
`original-after-projected/baseline.json`. An initial asset-startup failure is
retained in `original-after/baseline.json`, not labeled a collision test pass.
No asset timeout was extended.
The independent evidence checker passes, including all six retained FAILs,
ordered image dimensions/hashes, final collision source hash, matched initial
state and the unchanged original trace lengths.

The guard is conservative local recovery, not a new general continuous solid
solver. Previously overlapping shells, connected-shell edge transitions and
nonlinear animation remain outside a global safety proof. The actual posed
vertex witnesses are not a continuous full-triangle animation proof. Existing
instantaneous FAILs and camera occlusion remain OPEN. No headless GPU/FPS claim,
release award, visibility relaxation or CG self-award follows from these checks.

Final-source existing checks: body envelope, terrain envelope/sweep, collision
index, embedded28, contact controller, recoveryplay30, feasible29, trunk collision,
contact9 bounds and player-body observer all pass. The production build passes
with its existing large-chunk warning. New tests are the overhead unit/runtime
and evidence tools; existing tests were not relaxed.

## Reproduce

Use only an owned listener at `127.0.0.1:5261`:

```sh
node tools/overhead31-regression.mjs
node tools/feasible29-regression.mjs
node tools/recoveryplay30-regression.mjs
node tools/overhead31-runtime.mjs ABS_OUT/runtime before --baseline
node tools/overhead31-runtime.mjs ABS_OUT/runtime after-projected
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5261 NATURAL_COLLISION_REVISION=8e39a46e95d41324da374075755e066a80c13c9b node tools/natural-contact27.mjs ABS_OUT/original-before baseline recovery48
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5261 node tools/natural-contact27.mjs ABS_OUT/original-after-projected baseline recovery48
node tools/overhead31-evidence.mjs ABS_OUT
```

The owned test listener was node PID 68573, with cwd equal to this prepared
worktree and command explicitly targeting port5261. Cleanup must recheck that
identity. Ports5175/5178/5258/5259 and primary/tag1.0 are untouched. The parent is
the sole integrator/publisher.
