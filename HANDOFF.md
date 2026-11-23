# Handoff — Dragon Skies

_Last updated: 2026-11-24_

## Next: performance and quality plan

The performance and quality plan in
[`docs/improvements-plan.md`](docs/improvements-plan.md) has no open
implementation items. Phase 1 (the `?perf=1` stage readout and an fps counter
that can report slower than 20 fps), Phase 0 (the commit bounds copy, one
ground-shadow update and this note), all four Phase 2 items (2.1 amortised
normals, 2.2 kept bounding spheres, 2.3 static-hull boxes, 2.4 version-gated
copies), Phase 4.1 (90 Hz pacing), Phase 4.2 (solid lookup grid), Phase 4.3
(egg-hint text), Phase 3.1 (the four-step frame budget) and Phase 3.2 (`FIXED`
at 1/60) are in the tree; see the entries below. The remaining Phase 4 row
(`window.__look`) is documented as intentional and left alone.

## Phase 3.2, 2026-11-24

- `FIXED` is now `1 / 60`; the startup step and teleport pose use it instead of
a second hard-coded 1/120. The four-step `advance()` cap remains, and the live
loop's 50 ms `dt` clamp asks for at most three steps. 20, 30, 60 and 120 fps
all now run the simulation at 60 Hz.
- Collision's per-step terrain lift limit moved from 0.25 to 0.5 and its terrain
pitch correction from `0.9 / 120` to `0.9 / 60`, preserving the old per-second
bounds at the larger step. The continuity comment now records the 0.57 m
maximum travel at the 34 m/s clamp and the reduced thin-cap margin; that is the
approved contact-fidelity trade.
- The isolated `Dragon.advanceFixed()` / `repose()` 1/120 caller defaults were
not changed: they are not the gameplay clock, and the existing fixed-step tests
use them as an independent contract.

Verified on 2026-11-24: `node tools/advance-budget-test.mjs` PASS — 120, 60, 30
and 20 Hz frame cadences each produced 60 steps per simulated second; a 5 s
stall and eight repeated 0.2 s stalls each stayed at 4 steps; no page errors.
`node tools/qualitytest.mjs` PASS (all checks, 10 arrivals, no page errors);
`node tools/traveleggtest.mjs` PASS; `node tools/travelcarrytest.mjs` PASS;
`node tools/display-boot.mjs` PASS (57 meshes, display follow 0 m);
`node tools/perf-live.mjs 120 --check` PASS (DPR 1 median 8.30 ms, DPR 2
median 16.60 ms, 0/120 over 25 ms); `npm run build` PASS (existing large-chunk
warning only); `git diff --check` clean.

The perf readout's `sim` is **milliseconds per step**. It rose from 3.185 to
3.662 ms at DPR 1 and from 3.225 to 3.826 ms at DPR 2 because each 60 Hz step
now covers two old 120 Hz steps. Per simulated second that is roughly 382 to
220 ms and 387 to 230 ms, about 41–43% less simulation CPU. These are
same-machine separate runs, not an interleaved A/B, and the frame medians were
unchanged because the sampled path is GPU-bound. No FPS improvement is claimed.

Not verified: no throttled or slow-hardware A/B after the change. Contact
fidelity against a high-speed thin cap was not separately probed; the comment
records the reduced margin, and the quality/travel checks do not exercise that
crossing. No visual capture was run. Tools that call `__advanceFrame(.1)` now
get four 1/60 steps (66.7 ms), not four 1/120 steps (33.3 ms); only the budget
test was updated and run. The isolated 1/120 caller tests were not rerun.

## Phase 3.1, 2026-11-24

- `advance()` could run up to ten 1/120 s steps in one drawn frame, so a slow
  frame bought more simulation work and could make the next frame slow too. It
  now caps a frame at four steps (33.3 ms) and discards excess backlog before
  stepping, so time debt cannot survive into the next frame.
- At 30 fps the simulation still runs at 120 Hz; at 20 fps it runs at 80 Hz.
  `FIXED`, the per-step collision sweep, `__setTime` and deterministic tool
  stepping are unchanged. The cap bounds simulation work, not drawing time.
- New `tools/advance-budget-test.mjs` drives the real `advance()` path. The
  collision comment that documented the old ten-step debt is updated.

Verified on 2026-11-24: `node tools/advance-budget-test.mjs` PASS — 120 Hz tick
1 step, 60 Hz frame 2, 30 Hz frame 4, 20 Hz clamped frame 4, 5 s stall 4, and
eight repeated 50 ms frames all 4. `npm run build` PASS (existing large-chunk
warning only); `node tools/display-boot.mjs` PASS (57 meshes, display follow
0 m); `node tools/qualitytest.mjs` PASS (all checks, 10 arrivals, no page
errors); `node tools/perf-live.mjs 120 --check` PASS (DPR 1 median 8.30 ms,
DPR 2 median 16.60 ms, 0/120 over 25 ms). `git diff --check` clean.

The 80/120 Hz cadence figures in this entry describe the pre-3.2 state; Phase
3.2 later changed `FIXED` to 1/60 and records the current cadence above.

Not verified: no slow-hardware or sustained-20-fps A/B, so no frame-time
improvement is claimed; the live runs stayed at 60 fps or above. Existing
capture/trial tools that call `__advanceFrame(.1)` now advance four steps
instead of twelve and were not all rerun. No visual capture was run.

## Phase 4.3, 2026-11-24

- `hud.update` rebuilt the `#egg-hint` live-region string at 15 Hz even when the
  guidance was unchanged. It now caches the last string and only assigns
  `textContent` when the visible guidance actually changes.
- The 15 Hz sampling, nearest-egg scan, distance rounding, height arithmetic
  and pickup thresholds are unchanged. `role="status"` remains on the hint.

Verified on 2026-11-24: a browser MutationObserver probe sent 12 identical
100 m hints and saw 0 text mutations; moving into grab range, descending,
climbing and leaving range each produced exactly one mutation. The observed
strings were `Egg 30m away · G to grab`, `Egg 30m away · descend 15m`, `Egg
30m away · climb 15m` and the empty string, with 0 page errors.
`node tools/egggrabtest.mjs` PASS (its hint assertions cover grab and height
states); `npm run build` PASS; `node tools/display-boot.mjs` PASS (57 meshes,
display follow 0 m).

`node tools/traveleggtest.mjs` initially failed at `direct UI arrival glacier`:
it required an arrival within 60.01 m, while committed `HEAD`'s `travelTo()`
deliberately arrives 80 m short of that palace. The test expectations were then
aligned with that behavior and the height-hint assertion was given a full 15 Hz
interval; see the travel-test entry below. A focused setup showed `Egg 80m away
· descend 30m` after 0.05 s. No production behavior was changed.

Not verified: no measurement of the DOM cost and no screen-reader pass; the
repeated-hint probe is one headless browser run. No visual capture was run.

