# Feasible29: bounded embedded recovery, not instantaneous safety acceptance

Authorized local base: `971cc9f90c2e479ea045b9809905abb56041c6db`.
Branch: `cg/feasible29-20261101`. No canonical remote exists or was fetched.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/feasible29`.

## Solver change

The cap-only solver repeatedly chooses a full alternating projection, lets
body projections undo posed corrections, then truncates that endpoint. A
bounded endpoint is not a converging path. Recovery now collects the original
exact body/complete-cover contacts once and projects their local translation
halfspaces, using at most 32 inexpensive constraint passes rather than repeated
full geometry projections. Normal clear-entry solving is unchanged.

When the local plane iteration does not converge, recovery keeps a bounded
upward escape direction across ticks instead of restarting the losing cycle.
This is a finite-solid recovery heuristic, not a guarantee for ceilings,
arbitrary geometry, or globally infeasible poses. It is not a teleport: the
body and posed stages retain one shared 0.25m step ball. Recovery remains active
after the body alone clears, until final complete-cover and terrain residuals
also clear. An external position discontinuity drops recovery history.

Each witness records actual cover/body center, radius, nearest exact surface
point, containment, outward direction and penetration depth. For two local
planes, `a.depth + b.depth > 0.25 * length(a.normal + b.normal) +
dot(a.normal + b.normal, budgetCenter)` certifies that their linearized
constraints cannot both fit inside this tick's translation ball. It does not
certify global natural-scene infeasibility. A failed 32-pass iteration alone
is algorithm nonconvergence, not an infeasibility certificate.

## Separate gates and evidence

`natural-contact27.mjs OUT baseline recovery` adds a separate 120-step eventual
body-and-posed-state criterion. It retains the original 48-step traces (56 for
the unchanged spike cap), original instantaneous 3.39m gate, original verdicts,
and nonzero failure exit. Additional simulation occurs between cases only in
this explicitly new suite; the original/default six-route suite and four clear
routes are unchanged. Archived recovery28 traces, including trunk48/48 and
the 0.035980470 residual, remain authoritative original negatives and untouched.
`recovery48` measures the unchanged original timeline without extending any case.
For a separate exact-timeline eventual check, set `NATURAL_RECOVERY_TARGET` to one
case name with `recovery`: earlier routes retain their original step counts,
only that target extends to120, and the run stops there. Prefix screenshots are
omitted, not prefix physics or original safety checks. This distinguishes the
all-case extended suite's later animation phases from the original timeline.

The new finite-slab regression has a body constraint pointing right and a posed
triangle constraint pointing left. The authorized cap-only base fails eventual
clearance at 120 steps; the candidate clears in18 steps, maximum0.25m. It also
checks the measured opposing normals and local certificate. Existing embedded
tests retain the impossible local 5m gap and truncated terrain failure.

Actual originals are uncropped1600x900 headless SwiftShader PNGs. The first
initial before/after actor/control/camera/time state and PNG bytes match exactly;
all six initial recorded actor/control/camera/time states match. Later recovery
states and PNG bytes can differ, as expected, including persisted HUD/world state.
Camera/time checkpoints stay matched. Asset-load failures and superseded/interrupted runs remain in evidence;
they are not passes. CPU is synchronous solver CPU only, not GPU timing or FPS.

Reproduce on an owned local server at127.0.0.1:5256:

```sh
BASELINE=1 node tools/feasible29-regression.mjs # expected failure
node tools/feasible29-regression.mjs
node tools/embedded-recovery28-regression.mjs
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5256 node tools/natural-contact27.mjs ABS_OUT baseline recovery
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5256 node tools/natural-contact27.mjs ABS_CLEAR baseline clear
node tools/feasible29-evidence-regression.mjs ABS_EVIDENCE_ROOT
```

See `result.md` and `feasible29-regression.json` in evidence for actual final
natural results, CPU observations, image inspection and checks, not inferred
acceptance from the synthetic regression.

The final natural run reaches a legal body and posed state at120 steps in6/6
cases, with zero final correction and no recovering flag. All six original
instantaneous safety verdicts remainFAIL. The evidence check verifies373 bounded
steps and310 local-ball witnesses. The first296 solver CPU samples have
median125.1→99.4ms and p95680.6→309.1ms in these runs, not a controlled speed
benchmark. The archived recovery28 median112.9ms is not rewritten. Fixed-camera
final images can lose the upward-moving actor's framing; they do not prove
visual quality or successful camera tracking.

The separate original-timeline48-step replay preserves all six original initial
recorded actor/control/camera/time states and all24 camera/time checkpoints.
Its six instantaneous verdicts remainFAIL. Exact-timeline CPU observations are
less favorable: archived median112.9→141.7ms and p95418.1→439.1ms,296 samples
each. This is a measured CPU cost, not an optimization claim; run contention
differs. Do not substitute the extended-suite numbers for this comparison.

All four clear routes retain body contacts46/46/47/55, original recorded states
and16/16 original PNG hashes. Final exact12-phase fold is0/0, all eight natural
lifecycle modes pass, and existing body/posed, embedded28, terrain, index/bounds,
controller, observer and membrane-parts regressions pass. Production build
passes with the existing large-chunk warning. New tests are the opposed finite
slab red/green regression and the separate eventual evidence contract.

## Frozen boundaries

No scene, geometry, cover construction, body3.4, gate3.39, input, camera solver,
tree clearing, texture boundary, asset or dependency changes. Six existing
CC0-1.0 provenance manifests and referenced SHA256 values verify locally.

Current exact12-phase fold0/0 remains distinct from historical392/373 expected
FAIL. Strict outside7/max1 and the original membrane failure remain. Continuity21
dense244 retains original102/glade54 membrane-blocked steps, worst124/124 and
284/284, despite glade four0/0/0/0. No CG self-award or art acceptance.

Primary/annotated1.0 and ports5175/5178 are untouched. Only a scoped local commit
is offered. The parent owns integration/publication; the existing collector owns
completion. The wrapper alone writes `exit.json`.
