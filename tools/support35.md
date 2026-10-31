# Clean-entry segment witnesses and rejected allocation trial, support35

## Outcome

**Reject the allocation optimization. Collision source is byte-identical to
5c56d8f**, retaining spatial34 height-run pruning. Deliver the new bounded
clean-entry production-stage segment regression instead. No safety or CG award.

The complete uninstrumented pair used actual Chrome process **7026** and the
authorized **5c56d8f**, not 95231, as baseline. All 560 behavior steps, complete
states, supports and witnesses match exactly. Both labels retain all six
original natural instantaneous FAIL verdicts.

| Synchronous CPU | Baseline median / p95 | Rejected candidate median / p95 |
| --- | --- | --- |
| Natural, 296 steps | 23.8 / 292.9 ms | 24.5 / 283.0 ms |
| Overhead, 264 steps | 2.1 / 3.6 ms | 2.0 / 2.7 ms |

Natural median worsened 2.9%, sufficient on its own to reject. Natural original
PNGs match **24/24** and draw-readiness snapshots match **24/24**. Overhead
original PNGs differ **20/20**; all 20 readiness snapshots also differ (2,035
scalar/missing-field differences, including visible material lists). The exact
image gate genuinely fails. Do not attribute the rendering differences to a
collision change without further evidence, or report readiness/44-image parity.
No second candidate or favorable-number rerun was attempted.

## Why this change

The existing candidate-only profiler measured the retained 5c56d8f collision
source, SHA-256
`dbbdbd926f854214a11558565f701035aa5008d23de9be1b745838125ed4b169`.
Its largest collision self-sample was `movementPlanes` (7.68 s), followed by
`insideAbove` (5.83 s) and `nearest` (4.50 s); whole-page garbage collection
accounted for 4.06 s. These instrumented diagnostic samples include fixture
loading and capture work, not only collision, and are not timing-pair results.
The inherited profile's `base` label still says 95231; its sole candidate
source hash above is the actual 5c56d8f source. No old revision is used as the
new timing baseline.

The rejected allocation optimization replaced temporary candidate objects and
their copied point arrays with index-owned flat scratch storage. It delayed
normal/surface allocation until a candidate actually emitted a support plane.
The scratch reset for every query and was never returned. Emitted surfaces
and normals retained independent ownership, including archived witnesses.
Rejected source SHA-256:
`376edb296498d9c3e0b6a38cd6dc24fef86a2165d54e2665f389219d454be7fb`.
Its complete source remains in `timing/candidate-transport.js`, not production.

Every exact closest-point query, overlap-shell discovery, support filter,
triangle order, plane order, tie, threshold, solver budget and final gate is
unchanged. Height-run pruning remains intact. No mesh, radius, world, camera,
controls, contact history, asset or dependency changes.

## Focused validation

- Exact comparison against **5c56d8f**: all six overhead timelines plus 144
  changing-pose, same-position arrival and geometry/transform rebake steps.
- Existing height-run regression: 280 exact comparisons; original visit counts
  remain 15,627,500 versus 1,210,044.
- During trial validation, existing collision-index (120 full scans, 56,908 triangles), contact9-bounds
  (32,634 comparisons), cost32, overhead31, recoveryplay30, embedded-recovery28,
  terrain-envelope, body-envelope, contact-controller and feasible29 pass.
- New `support35-clean-entry-regression.mjs`: 96 genuine clear-start steps
  through production `beginStep`, body resolve and posed protection, at the
  unchanged 34 m/s and 120 Hz. Exact axis-normal swept-body segment gaps and
  complete planar-triangle swept-prism gaps stay nonnegative. Both fixtures
  actually reach the finite wall. Accepted translations also remain within
  one maximum-speed fixed step. Every accepted start/body/posed endpoint and
  source/test hashes are saved. This is a controlled production-collision
  fixture, not a real-input natural-game or arbitrary-deformation safety proof.