## Travel test alignment, 2026-11-24

- `tools/traveleggtest.mjs`, `tools/travelcarrytest.mjs` and
  `tools/qualitytest.mjs` still required the glacier arrival to be within
  60.01 m. `travelTo()` deliberately arrives 80 m short so the palace has
  scale. Each test now allows 80.01 m for `glacier` and keeps 60.01 m for every
  other destination.
- `traveleggtest`'s height-hint check now advances 0.1 s instead of 0.05 s.
  The hint is sampled at 15 Hz, so 0.05 s can end before a sample. Production is
  unchanged.

Verified on 2026-11-24: `node --check` on all three; `traveleggtest` PASS
(including all 10 direct UI arrivals, the 80 m glacier arrival, mobile controls,
live click, hint and all seven egg grabs); `travelcarrytest` PASS; `qualitytest`
PASS (including all 10 arrivals and no page errors). `git diff --check` clean.

Not verified: one run per suite; no repeat stress run. No production build was
rerun because this change only edits test files.

## Phase 4.2, 2026-11-24

- `solidTopNear()` used to update world matrices and transform every landmark
  and rock vertex (~27k) on every spawn attempt and every arrival. The geometry
  is static, so the first query now buckets world-space vertices into a 16 m XZ
  grid; later queries scan only the cells overlapping the requested square and
  still test each vertex, so the highest-point result is unchanged.
- The cache is built lazily on the first query, after both groups are in the
  scene. Nothing invalidates it because those meshes never move after boot.

Verified on 2026-11-24: 310 exact comparisons (10 places, 40 random map points,
12 boundary points; radii 0, 1, 15, 40 and 80 m) matched the full walk with 0
mismatches and 0 page errors. Cold build plus first query took 5.9 ms; 24 warm
lookups took 0.3 ms total, versus 0.433 ms per old full walk (~10.4 ms for 24).
All 10 real fast-travel arrivals returned and landed above the solid surface,
with no page errors; the slowest full travel call was 6.1 ms including display
sync and render. `node tools/display-boot.mjs` PASS (57 meshes, display follow
0 m). `npm run build` PASS; `node tools/perf-live.mjs 120 --check` PASS: DPR 1
median 8.30 ms, DPR 2 median 16.60 ms, 0/120 frames over 25 ms.

Not verified: no frame-time A/B on boot or arrival against the old walk, and no
slower-hardware timing; the numbers are headless runs on this Mac. The cache is
only correct while landmark and rock geometry/transforms stay static. No visual
capture was run.

## Phase 4.1, 2026-11-23

- The heavy-buffer pacer no longer uses a fixed 15 ms gate. A 90 Hz display's
  rAF tick is 11.1 ms, so that gate skipped every other callback and held the
  game at 45 fps. The pacer now derives ticks per draw from the observed tick:
  2 on 120 Hz, 4 on 240, 1 on 90; 144 Hz lands on 2 ticks (72 fps, not 48). A
  duplicate or stalled tick (0 or >50 ms) falls back to drawing.
- The buffer threshold, camera, simulation clamp, MSAA policy and render path
  are unchanged. Dev-only `window.__paceState` exposes the last 128 draw times
  for a cadence check.

Verified on 2026-11-23: `npm run build`; `node tools/display-boot.mjs` PASS
(57 meshes, display tracks flight); `node tools/perf-live.mjs 120 --check`
PASS: DPR 1 median 8.30 ms, DPR 2 median 16.50 ms, 0 frames over 25 ms.
Synthetic rAF timestamps at a heavy buffer (1600x900, DPR 1.5, no dragon):
120 Hz draws every 16.67 ms (60 fps), 90 Hz every 11.11 ms (90 fps), 0 page
errors.

Not verified: no physical 90 Hz or 144 Hz panel here; the 90 Hz case is a
synthetic timestamp cadence, not a measured display. No frame-time A/B against
the old pacer; the 90 Hz behaviour is arithmetic (11.1 ms < 15 ms) plus the
synthetic draw log.

## Phase 2.3, 2026-11-23

- `inspectUncached` no longer re-walks large static geometry every pose. A
  static position array (at least 512 vertices) caches its convex hull after its
  version is seen unchanged; each pose transforms the hull instead. Every world
  AABB extreme of a mesh is a hull vertex, so the per-mesh box and the union are
  the same boxes the full walk produced.
- Six hulls are built on the test page — skull (14,786 vertices), horns, upper
  and lower teeth, jaw, eyes — 3,606 hull points total. Dynamic parts still walk
  every vertex. The 312-vertex mouth is deliberately below the threshold: it
  pauses between jaw updates, so a hull there was rebuilt and thrown away.
- A one-time local-AABB check rejects a degenerate or no-gain hull and leaves
  the full walk in use. Dev-only `window.__hullStats` records builds, errors,
  hull uses and full walks.
- Bundle cost: the main chunk grew 325.71 → 334.94 kB (gzip 112.60 → 115.49 kB)
  by including `ConvexGeometry`/`ConvexHull` from three's addons.

Verified on 2026-11-23: `npm run build`; `node tools/display-boot.mjs` PASS
(57 meshes, 0 m display-follow error); 40 s of fixed-step flight, display follow
0 m, no display or page errors; 6/6 hull local AABBs exactly equal the full-walk
AABBs, 0 errors, 7,962 hull mesh-box passes vs 84,998 full walks; Node float32
hull check: 5,000 points → 660 hull vertices, exact AABB.
`node tools/perf-live.mjs 120 --check` PASS: DPR 1 median 8.30 ms, DPR 2 median
16.70 ms, no frame over 25 ms. One `?q=low&perf=1` sample after the change:
`display 6.1 ms`, `certify 2.5 ms`, `commit 0.1 ms`, 2.0 steps/frame, 60 fps.

Not verified: no frame-time A/B against the previous walk; the stage sample is
one headless run on this Mac, not the reference rig. Admission/rejection rates
were not compared, but the boxes are identical by construction. The
`ordered-solid-bucket-regression` local suite (162 queries) passed, then its
host endpoint proof failed (`result.contact` undefined at line 245); it imports
`src/world/collision.js`, which is unmodified in this tree, so the failure is
not attributable to 2.3.

## Phase 2.1, 2026-11-23

- Fan membranes and the dorsal crest now refresh vertex normals every other
  pose instead of every pose — at most one fixed step (1/60 s now) of shading lag.
  `Membrane.update` gained a `recomputeNormals` argument and forces a compute
  when `dt <= 0` (first frame or forced repaint); `SpikeStrip.set` alternates.
  Bounding spheres still refresh on every pose.
- The arm membrane no longer computes normals twice per pose. Its
  `Membrane.update` pass is skipped because `retractArmRoot` moves the inner
  edge and recomputes normals immediately afterwards; arm normals stay fresh
  every pose.

