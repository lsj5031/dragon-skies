# Recovery CPU cost, cost32

Authorized local baseline: `81e04be044082dc0d47eb50ef6bd7eff8ee4b816`.
Only `src/world/collision.js` changes production behavior implementation.
No geometry, controls, assets, camera, dependencies or collision gates change.

## Root cause and bounded change

The first full six-case V8 profile attributes 51.85 seconds inclusive to
`movementPlanes`, 43.77 seconds to `nearest`, and 3.97 seconds to
`feasibleMovement`. These inclusive totals overlap other functions and include
measurement/fixture work. Cover refitting is not the dominant cost: median
construction is about 2.4–2.5 ms in the first completed cases, against
181–826 ms solving.

The separating-support query repeated shell face scans for every posed cover.
Unlike `nearest`, it did not reject whole buckets using their already-cached
exact bounds, nor reject triangles by their XZ bounds before closest-point work.
The instrumented original six routes visited 9,921,431,315 unique-per-query
triangle records before vertical rejection. They invoked closest-point work
469,865,628 times across all queries, with 1,435,815 movement-plane calls.

Reuse the existing immutable bucket-bounds cache, and apply conservative AABB
lower bounds before exact closest-point work. All candidate support, shell
overlap, normal, radius, ordering and witness rules remain unchanged. No cache
stores an actor, pose, arrival or query result. A second small optimization stops
the unchanged twelve-pass movement projection only after an exactly unchanged
pass, retaining the final all-plane gate and original iteration limit.

Remaining nearest scans and large support arrays can still be expensive.
This change is not a realtime-performance guarantee.

## Reproduce

Use an owned Vite listener on **5263** only. No dependency installation needed.

```sh
node tools/cost32-regression.mjs
node tools/cost32-regression.mjs --stale-pose  # must fail, negative control
node tools/cost32-profile.mjs /absolute/evidence/profile pair
node tools/cost32-evidence.mjs /absolute/evidence/profile
node tools/cost32-profile.mjs /absolute/evidence/timing pair --timing --natural-only
node tools/cost32-evidence.mjs /absolute/evidence/timing --natural-only
npm run build
```

The harness executes the existing `natural-contact27.mjs` six original cases
and `overhead31-runtime.mjs` four original cases, adapting only local transport,
baseline source, output names and instrumentation. Both labels run sequentially
in one Chrome process/context with shared local asset cache. The original tools
and their gates are not edited. `--timing` removes counters and V8 profiling.
Source/transport hashes, raw profiles, original 1600×900 PNGs, actor/camera/control
state, complete body/posed traces and trusted keyboard events are retained.
The early `profile/` and `matched/` overhead JSON inherits the old tool's
`base=8e39a46...` label, but its injected source is the authorized `81e04be`
baseline, verified by the archived transport hash and outer profile manifest.
The final adapter corrects that metadata for subsequent runs. Early matched
counter snapshots can read zero when a second module instance resets the global
counter pointer; use their raw V8 profiles, not those snapshots. The final
adapter aggregates counters across module instances. Original evidence is
preserved rather than rewritten.
Early inner natural reports also inherit the baseline `collisionRevision`
label for the candidate; actual candidate bytes are identified by their
`sources` hash, archived transport and outer `sourceHash`. The final adapter
labels future candidate transports by working-tree source hash.

The differential requires exact complete case records, excluding only the
documented `ms`, `buildMs`, `solveMs` fields. It also checks original PNG hashes.
The unit differential includes all six existing overhead timelines and 144
changing-pose/arrival/rebake steps across sparse and dense sources. An intentional
stale dynamic-cover mutation fails at step 1; it never edits production source.

Existing focused checks: overhead31, recoveryplay30, embedded-recovery28,
collision-index, terrain-envelope, body-envelope, contact-controller, feasible29
and contact9-bounds. Build retains its existing chunk warning.

## Recorded result

The `matched/` profiled pair preserves all **560** runtime steps exactly:
296 original natural steps and 264 overhead steps. Every complete case record,
including body/posed positions, residuals, recovering flags, controls, movement
plane counts and recorded witness constraints, matches after excluding only
the three CPU timing fields. All capture states match. All six original natural
instantaneous cases still FAIL. Overhead clearance and trusted input checks pass.

| Profiled CPU | Baseline median / p95 | Candidate median / p95 |
| --- | --- | --- |
| Natural, 296 steps | 265.1 / 882.8 ms | 160.7 / 848.1 ms |
| Overhead, 264 steps | 2.4 / 3.1 ms | 2.1 / 3.6 ms |

These values include counters/V8 profiling. The supplemental `timing/` attempt
removed both instruments, but its baseline failed the unchanged asset-load gate
(`Authored vegetation unavailable`) before running any case. Its candidate
completed all six cases. The checker correctly rejects the pair. No valid
uninstrumented before/after comparison is claimed; both raw reports and the
failed assertion are retained. Next CPU measurement: retry the uninstrumented
pair only after verifying the full authored-vegetation fixture loads.

**Exact PNG byte parity is FAIL, not waived:** 24 natural pairs and the first
overhead pair differ; 19 overhead pairs match. Both baseline-only runs reproduce
24/24 natural images exactly. The candidate natural captures have the same
recorded camera/actor/control state and visibly the same framing/geometry,
but differ in color and text rasterization. The first overhead mismatch is
localized to the lower-right scenery. Original PNGs, pixel difference images,
per-channel diagnostics and the failed assertions remain in `matched/`.
Cause is not established; do not call these images byte-identical or the
overall evidence command green. The evidence command saves complete behavior
and image diagnostics before retaining its nonzero image-gate exit.
Next visual diagnostic: run cold/warm baseline-only pages in one browser and
record complete renderer/material/color/font readiness before the first draw.
Do not change art or camera to make the images match.

## Limits

CPU timings are synchronous headless SwiftShader solver timings under
uncontrolled host contention, not native GPU or display FPS. No native GUI is
used. All six original instantaneous natural cases remain expected FAIL/OPEN.
Strict outside7/max1, membrane, dense244 occlusion negatives and general camera
occlusion remain OPEN. Current exact twelve-phase fold 0/0 and historical
392/373 expected FAIL are distinct records, not reclassified or rerun here.
No CG award or general collision-safety claim.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/cost32`.
Collector-owned `result.md`, `progress.jsonl` and wrapper-owned `exit.json` are
not written by these tools.