- Omitted body resolve and omitted posed protection fail the new segment
  guards. Stale posed covers fail the existing exact changing-pose guard.
  The rejected candidate also failed its stale-scratch negative control.
  Mutations remained in memory only.
- After restoring the exact collision baseline, reran the 96-step regression,
  both omitted-stage negative controls, the six/144 exact comparison and the
  production build. All intended passes/failures hold. Build retains the
  existing large-chunk warning.

First new clean-entry regression: **2026-10-31 20:50:41 UTC**, 176 seconds after
the wrapper's 20:47:45 start. First optimized exact-start regression passes at
20:51:04 UTC. Both are within the eight-minute first-artifact bound.

## Reproduce

Use an owned existing-dependency Vite listener on **5269** only.

```sh
QUERY_BASE=5c56d8fbd05b63aa8c648b5c83bfc519cae3de7b node tools/query33-regression.mjs
QUERY_BASE=5c56d8fbd05b63aa8c648b5c83bfc519cae3de7b node tools/query33-regression.mjs --stale-pose # expected failure
node tools/support35-clean-entry-regression.mjs
node tools/support35-clean-entry-regression.mjs --skip-body # expected failure
node tools/support35-clean-entry-regression.mjs --skip-posed # expected failure
QUERY_BASE=5c56d8fbd05b63aa8c648b5c83bfc519cae3de7b QUERY_ORIGIN=http://127.0.0.1:5269 node tools/query33-profile.mjs /absolute/evidence/timing pair --timing --warm-fixture
QUERY_BASE=5c56d8fbd05b63aa8c648b5c83bfc519cae3de7b node tools/query33-evidence.mjs /absolute/evidence/timing
npm run build
```

The base override preserves all old defaults in the existing driver, checker
and focused regression. The archived trial's checker failed before any gain
acceptance. After restoring production, its source-provenance check will also
correctly reject that discarded candidate. The above pair command now compares
the restored baseline to itself; do not overwrite the archived trial directory.
Full fixture, timeouts, eight-minute stale watchdog, route, poses and capture
count were not changed. All 44 original 1600×900 PNG pairs and exact draw
snapshots are retained, including the failures. No collision instrumentation
ran during timing.

## Scope and provenance

Verified before editing: worktree
`/Users/liu/Code/wingsoffire-cg-support35-20261101`,
branch `cg/support35-20261101`, HEAD
`5c56d8fbd05b63aa8c648b5c83bfc519cae3de7b`.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/support35`.
Original PNGs, complete states, source transports, readiness snapshots,
diagnostic profile and genuine negative-control logs are retained.
`timing/differential.json` records the exact behavioral PASS and image FAIL.
`acceptance.log` retains the real rejecting assertion. The rejected
trial-specific acceptance helper was removed rather than shipped as dead code.

Actually inspected both rock-highspeed frame-24 originals, candidate
trunk-highspeed frame 24 and both closed-roof frame-32 originals. Rock/tree/
dragon framing agrees in the natural pair; head/wing occlusion remains. The
roof pair visibly differs in lower-right world objects, despite matching
dragon/wall/roof placement. This supports rejection, not visual parity.

All six original instantaneous natural failures remain OPEN. Strict
outside7/max1, membrane, dense244 occlusion, general camera occlusion and
continuous safety remain OPEN. Current exact twelve-phase fold 0/0 stays
distinct from historical392/373 expected FAIL; neither was rerun here.
Headless synchronous CPU under uncontrolled host contention is not GPU/FPS
evidence, sustained performance or repeated-run statistics.

No agents/messages, remote Git, publication, installs, spending, accounts,
native GUI, scheduler or configuration changes. Primary/annotated1.0,
5175/5178, assets and pre-existing untracked node_modules remain untouched.
Collector-owned result/progress/exit and wrapper-owned exit.json are untouched.
Stopped only actual listener child **6177** of **6175**, after fresh command,
worktree cwd and TCP5269 ownership proof. Connection to 127.0.0.1:5269 then
returned **ECONNREFUSED**. No background task remains.