Verified on 2026-11-23: `npm run build`; `node tools/partstest.mjs` PASS;
`node tools/foldtest.mjs /tmp/fold-21` PASS (0 fan/arm intersections, material
domains and areas hold across approach, perch and takeoff);
`node tools/display-boot.mjs` PASS (57 meshes, 0 m display-follow error).
Headless dev page, 8 samples over 1.6 s: crest 99 normal recomputes for 198
position updates, fan membrane 99/198, arm 198/396; max deviation from a freshly
recomputed copy was crest 0.096°, fan 0°, arm 0°. Display follow 0 m, no page
errors.

Not verified: any frame-time improvement (measure with `?perf=1`), and no visual
capture pass was run. The one-step normals lag is bounded numerically, not
judged by eye; if shimmer appears on the crest in fast rolls, the alternation in
`SpikeStrip.set` is the first switch to revert.

## Phase 2.2, 2026-11-23

- `parts.js` no longer recomputes a bounding sphere unconditionally on every
  posed write. `refreshBounds()` walks the new local vertices once against the
  existing sphere and calls `computeBoundingSphere()` only when one escapes.
  Applied to the body/limb tubes, membranes and dorsal crest.
- A kept sphere may be looser than a fresh one, which is harmless here: the
  display copies it as a bound and these meshes are not frustum-culled. It still
  contains every vertex.

Verified on 2026-11-23: `npm run build`; `node tools/display-boot.mjs` PASS
(57 meshes, 0 m display-follow error). Headless dev page at `?q=high`, 1.5 s
window: 56 source geometries, 36 advanced their position version; 23 of those
recomputed fewer spheres than writes (crest 0/182, leading edge 66/182), 13
recomputed every pose (body 364/364, mouth 84/84, membranes 182/182). All 70
displayed meshes: clone attributes and spheres equal their sources, every source
vertex inside its sphere (0 outside), display follow 0 m, no page errors.

Not verified: any frame-time improvement. The body still escapes its old sphere
every pose, so 2.2 leaves the largest part unchanged; the crest and leading-edge
savings are real but smaller. Measure with `?perf=1` before claiming a win.

## Phase 2.4, 2026-11-23

- `display.commit()` skips a clone mesh when its source geometry, every source
  attribute object and every attribute `version` match the last copy into that
  slot. The static skull skipped every step; teeth, claws and eyes share that
  path. The body, neck stitch, crest, membranes, arms, oral cavity and cheeks
  still copy, because each writer sets `needsUpdate`, which advances `version`.
- `writeNeckStitching` was the one per-pose writer that changed positions,
  normals and colors without marking them dirty. The unconditional copy hid
  that from the display; it now sets all three, which the renderer also needs.
- The first copy into each of the two clone slots is still unconditional, a
  swapped geometry or attribute still copies the whole mesh, and a version bump
  still copies on the next commit.

Verified on 2026-11-23: `npm run build`; `node tools/display-boot.mjs` PASS
(57 meshes, 0 m display-follow error). Headless dev page at `?q=high`: all 70
displayed meshes' attribute arrays and bounding spheres equal their sources
(0 mismatches) after 8 s of flight; 36 source attribute sets advanced in 1 s
while the static skull's clone received 0 copies and the dynamic body's
received 48 in 800 ms; bumping the skull's position version then copied it on
the next commit. Display follow error 0 m, no page errors.

Not verified: any frame-time improvement. 2.4 removes copies only for static
meshes and unchanged attributes; that is small next to the dynamic parts, so
measure it with `?perf=1` before claiming a win.

## Perf phases 1 + 0, 2026-11-23

- Display and camera no longer walk every posed vertex each fixed step: pose
  identity is a serial over a reused `Float64Array`, world snapshots compare
  node identity, matrices, visibility and geometry versions instead of
  `JSON.stringify`, and the camera reads the display's committed
  `posedBounds()` box. The unused per-root boot `Box3` is gone.
- `?perf=1` (dev only) draws 30-frame block means as DOM text: CPU frame time,
  real fps, steps/frame, the six step stages and the nine display stages.
  Production folds the branch out. `#fps` now averages the real rAF interval
  instead of the 0.05 s clamped simulation dt, so it can report below the old
  20 fps floor; simulation still clamps.
- `display.commit()` copies each mesh's bounding sphere from the source
  geometry instead of summing every posed vertex again. Every posed writer
  refreshes its geometry's sphere after writing vertices. The oral cavity and
  cheek writers gained that refresh; the skull's ridge/socket sculpt was the
  one static geometry left with a stale sphere and now refreshes once at build.
  Static parts compute their source sphere once, on their first commit.
- `step()` no longer calls `map.updateShadow()`; `render()` is the single
  update per frame, and travel plus the dev hooks call `render()` after a pose
  change.
- Smaller fixes in the same tree: `composer.setPixelRatio()` on resize (the
  composer had kept its construction-time ratio), `eggs.collected` is a counter
  rather than a roster filter, and the toast is a `role="status"` live region.

Verified on 2026-11-23: `npm run build`; `node tools/display-boot.mjs` PASS
(57 meshes, display locked and in scene, 0 m display-follow error after
`__setTime(30)`); real dev page in headless Chrome — all 70 displayed meshes
have a sphere bit-identical to its source geometry's and containing every
vertex (0 outside, worst slack 0 m), the `?perf=1` text carries all stage lines
and is absent without the flag, and `#fps` read 12 fps after eight 80 ms
frames. One headless sample on this Mac at `?q=low&perf=1` read `display 8.9 ms`
(`update 5.6`, `pose 5.4`, `certify 3.0`, `commit 0.3`) at 2.4 steps/frame.

Not verified: any frame-time improvement against HEAD, and no reference-rig
A/B. The means above are relative and machine-bound. Phase 2/3 of the plan are
untouched; Phase 3 still needs sign-off.

One of four `display-boot` runs on this tree reported the display 15.25 m behind
flight after `__setTime(30)` (mostly altitude; no display or page error). Three
repeats reported 0 m. The simulation end state differs between runs because
real-time frames run before the fixed advance, and the failing pose was neither
reproduced nor diagnosed. Certification reads the source pose, not the copied
clone bounds, so it is recorded rather than attributed to Phase 0.

## Dragon33: high-detail acquired static sculpture, research only

- Actual official DragonAttenuation GLB acquired unchanged: 91,216 dragon
  triangles, 2048² thickness texture, zero skins/clips. Stanford terms permit
  free research redistribution but prohibit commercial use without permission.
  Not a freely reusable production game asset; exact license accompanies it.
- Acquired one alternate official CC-BY-4.0 textured creature, MosquitoInAmber.
  Both are default-off DEV-only **STATIC SCULPTURE** trials. Original/gameplay,
  Tokyo/Cethiel, warm light and camera remain intact. No flight replacement.
