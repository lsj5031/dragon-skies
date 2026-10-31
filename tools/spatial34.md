# Ordered height-run collision queries, spatial34

## Outcome

Retain the candidate. The complete uninstrumented, same-Chrome-process pair
passes the existing exact behavior, original PNG and source-provenance gates.
All 44 exact-draw renderer/material/texture/light/font readiness snapshots also
match. This is a bounded CPU optimization, not a safety or CG award.

| Synchronous collision CPU | Baseline median / p95 | Candidate median / p95 |
| --- | --- | --- |
| Six natural cases, 296 steps | 146.3 / 722.0 ms | 25.3 / 293.8 ms |
| Four overhead cases, 264 steps | 2.1 / 2.9 ms | 2.0 / 2.6 ms |

Natural median is 82.7% lower in this one sequential pair. These are headless
SwiftShader CPU measurements with uncontrolled host contention and warmed
assets, not GPU timings, display FPS, a sustained benchmark or repeated-run
statistics. The entire pair finished in 350.7 seconds without a timeout.
Both labels ran in Chrome process 97836, with no collision instrumentation.

## Algorithm and invariants

Each immutable existing XZ bucket lazily caches min/max height bounds for
consecutive runs of 32 triangle records. Nearest queries skip runs whose height
distance alone cannot improve the current exact distance. Separating-support
queries skip runs outside the sphere's existing radius plus recovery budget.
Surviving records still use every original stamp, exact AABB, closest-point,
overlap-shell, support-normal, edge-support and witness rule.

Runs never sort records or alter triangles. Accepted triangle order, nearest
ties, overlapping-shell registration and support-plane order remain unchanged.
The change avoids visiting entire irrelevant groups, rather than merely
reordering per-triangle scalar checks. It does not assume that every record
in a surviving XZ bucket must be scanned.

The WeakMap is keyed by immutable bucket array identity. Existing async merges
create new arrays; versioned geometry/transform rebakes create new records and
buckets. Siblings keep their original arrays and bounds. No cache owns player
history. Arrival invalidation and dynamic posed-cover refits remain unchanged.
Storage is linear in bucket references divided into fixed-size runs, not an
unbounded cache of query intervals. No dependency, BVH or geometry rewrite.

Body radius 3.4, the existing 3.39 gate, 0.25 recovery budget, solver iteration
limits, posed geometry, terrain, controls and camera are unchanged.

## Validation

New `spatial34-regression.mjs`: 280 exact nearest/pushout comparisons across
height boundaries, small/large radii and a tall cross-height triangle.
Instrumented synthetic record visits fall from 15,627,500 to 1,210,044.
These are synthetic counts, not counts measured in the natural timing pair.
The invalid-height negative control fails on surface/normal/tie behavior.

Existing checks pass:

- query33 and cost32: six overhead timelines and 144 changing-pose,
  arrival and geometry/transform rebake steps, exact except CPU timing fields.
- collision-index: 120 independent full-scan comparisons, 56,908 triangles.
- contact9-bounds: 32,634 comparisons, including cold/warm bounds, async
  arrival, siblings, static geometry versions and transforms.
- overhead31, recoveryplay30, embedded-recovery28, terrain-envelope,
  body-envelope, contact-controller and feasible29.
- Production build and `git diff --check`. The existing large-chunk warning
  remains. The existing stale-pose negative control fails at step one.

The unchanged real natural fixture loads nine solid meshes and 987,359 exact
triangles. All six original instantaneous verdicts remain FAIL on both labels.
All 296 natural plus 264 overhead steps, complete states, residuals, supports,
witnesses and controls match exactly. All 44 original 1600×900 PNG pairs are
byte-identical; originals, not resized derivatives, are archived.

Actually inspected: both rock-highspeed frame-24 originals, the candidate
trunk-highspeed frame-24 original and both closed-roof frame-32 originals.
Rock/tree/dragon framing agrees. Natural foliage still overlaps/occludes parts
of the head and wings. The overhead pair retains the same wall, roof and
dragon placement. Visual parity does not close those existing negatives.

Strict outside7/max1, membrane, dense244 occlusion, general camera occlusion
and continuous safety remain OPEN. Current exact twelve-phase fold 0/0 remains
distinct from historical392/373 expected FAIL; neither fold suite was rerun
or reclassified by this collision-only change.

## Reproduce and provenance

Trusted worktree and branch verified before editing:
`/Users/liu/Code/wingsoffire-cg-spatial34-20261101`,
`cg/spatial34-20261101`, starting SHA
`3c3834782bee6d042da39a3555a9232f4515ad21`.
Its collision source is identical to the existing 95231f0 timing baseline.
First passing regression was archived at 20:19:41 UTC, less than two minutes
after the 20:17:55 UTC verification on 2026-10-31.

With an owned existing-dependency Vite listener on **5267** only:

```sh
node tools/spatial34-regression.mjs
node tools/spatial34-regression.mjs --broken-height # expected failure
node tools/query33-regression.mjs
QUERY_ORIGIN=http://127.0.0.1:5267 node tools/query33-profile.mjs /absolute/evidence/timing pair --timing --warm-fixture
node tools/spatial34-evidence.mjs /absolute/evidence/timing
npm run build
```

`QUERY_ORIGIN` only adapts the existing driver's transport port. The original
route sources, full fixture, asset timeouts, poses, input, simulation steps,
capture count and readiness gates are unchanged. The driver retains its
eight-minute stale watchdog. The new evidence checker extends the existing
checker with exact draw-readiness and positive natural median/p95 gain gates.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/spatial34`.
Acceptance: `timing/spatial34-acceptance.json`.
Measured source SHA-256:
`dbbdbd926f854214a11558565f701035aa5008d23de9be1b745838125ed4b169`.
Baseline source SHA-256:
`8e11c739edcd723155b3be1ea0421b8d98027440f45c4f5bb889c3cd23109e7c`.
Both complete uninstrumented modules are archived as `timing/*-transport.js`.

Only the owned actual listener child, PID 97670 of 97661, was sent SIGTERM,
after proving its command, worktree cwd and TCP5267 listener. Ports 5175/5178,
primary/annotated1.0, assets and pre-existing untracked node_modules were not
touched. No agents, remote Git, publication, installs, accounts, spending,
schedulers or native GUI were used. Collector-owned result/progress/exit and
wrapper-owned exit.json are untouched.
