# Remaining collision query cost, query33

## Outcome: no safe gain, production unchanged

The candidate is **rejected**, not shipped. The valid prewarmed, uninstrumented
same-Chrome-process pair preserves all 560 complete behavior steps and all
44 original 1600×900 PNG pairs exactly. It does not improve the natural hotspot:

| Synchronous CPU | Baseline median / p95 | Rejected candidate median / p95 |
| --- | --- | --- |
| Six natural cases, 296 steps | 148.1 / 705.7 ms | 155.3 / 722.1 ms |
| Four overhead cases, 264 steps | 1.9 / 2.6 ms | 1.8 / 2.4 ms |

Natural median is 4.9% worse in this pair. Host contention is uncontrolled;
there is no reliable speedup or realtime-performance claim. No profile-derived
timing is used as a before/after speed claim. The original collision source
was restored byte-for-byte to the authorized starting revision after recording
the result. This commit contains tools and documentation only.

Accepted evidence is `prewarmed-retry/differential.json`, produced while the
measured candidate was still the working source. The archived rejected module
is `prewarmed-retry/candidate-transport.js`, SHA-256
`4ff7755b6c7b57d506272a115115aacdb06aafdefd00679d3dfea94fdf413e97`.
Final production SHA-256 is the starting baseline:
`8e11c739edcd723155b3be1ea0421b8d98027440f45c4f5bb889c3cd23109e7c`.
The checker deliberately requires the measured candidate to match working
source, so rerunning it on this archived experiment after restoration must
fail that provenance gate. No gate was relaxed to accommodate rejection.

Trusted local continuation: `cg/query33-20261101`, starting at
`95231f0aee5e61f6b2e01738ea885822e4884736`. Cwd, branch, SHA and clean tracked
status were verified before edits. Existing untracked `node_modules` is preserved.
No remote Git, dependencies, assets, art, camera or controls are changed.

## First profile and rejected conservative experiment

The first complete six-natural-case profile finished within four minutes of
the run starting. Its full authored fixture loaded: nine solid meshes,
987,359 exact triangles. Original six instantaneous verdicts remain FAIL.
Raw V8 profile, source transport, complete 296-step traces and 24 original
1600×900 PNGs are in `initial-profile/` below the evidence root.

Sampled self time: nearest queries 42.67 s, separating-support queries 31.18 s,
containment 5.42 s and garbage collection 3.98 s. Counts: 3,491,469 nearest
queries, 1,435,815 support queries, 7,556,212,260 support triangle visits before
height rejection, and 82,002,534 closest-point calculations across both paths.
These instrumented totals diagnose work, not speedup or GPU/display FPS.
The largest remaining cost is visiting triangle records, not cover construction.

The rejected trial used two local changes, reusing existing data without adding
caches or an index:

1. Nearest queries test the baked height distance before deriving XZ bounds.
   Its square cannot exceed the full nonnegative squared AABB distance.
   A triangle rejected here already failed the original full-distance test.
2. Support queries still register every overlapping shell, but do not allocate
   a candidate record or copied closest point for a triangle the subsequent
   support loop unconditionally discards. Survivor order and all exact support,
   overlap, normal, radius, witness and final feasibility rules stay unchanged.

The trial changed no radius, iteration limit, recovery budget, geometry or
query path. No BVH or dependency was introduced. Neither trial change remains
in production.

## Reproduce

Use an owned local Vite listener on **5265** only, with existing dependencies.

```sh
node tools/query33-regression.mjs
node tools/query33-regression.mjs --stale-pose # intentional failure
node tools/query33-profile.mjs /absolute/evidence/profile baseline --natural-only
node tools/query33-profile.mjs /absolute/evidence/timing pair --timing --warm-fixture
node tools/query33-evidence.mjs /absolute/evidence/timing
npm run build
```

These commands compare the starting revision against the current source, not
automatically against the archived rejected experiment.

The existing natural27 and overhead31 routes and gates are executed without
editing those tools. Both labels use one Chrome process and context. Timing
mode injects archived uninstrumented collision source, verified by hashes.
Warm-fixture mode requires the unchanged full natural fixture to load before
either label runs, with at most three fresh-page attempts under the original
asset timeout. Every failed warm attempt is archived, not accepted as loaded.
Exact-draw diagnostic snapshots record renderer/context,
material colors and texture readiness, environment, lights, fog and fonts
without changing art, camera or awaiting a different image gate.

The first `timing/` attempt overlapped the initial profile and its baseline
failed the unchanged vegetation-load gate before any natural case. Keep that
failed attempt, not a valid before/after timing claim. A fresh prewarmed pair
must be used for acceptance.

The first `prewarmed/` attempt also correctly rejected a fallback fixture.
`prewarmed-retry/` records the subsequent attempt with the same viewport and
local request policy as the original routes. The load timeout is unchanged.

## Checks and unresolved gates

New baseline-relative differential: six existing synthetic overhead timelines
and 144 changing-pose/arrival/static-rebake steps pass exactly, excluding only
the three CPU timing fields. Its deliberate stale-pose mutation fails at
step one. Existing cost32 differential, overhead31, recoveryplay30,
embedded-recovery28, collision-index, terrain-envelope, body-envelope,
contact-controller, feasible29 and contact9-bounds pass. Production build
passes with its existing large-chunk warning.

Initial baseline and first candidate rock-highspeed originals were actually
inspected. Framing, rocks, tree and dragon placement agree visually; subtle
color/text rasterization differences remain visible in that cross-run pair.
That is not a parity pass or an aesthetic award. The final prewarmed pair
instead has 44/44 byte-identical PNG pairs, and all 24 natural exact-draw
snapshots (renderer, material, color, font/layout and readiness) match exactly.
The final candidate rock-highspeed original was also actually inspected.
The earlier cross-run natural mismatch cause is not established or waived.

The first timing attempt independently identifies the overhead first-frame
mismatch: the baseline draw has 336 visible mesh/material records including
three asynchronously loaded `boulder_02` meshes, while the candidate draw has
333 and no boulders. The next 19 renderer/material/font snapshots match exactly,
as do their PNG hashes. Actual first-frame originals were inspected and show
the missing lower-right rocks. Both complete 264-step overhead traces match.
See `timing/draw-readiness-diagnostic.json`. This diagnoses that overhead
mismatch only, not the 24 natural-image differences. No extra readiness wait,
art/camera change or image-gate waiver is applied to the original routes.

After rejecting the trial, the baseline-relative regression and production
build pass again on the restored source. The owned listener was actual child
PID 87383 of 87381, with cwd and TCP 5265 listener ownership proved before
SIGTERM. Port 5265 was then verified closed. Ports 5175/5178 were not touched.

The remaining blocker is billions of repeated triangle-record visits across
thousands of posed covers, even with the existing grids and bucket bounds.
These two safe prunings did not reduce that work enough to demonstrate a gain.
A larger query redesign is outside this bounded conservative task; no rewrite
was attempted.

Original six instantaneous failures, strict outside7/max1, membrane,
dense244 occlusion negatives, general occlusion and continuous safety remain
OPEN. Current exact twelve-phase fold 0/0 is distinct from historical392/373
expected FAIL; neither is reclassified here. No CG self-award.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/query33`.
Collector-owned `result.md`, `progress.jsonl` and `exit`, and wrapper-owned
`exit.json`, are not written by these tools.