- Whole/head/surface matches and ordered orbit originals/state/hashes are at
  `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/dragon33`.
  Actual inspection rejects gameplay fit: wingless coiled sculpture, clipped
  head framing, smooth diagnostic surface; amber obscures the insect.
- Build, original/embedded asset integrity, production exclusion and existing
  four controller contact cases pass. Main browser assertions and delayed
  real-image cancellation/timeout assertions pass, but later harness processes
  hang after browser teardown and hit command timeouts. This remains unresolved,
  not a clean suite-exit claim. See `tools/dragon33.md`.
- No CG self-award. Prior strictoutside7max1/membrane/dense244 negatives remain
  OPEN. Collector/wrapper ownership unchanged; parent sole integrator/publisher.

## Dragon32: actual licensed dragon acquired, comparison only

- Acquired the official Cethiel/Drummyfish **CC0** textured dragon ZIP and
  preserved all eleven original members with exact per-file provenance/hashes.
  Actual mesh: 1,262 triangles, 32-bone skin, 472×420 diffuse texture.
- `?q=high&dragonAsset=cethiel` is a default-off, production-excluded developer
  comparison. Original anatomy/controller/gameplay, Tokyo and world are intact.
  Actual idle/walk/attack/die skeleton actions bind by exact author joint name;
  static is explicitly unanimated. No synthetic flight or replacement claim.
- Matched original 1600×900 whole/head/wing and ordered animated-orbit evidence,
  lifecycle/failure tests, source hashes and actual image critique are under
  `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/dragon32`.
  **Reject as CG/gameplay replacement:** angular low-resolution asset, short
  folded wings, ground poses and original-head-camera framing mismatch.
- Details, exact download route, reproduction and retained failures:
  `tools/dragon32.md`. Focused checks **16/16**, 20 PNGs, integrity, existing
  controller/bounds regressions and production build pass. Assigned port5262
  listener is proven and stopped; closure verified. Parent remains sole
  integrator/publisher; collector/wrapper-owned outputs are untouched.

## Scene31: acquired complete authored street scene, default-off trial

- Verified trusted local continuation on `cg/scene31-20261101` from
  `e2a62f9788579ad8b2eacfef7568b6e01a909fe0`. No remote exists or was used.
  Existing `node_modules` symlink and all prior assets/evidence are preserved.
- Acquired the actual 4.1 MB **Littlest Tokyo** GLB from the maintained
  Three.js r180 example distribution. Embedded per-asset metadata identifies
  **Glen Fox / glenatron, CC-BY-4.0**; the upstream example independently
  credits him. All four embedded textures, material wiring, author/source/
  license links, hashes and legal notices accompany the local asset.
  Khronos Sponza was rejected because its exact model uses the CryEngine
  Limited License Agreement, not an assumed repository-wide license.
- `?q=high&sceneAsset=tokyo` opts into the **actual game**, not a preview board.
  The complete diorama is normalized to 45m width at x=-425, z=400. Its eight
  skinned primitives are frozen from actual posed vertices before exact
  static registration; animation is deliberately stopped. A fitted
  road-boundary foundation meets unchanged ground. No forest clearing,
  lighting/camera/gameplay/collision-algorithm change or new dependency.
- Visibility requires successful release-coast loading and exact registration.
  Removal/context loss restores the original collision object descriptors,
  disposes owned resources and removes attribution. The default and production
  build exclude this trial and acquired bundle.
- New `tools/scene31-trial.mjs` captures three original 1600×900 views plus
  five ordered fixed-step flight/orbit frames per baseline/candidate, with
  matching dragon/controls/camera/light hashes, lifecycle and failure checks.
  `tools/scene31-safety.mjs` queries actual posed surfaces and tests missing
  registration and unfrozen-skin negative controls. Headless SwiftShader only.
  Existing controller and collision-bounds regressions and production build
  passed; the existing large-chunk warning remains.
- Cold software-rendered attempts reproduced the existing release-boulder
  5s timeout and remain in evidence. Final checks explicitly prewarm unchanged
  real release files before context creation; the timeout and success gate
  are not weakened. This is not cold-load reliability or GPU/FPS evidence.
- Full local handoff, reproduction and visual limitations:
  `tools/scene31.md`. Originals/state/provenance/failures:
  `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/scene31`.
  Only port **5260** was used; its owned listener is stopped at handoff.
- This proves complete coherent scene acquisition and integration only.
  Modern signage, cat, tram, finite plinth and detail mismatch with the
  procedural coast remain. **No forest, CG or release acceptance claim.**
  Parent remains sole integrator/publisher. Collector and wrapper `exit.json`
  ownership were not changed.

## Travel support history, 2026-10-31

- Fixed the independent review's natural-perch → Scarlet atlas-travel
  regression. `travelTo()` calls `flight.arrive()` then `repose(0)`; previously
  the Dragon-owned support blend survived the controller reset and stretched
  airborne legs toward the new ground.
- `FlightController.arrivalRevision` now identifies discontinuous arrivals.
  Dragon consumes it before support posing and clears only that history.
  Ordinary `takeOff()` does not change the revision, preserving its existing
  exponential support release. No main, world, collision, material, asset,
  anatomy, control-value or limb-length changes.
- New focused actual-game check (own development server on **5198**):
  `node tools/travel-support-regression.mjs /absolute/evidence/output`.
  It uses real E land/takeoff and Scarlet destination button input; compares
  every leg joint and rendered leg-tube position against a fresh airborne
  Dragon; saves ordered before/on-arrival/one-second-after PNGs and source hashes.
- Unfixed maximum arrival joint error **1.291435 m**, rendered coordinate
  error **1.057455 m**; fixed both **0**, immediately and after one second.
  All five ordinary landing/takeoff check records exactly match the baseline.
  The old solver's dt0 re-evaluation moves a joint component by about 0.094 m;
  the continuity guard preserves that behavior, not an invented zero-motion gate.
- New actual-game check **11/11**, existing contact-controller regression
  **4/4** (60/120 Hz, flat/slope), production build and diff whitespace pass.
  Build retains the existing large-chunk warning. An intentional reset-on-any-
  airborne-pose mutation fails both takeoff continuity guards; restored fix passes.
- Original screenshots, genuine failed/partial runs, exact hashes and detailed
  handoff: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/C/travel10`.
  Tests do not establish aesthetic acceptance, sustained performance, zero
  contact gap or resolution of the previously reported expanded-fold issue.

## Cycle 11: low-poly fidelity pass (`wingsoffire-cycle11-fidelity-20261030`)

- Completed a full, quality-first procedural geometry refinement across both the
  dragon (`src/dragon/parts.js`, `src/dragon/dragon.js`) and nearby world forms
  (`src/world/map.js`, `src/world/rocks.js`, `src/world/landmarks.js`), preserving
  the warm hand-painted `reference/dragon.png` identity, palette, 46 teeth with
  anterior canine dominance, five fingers, and complete double wing membranes.
- **Dragon fidelity (`32,584` -> `64,624` triangles, `17,177` -> `33,366` vertices)**:
  - `bodyTube` (`27×32` -> `53×48`, `4,992` tris): Catmull-Rom midpoint spline
    upsampling over the 27-ring kinematic rig (keeping `this.rig` and `this._prof`
    untouched) with anatomical cross-section sculpting (`keel`, `pectoral`,
    `spineGroove`, `girdle`), 8-ring neck-to-skull fairing, and finite-difference
    normal refinement.
  - `skull` (`77×64` -> `77×96`, `14,784` tris): exact `2×` circumferential
    multiple of `bodyTube.sides = 48` for a seamless neck port; `jaw` (`10×14` ->
    `28×36`, `2,016` tris) with mandibular symphysis keel and masseteric ramus
    swell while preserving exact linear bite-line interpolation (`0` intersections
    across `jawControl` in `[0, 0.72, 1]`); `chin` (`3×6` -> `9×16`, `288` tris);
    `cav` (`13×24`, `624` tris); `tongue` (`13×18`, `468` tris with median lingual
    groove); `sweepHorn` (`22×18`, `792` tris/horn with longitudinal keratin
    fluting); `frill` (`17×9`, `256` tris/side with raised 3D ray struts and
    scalloped margins).
  - `SpikeStrip` (`25×5×6` -> `36×8×10`, `5,400` tris): falcate scimitar dorsal
    blades with flared basal scale collars and lateral mid-rib flutes.
  - `w.lead` (`9×8` -> `24×18`, `864` tris/wing), `w.fingers` (`5×6` -> `11×12`,
    `264` tris/digit), `w.tendon` (`7×6` -> `13×10`, `260` tris/wing), and
    `leg.tube` (`5×16` -> `18×20`, `720` tris/limb) sampled via chord-scaled
    Hermite segments (`sampleSegments`), with a coaxial deltoid dome on `w.lead`,
    internal pectoral/pelvic limb roots, 3 articulated `toes` (`6×10`, `120`
    tris/toe) per near-LOD foot, and `12×10` ungual talons (`makeCone`).
- **World fidelity**:
  - `treeGeo` (`328` -> `1,440` tris across `1,700` deterministic instances):
    `12×6` buttressed fluted bark trunk, `3` lower timber collar branches, and
    `6` multi-harmonic scalloped conifer canopy skirts (`18×5`/tier).
  - `rockGeo` (`20` -> `180` tris): second-order stratified crag outcrops.
  - `rocks.js` (`6,946` -> `19,000` tris across `20` sea stacks): `18×14` main
    column + `2` flanking basalt buttress columns per spire, stepped horizontal
    strata ledges, wet basalt base, sun-facing moss, and `28×28` surf foam pads.
  - `landmarks.js` (`6,374` -> `28,686` tris across `13` material batches):
    `makeSculptedSpire`, `makeFlutedDrum`, and capstone `crenellate` battlements
    across `icePalace`, `scarletPalace`, `stronghold`, `dens`, `gate`, `jade`,
    `delta`, and `beacon`.
- **Verification & Headed 120.0 Hz RAF**:
  - `foldtest.mjs --sweep` (237/237 poses, `0` intersections on both wings),
    `headtest.mjs` (46 teeth), `profiletest.mjs` (`0` jaw intersections),
    `arttest.mjs`, `partstest.mjs`, `worldtest.mjs` (23/23), `qualitytest.mjs`
    (14/14), and `npm run build` + `dist/` zero `window.__*` leakage all pass.
  - Headed foreground `1600×900` `?q=high` `rafcheck.mjs` (`locked: false`,
    `onConsole: true`, `hidden: 0`, `unfocused: 0`): `3,601` samples, `meanMs`
    `8.3333 ms` -> `8.3332 ms` (**120.0 Hz**), `p95Ms` `9.20 ms` -> `8.70 ms`,
    `p99Ms` `9.30 ms` -> `10.30 ms`, `over16_67: 0`.
  - Artifacts, 18-view uncropped `1200×700` before/after suite, collages, and
    Chinese reports: `/Users/liu/Code/.task-runs/wingsoffire-cycle11-fidelity-20261030`.

## Cycle 5: active egg grabs and evidence closure

- Latest user correction **replaces automatic egg collection**: G deliberately
  grabs one nearest eligible egg within the unchanged 42m / ±85m window.
  A carried stone drops first, without collecting on that press; otherwise
  eggs take priority over stone pickup. Eggs count directly, not as cargo.
  Repeated keydown is ignored. Update, flight crossings, travel and teleport
  never collect. Nearby distance/height and G-to-grab guidance remain.
- All ten safe direct destinations, native button Space, input ownership,
  stone fallback and FIFO/counters remain protected. Updated egg/carry tests
  retain their unrelated travel, focus, terrain and action assertions.
- Two independent Chrome processes at 6.45s have identical 39,499-byte cloud
  transforms, uniforms and raw geometry state. No cloud code fix was needed.
- Reproduced renderer216→234: ten prebuilt rock BufferGeometries and eight
  prebuilt surf PlaneGeometries lazily upload. All 235 scene geometry IDs stay
  fixed; four equivalent flight/action/perch/travel workloads retain exactly
  234 uploaded IDs, one texture and25 programs. This is bounded, not infinite
  leak freedom. Full ID/owner records are in the cycle5 artifacts.
- **Unresolved:** `node tools/foldtest.mjs OUT --expanded` exposes a mid-takeoff
  fan/arm crossing missed by the original five phases. Three attempted
  geometry fixes failed and were removed. The original gate and all strict
  thresholds remain unchanged; expanded failure is not reported as passed.
  `--diagnose` isolates lag/bow without changing production geometry.
- Current hero/head/rear/perch and ordered motion were actually inspected.
  Anatomy, materials, shaders and geometry hot paths are unchanged in this
  commit. Cycle4's 180s and cycle3's BFCache remain valid; human listening,
  Blender/glTF, pitch invert and unmeasured full-rig pooling remain deferred.
- Evidence, failures, commands and Chinese crosswalk/result:
  `/Users/liu/Code/.task-runs/wingsoffire-cycle5-20261030`.

## Direct travel and easier eggs, 2026-10-30

- New user contract supersedes the old discovered-only150m atlas approach.
  Fast travel has a visible button, all10 named destinations, native
  Tab/Enter/Space buttons and map clicks. It arrives over the center; overlapping
  Delta/Mud Den footprints use at most60m offset to discover only the selected
  destination. Availability does not pre-mark places visited.
- Canonical place IDs own arrival coordinates. Nearby terrain gets62m margin;
  heading is retained, tour ends, fire/roar and old pose/motion reset, membrane
  lag and cinematic camera snap to the new location. Normal1.6s neutral grace
  prevents immediate wander. A carried rock stays attached.
- The initial automatic egg rule in this historical round was superseded
  by cycle5's deliberate G grab. The forgiving bounds and nearby180m hint
  remain; counts and readable notifications still have one HUD writer/FIFO.
- G now uses the priority documented above. Native button
  Space activates the button, not wing burst; normal flight letters/arrows
  continue working when a closed atlas returns focus to its opener.
- Headless actual-browser clicks, keys and emulated touch passed all10 places,
  normal running atlas pause/resume,390×700 layout and640×360 scroll/focus.
  All7 real egg locations collected during20m/s/~64m-height passes; high/far
  passes reject and repeated pickup does not increment. Real G/Space carry,
  travel, egg collection and drop passed with readable success capture.
- Final world23/23, quality15 and build pass. Egg rule unit tests, existing
  arttest/partstest/foldtest/effecttest pass. Only genuinely obsolete travel
  assertions changed, not unrelated ownership/FIFO/geometry checks.
  No180s benchmark or BFCache repeat, audio/geometry/assets/dependencies unchanged.
- Chinese acceptance, failures, original screenshots and ordered evidence:
  `/Users/liu/Code/.task-runs/wingsoffire-travel-eggs-20261030`.
  Evidence is headless Chrome with trusted DOM input/emulated touch, not native
  foreground or physical touch. Terrain checks are not all-building collision
  proofs; high cruises still need descent. Prior explicit deferrals remain.

## Round 4, 2026-10-30

- Fixed a behavioral bug, not a fire palette change: the breath head offset
  was subtracted every simulation step, accumulating to -8.28rad after3s.
  It now belongs in the damped absolute target. New 120/60Hz held-breath
  checks stay below0.074rad; actual twenty-step particle velocity/head-forward
  dot is0.9937/0.99995 at the two tested headings, then particles expire.
- The digit fan now always starts at the wrist; the arm owns shoulder→wrist.
  Folded wrist/hand sit below the flank sheet instead of twisting through it.
  Ribs/edges are pinned, ripple vanishes at boundaries, and a cached lag mask
  makes free cloth approach rigid motion at shared edges. No mesh is hidden.
  `tools/foldtest.mjs` detects actual interior triangle piercings between the
  two patches: five ordered phases × two wings now0, baseline71–229 per side.
  This is not proof of all-time, coplanar, within-sheet or body nonintersection.
- Final geometry then passed **one real headed foreground180.20s** coastal
  run, high1600×900, normal RAF, no simulated clock stepping: 21,557 samples,
  mean8.359ms, p9510.20, p9910.40, max100.30;7 >16.67 and7 >25ms.
  Hidden/focus-loss/input-ownership errors0; route elapsed180 and handed back.
  The long frames coincide with screenshot phases and remain included.
  GPU geometries216→234, textures1→1, programs25→25; heap44.46→19.00MB.
  The18 geometry IDs were not individually traced, so this is not a zero-growth
  or indefinite leak guarantee. Audio remained gesture-locked/sources0 in
  this flight; it does not re-prove sound-on performance or human listening.
- Screen lock state was read before the foreground batch: console/login true,
  ScreenIsLocked key absent, not positive native unlock proof. Browser focus/
  visibility were checked each sampled RAF. No power/lock policy was changed.
- Existing world23/23, quality15, artpass28, arttest, partstest and build pass.
  Added `tools/effecttest.mjs`, `tools/foldtest.mjs`, `tools/coastlive.mjs`;
  each takes an absolute output directory, targets the existing5175 preview.
  Do not repeat a passed sustained run merely to obtain a better number.
- Chinese report, original-plan crosswalk, matched `before-after.jpg`, ordered
  motion, real originals and failed attempts:
  `/Users/liu/Code/.task-runs/wingsoffire-cycle4-20261030`.
  Thin folded layers and local neck material transitions remain. Prior real
  BFCache proof is retained. Cloud byte-parity and human listening remain
  unverified; Blender bridge, pitch-invert and full-rig pooling stay deferred.
  No route, audio source, controls, dependencies or external assets changed.

## Round 3, 2026-10-29

- The neck's last four rings now approach a sampled ring of the actual skull,
  sharing endpoint positions, painted colors and transformed normals under
  live head motion. This replaces the previous unrelated tube intersection.
  A remaining local shape/texture transition is not a welded manifold asset.
- Fully folded digit webs start at the wrist, not the shoulder already covered
  by the arm patch. Camber/ripples now fit the centimeter-scale folded spacing;
  the broad duplicated bone-color wash is lighter. Thin folded strips remain.
- Fire particles taper with age and elongate along their projected velocity,
  reducing round tail dots without returning to additive white overexposure.
  Detached small licks remain. Roar rings have a warm center and darker edges
  in the same mesh, improving tree-background contrast without a white band.
- `tools/artpass.mjs` captures **28**, not the previously reported29, real
  views and additionally checks actual skull/neck endpoint position, normal
  and color continuity across all poses. No geometry is hidden.
- `tools/audionavtest.mjs` passed real navigation to the local reference image
  and history return, both unmuted and muted. The same document returned with
  trusted persisted pagehide/pageshow, sources8→0→8, no new unlock gesture.
  Only Puppeteer's artificial `--disable-back-forward-cache` default is omitted
  in its isolated browser. This is actual BFCache evidence, not listening.
- Existing world23/23, quality15, arttest and extended partstest passed; build
  retains its chunk warning. Matched foreground180 RAF mean8.324→8.333ms,
  p959.5→10.3ms, max10.4ms, no >25ms. CPU1.362→1.393ms/step. Small CPU cost
  is reported, not disguised as an optimization or a sustained-FPS guarantee.
- Original-plan crosswalk, actual image critiques, failed/partial attempts and
  `before-after.jpg` are in
  `/Users/liu/Code/.task-runs/wingsoffire-cycle3-20261029`.
  No audio source, input, route, dependency or external asset changed.

## Art/detail pass, 2026-10-29

This supersedes the head, perch and coastal visual limitations in the quality
section below, but does not claim a seamless authored model.

- Skull vertices now use the same fixed-Z anatomical sections as the fitted
  face details. Parallel-transport frames had tilted the short brow/nose
  transition into an overlapping roof. Reduced squareness and blended the
  existing cheek/muzzle colors, keeping the orange/brown matte identity.
- Neck termination tapers into the skull without the flared pale collar.
  The separate neck/head meshes still have a visible join in rear close-ups.
- Full fold articulates elbow/wrist into a Z along the flank and stacks the
  long digits aft. The same live membranes tighten with the fold, not hide.
  The tail rests low; takeoff continuously reopens the wings. These are still
  procedural pleats, not an authored resting-wing asset.
- Landing chase enforces a smoothly introduced subject-distance floor and
  keeps its aim on the animal; a lagging camera previously crossed a wing.
- Fire uses non-additive warm cores/red edges, shorter particle lifetimes
  and time-based drag so the jet leaves the moving mouth without a white
  pile-up. Soft particle puffs remain visible. Roar uses thin copper rings
  rather than broad white additive bands; it is intentionally subtler.
- Only the later coastal waypoints changed, following existing shelf scenery.
  180s remained continuous: 2.692km, all nine legs, minimum sampled clearance
  63.49m, camera framing13/13 and normal 180s control handoff. Actual 120/165s
  images contain coast/trees again; 90s remains open sea.
- New `arttest.mjs` checks spatial fold/tail and per-step joint continuity.
  `artpass.mjs` captures 29 real rendered views with camera/perch/takeoff
  assertions; no meshes are hidden for the captures.
- Evidence, matched PNGs, failed iterations and reports are separate from
  the previous pass: `/Users/liu/Code/.task-runs/wingsoffire-artpass-20261029`.
  Audio, dependencies, controls and imported assets are unchanged.

## Quality refinement, 2026-10-29

This section supersedes the historical baseline notes below.

- Fixed world-space fire/roar direction, release course hold, atlas input
  ownership, tour-to-land handoff and queued discovery notifications.
- Atlas approaches sample terrain at 1m intervals and avoid unrelated discovery
  footprints, retaining unavoidable overlap at the delta/den destination.
- Stabilized the folded wing basis and reduced perched tail curl. The folded
  wing still reads as a small triangular fan, and the perched tail remains
  raised, but the chase view's back/head are clearer.
- Sustained level manual turns now hold roughly 15m/s. Cloud drift uses
  simulation time; distant dragon count now honors the caller.
- `?slice=coastal` flies a continuous 180s coast/reef route through normal
  flight intent, not rails or teleports. Camera framing passed 13/13 samples.
- Brow, nose pad and keel now deform the skull instead of adding overlapping
  capped tubes. Teeth are slightly larger; matte scale relief fades at the
  neck. Close-ups retain some angular plates and a visible neck collar.
  No Blender asset or optional glTF bridge was added.
- `src/audio.js`: trusted-gesture WebAudio, eight fixed sources, `U`/button
  mute, pause/atlas/visibility suspension and page-lifecycle restoration.
  Headed trusted-input tests passed; no human listening or full navigation
  BFCache validation was performed.
- Profiling justified membrane paint caching and two local scratch vectors,
  not a whole-rig pooling rewrite. Headed RAF measured mean8.33/p9510.3ms over
  180 foreground intervals. Synchronous submission/forced-sync timings are
  explicitly not display FPS. See README for exact measurements.
- Checks: retained world coverage 23/23, keyboard flight harness, planform,
  wingmap, build, new quality/audio/membrane regression harnesses. The two
  original immediate-toast checks now wait for the required FIFO and also
  require a one-second readable hold; neither notification check was removed.
- The existing lockfile reports nine high advisories in the Puppeteer
  development-tool dependency chain. Reported fix requires a major upgrade;
  no dependency upgrade was included. Vite still reports its large-chunk warning.

## What this is

A single-page three.js dragon flight sandbox built around a painted reference
dragon. There are no imported models or animation clips: the animal is generated
geometry driven by a forward-kinematic rig, and everything moves from control
values each frame.

The world is a 1.7 km hand-traced continent with ten landmarks, seven kingdoms,
seven collectible eggs and five lower-detail dragons offshore. The player can
fly, breathe fire, roar, land/perch, and carry boulders.

`README.md` is the design record — it explains *why* the anatomy, palette,
camera and flight model are shaped the way they are. This note is the working
state: what changed, how to verify it, and what is still rough.

## Run it

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # production bundle
npm run preview      # http://127.0.0.1:4173
```

Requires Node and a local Chrome for the headless tools. `tools/*.mjs` hardcode
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (macOS); change
`CHROME` in each tool on another platform.

URL flags:

- `?q=low` — lighter terrain, fewer trees, fewer distant dragons.
- `?dragon=0` — world only, no player dragon.
- `?cam=orbit|head|cinematic` — initial camera mode.

## Controls

| key | action |
| --- | --- |
| `A` / `D` (or arrows) | bank and turn left / right |
| `W` / `S` | dive / climb |
| `Shift` | tuck wings and sprint |
| `Space` | hard wing-beat burst |
| `F` (hold) | fire |
| `R` | roar |
| `E` | land / take off |
| `G` | grab / drop a boulder |
| `C` | cinematic chase ↔ free orbit |
| `H` | head close-up camera |
| `N` | re-roll the autopilot's mood |
| `M` | toggle the atlas |
| `T` | toggle the landmark tour |
| `Esc` | close the atlas / end the tour |

Mouse drag and wheel orbit only while `C` has selected orbit mode.

## Current state — what works

- **Flight** — wander/soar/climb/glide/cruise/swoop autopilot, coordinated turns,
  terrain clearance ahead of the nose, deterministic fixed-step simulation.
- **Actions** — fire particles + flickering light, roar rings + camera shake,
  landing/perching, boulder carry/drop.
- **Exploration** — egg collection, place and region discovery, minimap with
  biome raster, egg rings, landmark dots and discovered region labels.
- **Atlas (`M`)** — paused full-screen chart, click a charted landmark to fast
  travel. Undiscovered places remain anonymous and unclickable.
- **Landmark tour (`T`)** — nearest-neighbour autopilot loop over all ten
  landmarks, flown through the normal flight model, with landmark discovery.
- **HUD** — toasts, egg/place counters, mode line (`atlas`, `tour n/10`, or the
  camera mode).

## Changes in the most recent session

### 1. Atlas mode (`M`)

- `src/ui/hud.js` builds the overlay, lazily rasterises the island at 560 px on
  first open (over a painted sea), then caches it.
- Draws discovered regions, charted landmark names/dots, all eggs (hollow once
  collected) and the dragon's heading arrow.
- A real mouse click resolves the nearest landmark dot; charted places travel,
  uncharted places show a warning note in the panel.
- Pausing is implemented in `src/main.js`: `advance()` returns immediately when
  `hud.atlasOpen` is true, so no simulation time accumulates while the chart is
  open.
- Fast travel is `travelTo()` in `src/main.js`: 150 m out along the current
  heading, 58 m above the higher of the two ground samples, speed 20 m/s,
  `nextModeIn = 10`, controls reset, camera snapped behind the animal.

### 2. Landmark tour (`T`)

- New `src/tour.js`. It does **not** teleport or animate on rails; it writes the
  same `{ turn, pitch, sprint, manual }` intent object the keyboard writes.
- The tour swaps `flight.input` to its own object while running and restores the
  player's `input.state` on stop, so the keyboard layer's held-key state is never
  corrupted.
- Route: nearest-neighbour ordering from the dragon's position at start.
- Leg ends when within `max(60, r * 0.8)` of the landmark (inside its discovery
  radius), or when a skipped leg's target is already behind the wing.
- Altitude target: 62 m above the taller of current ground and landmark ground.
- Cancellation: any flight key (`playerInput.manual`), `T` again, or `Esc`.
- Starting forces the cinematic camera and snaps it behind the dragon.

### 3. Bank sign fix

This was a real bug, not a tuning pass. The rig faces +Z, so local +X is the
**left** wing. A positive rotation about +Z lifts the left wing, i.e. `+roll` is
a *right* bank — but `roll` is driven by turn rate, and positive heading rate is
a *left* turn. The animal was leaning out of every turn.

- `FlightController._snapshot()` in `src/dragon/flight.js` now builds the Euler
  with `-this.roll`.
- The cinematic camera's small roll in `src/main.js` follows the body
  (`-state.roll * 0.08`).
- `state.roll` itself keeps its logical meaning: positive during a left turn.

### 4. Easier egg pickup

`src/world/eggs.js` replaced the old 13 m spherical test with a squat cylinder:
26 m horizontal radius, 20 m vertical tolerance. The flight floor keeps the body
~3.3 m above a ground egg, and the old sphere gave barely a second at cruise
speed. The beam is 44 m tall, so the taller volume is consistent with the
visual telegraph.

### 5. Tests and docs

- `tools/worldtest.mjs` gained checks for the bank direction, atlas paint,
  frozen clock, atlas click/travel, Escape, tour start, 40 s of tour flight,
  keyboard cancellation and the forgiving egg grab. Total is now **23 checks**.
- `README.md` documents both modes, the bank sign, the new egg volume and the
  updated test coverage.
- `index.html` HUD hints list `M`, `T` and `Esc`.

## Architecture map

```
src/main.js              renderer, lighting, world assembly, camera rig,
                         mode keys, fast travel, test hooks
src/tour.js              landmark-tour autopilot (route + intent injection)
src/palette.js           every colour in the scene
src/world/map.js         height field, biomes, river, forests, ground query
src/world/places.js      kingdoms, landmarks, egg spots (single gazetteer)
src/world/landmarks.js   palaces, dens, gates, beacon geometry
src/world/eggs.js        egg meshes, beams, pickup volume
src/world/ocean.js       swell / glitter / foam
src/world/clouds.js      cloud impostors
src/world/sky.js         gradient dome + sun bloom
src/world/rocks.js       sea stacks, headland, surf
src/ui/hud.js            minimap, atlas, toasts, discovery and counters
src/dragon/dragon.js     materials, head, body, assembly, mesh writes
src/dragon/anatomy.js    forward-kinematic rig
src/dragon/parts.js      tube, membrane, crest, cones
src/dragon/flight.js     behaviour, dynamics, clearance, landing
src/dragon/input.js      keyboard intent layer
src/dragon/actions.js    fire, roar, landing glue, carrying
src/dragon/util.js       frames, resample, noise helpers
```

`tools/` are capture/inspection harnesses, not app dependencies. The most useful:

```bash
node tools/worldtest.mjs                  # features + world, pass/fail table
node tools/flytest.mjs                    # keyboard flight table
node tools/compare.mjs --time 20 --views side,top,hero
node tools/shot.mjs shots/x.png --at 60,145,820,3.14
node tools/dbg.mjs "window.__world.eggs.collected"
node tools/bench.mjs 200 high
```

The page exposes deterministic hooks:

- `__ready`, `__setTime(t)`, `__pause(bool)`
- `__view(name, dist, fov, upright)`, `__cam(pos, look)`
- `__teleport(x, y, z, heading)`, `__travel(place)`
- `__key(key, down)`, `__stats()`, `__bench(frames)`
- `__three`, `__world` (includes `tour`), `__dragon`

The simulation is fixed-step at 1/60 s, so `__setTime` plus `__pause` reproduces
frames deterministically. Note that `__setTime` steps the simulation directly and
ignores the atlas pause; only `advance()` respects `hud.atlasOpen`. Tests that
inspect the paused clock read `__setTime(0)`.

## Latest verification

Run on 2026-10-29:

- `npx vite build` — clean (only the pre-existing chunk-size warning).
- `node tools/worldtest.mjs` — **23/23 passed**, no page errors.
  - Left turn: `Δh 0.65 rad`, roll `+0.398`, left wrist ~2.75 m below right.
  - Atlas painted 313,600 canvas pixels; frozen clock unchanged across 350 ms of
    real time; real mouse click travelled to 147 m from Queen Scarlet's Palace,
    facing 1.00.
  - Tour: 10 legs, input swap confirmed, advanced past two landmarks in 40 s,
    cancelled by `A` with the player's turn immediately active.
  - Egg: collected from 18 m out and 10 m above.
- `node tools/flytest.mjs` — handling levels unchanged by the sign fix:
  `A` → heading +0.37 rad / roll +0.35; `D` → heading -0.18 / roll -0.32.
  `W` dive, `S` climb, sprint and release figures unchanged.

The atlas was verified through canvas pixels, the paused clock and a real mouse
click, not a visual screenshot pass. `tools/worldtest.mjs` writes its reference
frames to `shots/`.

## Known rough edges / decisions left alone

- **Pitch mapping is inverted for arcade players**: `W` dives, `S` climbs. The
  HUD and README say so, but most players expect the opposite. This was
  deliberately not changed (the user selected only the bank fix).
- **The autopilot reclaims control quickly**: `manualBlend` releases in ~0.3 s.
  Letting go to look around turns the animal off course; in testing it swung 86°
  in 8 s. Also deliberately left alone.
- **Turns bleed energy**: a sustained bank drops speed from ~16.4 to ~11.4 m/s.
  Turns feel heavy at cruise.
- **No mouse/touch steering** — keyboard intent only.
- **Atlas raster is a one-off hitch** on its first open (560×560 height/biome
  samples) behind a “Surveying the continent…” note. It is cached afterwards.
- **Tour pace is scenic**: ~11–13 m/s, roughly six to seven minutes per loop. It
  can arrive high above a target when crossing a valley toward higher ground
  (the altitude target uses the taller of the two), then swoops down.
- **Atlas labels can crowd** where two charted landmarks sit close together;
  layout is drawn at 11 px monospace with no collision avoidance.
- **Repository** — initialised on `main` with a single initial commit.
  `node_modules/`, `dist/` and the generated debug captures in `shots/` are
  ignored; only the four images the README displays are tracked. Nothing has
  been pushed, so amend or branch freely.

## Sensible next steps

1. Make pitch follow the common arcade convention (`W` climb, `S` dive), keeping
   an opt-out flag for flight-sim feel.
2. Give the player a short course hold after releasing keys (or require a longer
   idle before the wander resumes), so looking around does not cost the heading.
3. Preserve more speed through a bank (lower induced drag or add a little thrust
   with bank) so turns stop feeling like braking.
4. Add mouse/pointer-lock steering or a gamepad mapping for finer control.
5. Add a hover legend to the atlas and collision-avoid place-name offsets.
