# Woodland depth 68, bounded default-OFF art trial

Trusted local continuation verified before edits:
`/Users/liu/Code/wingsoffire-cg-woodlanddepth68-20261102`,
branch `cg/woodlanddepth68-20261102`,
base `d9d2231f6848373233579f8ca30bb155b7b19c02`.
No canonical remote or Git fetch. Parent remains sole integrator/publisher.

## Source/material inspection before implementation

Read the 67 handoff and inspected its actual whole/ground renders, actual
original twig diffuse, Grass001 diffuse, Forest Floor diffuse and Grass Path 2
diffuse. Read the original author shader graph, exporter and actual GLB
material/attribute descriptors. Verified complete unchanged source geometry,
UV/alpha correspondence, original Blend and all 18 original PNG hashes.

Needle source correspondence is not incorrectly mapped: named twig diffuse,
GL normal, roughness and alpha are present, metallic factor is zero,
double-sided source material is retained. COLOR_0 is uniformly white,
including alpha, on every primitive, so there is no accidental dark vertex
color multiplier. The author graph additionally uses Value .8, noise/color
mixing and masked additive translucency. The portable source export explicitly
omits these Blender-only actors. No needle recolor, invented texture, UV edit,
normal reduction or lighting change was justified or made.

The orange is present in Forest Floor's original diffuse, not an unexplained
global lighting tint. Grass Path 2 is predominantly pale gravel and was
inspected but not trialed. Existing licensed assets are sufficient for this
extension; no new asset was acquired or represented as newly acquired.

Public research used only Tinyfish `fetch content get` for
`https://polyhaven.com/a/fir_tree_01` and `https://polyhaven.com/license`.
Official source confirms Rico Cilliers / Rob Tuytel and CC0 redistribution
including raw assets. The CLI's outdated-version notice was not acted on.
No agent/browser research, install, login, agreement gate, spend or upload.
Exact original URLs/hashes/licenses remain in the preserved public provenance;
the integrity report includes the complete ground provenance and runtime
material descriptors.

## Implementation

New **Load woodland depth 68** is separate from baseline, slice66 and clearing67.
All load OFF. Eight near native author firs, 48 existing native ferns and all
source geometry/PBR/UV/alpha remain unchanged.

- Keep the original terrain geometry/shader and collision. Extend acquired
  Grass001 at its native 1.4m scale across a 360x420m ellipse. Feather from
  normalized radius .48 to 1 rather than .72 to 1 on 136x156m.
- Keep unchanged Forest Floor maps at native 2.1m scale, but confine them to
  1–4.5m root-bed transitions instead of 2–8m beds plus a blanket background
  litter region. This is spatial material assembly, not a hue adjustment.
- Select the nearest at most 40 original coarse-tree locations in the
  68–190m annulus with z<600. Replace only those exact coarse instances with
  complete native-height author fir B LOD1, using their original x/z and yaw
  and original heightAt ground. Four maintained Three.js InstancedMesh batches
  share the original four geometry/material objects and all maps.
- No generated canopy, texture, UVs, new plants or triangle decoration. No
  world-wide erasure or forest material tint. All unrelated instances remain
  untouched. Existing near footprint masks and 40 actual replacements restore
  exactly on Hide, Dispose, context loss, cancellation and reload.

The fixed bound is 40 background trees, 4 additional batches and 10,240 bytes
of instance matrices, with no duplicate source geometry/textures. This adds
5,138,560 source triangles, total trial assembly 6,241,056 triangles. It is not
a triangle-reduction/LOD-performance claim. Native GPU/runtime cost still needs
parent assessment; headless SwiftShader establishes no GPU/FPS result.

Only `src/assettrial/canopysource64*` and new `tools/woodlanddepth68-*` change.
No controller, collision, camera, lighting, time, asset bytes, primary,
annotated1.0 or production entry changes. Ports5175/5178/5338/5339 untouched.

## Original rendered evidence and inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/woodlanddepth68`.
Original uncropped 1600x900 PNGs, SHA256, UTC and exact state are retained.
Wrapper started 2026-11-01 14:11:24.319Z; first actual candidate PNG was saved
14:14:02.862Z, **2m38.543s** after start. Task label is 20261102; environment
UTC reads 20261101. Existing per-suite eight-minute stale watchdogs are retained.

Individually inspected first current whole plus all six matched current
whole/ground/crown originals:

- Whole: warm hero, rocks and camera remain identical. Near trees unchanged;
  source firs now continue behind them. Large orange litter coverage contracts
  to smaller root beds, leaving a continuous grassy approach.
- Ground: original grass detail persists across foreground and middle ground;
  orange litter no longer blankets the connected rear bed. Far mint trees
  remain outside the selected replacement budget.
- Crown: original central author needles and source silhouette stay intact;
  selected mint trees behind the crown become genuine source firs, not tinted
  coarse geometry. Dark/noisy needles remain a limitation.
- The initial matched boundary pair is dominated by the preserved large rocks.
  Both originals were inspected and retained, not cropped or substituted.
  A separate `boundary/ground-boundary-*` pair targets the old clearing edge
  exposing the grass edge in the right foreground beside the preserved rocks.
  Inspection of both originals shows acquired grass reaching across the former
  green fade-out in that foreground, with source firs replacing the selected
  middle-distance mint trees. Rocks and far unselected scenery remain intact.

The fixed game-only analysis region `(0,0,1200,740)`, threshold >3/255, changes
216917 pixels whole, 118648 ground, 87619 crown, 102914 rock-obstructed boundary,
and 377285 supplementary ground boundary. These are differences, not quality
scores or acceptance gates.

No CG self-award, production/release acceptance or headless GPU/FPS claim.
Far unmasked mint trees, smooth hero versus source foliage and dark portable
needles remain. Original strictoutside7max1, membrane and dense244 occlusion
negatives remain OPEN. Current exact12phase fold0/0 remains distinct from
historical392/373 expectedFAIL. No gate is weakened or reclassified.

## Validation

- Existing behavior/lifecycle **18/18**, source detail/overlap **5/5** and
  actual late model-decode cancellation/deadline **2/2** pass, with original
  assertions unchanged.
- New current/default-OFF/matched rendering/shared-source/lifecycle suite
  **21/21** passes. All **37** owned resources, including four instance
  attribute owners, dispose exactly once. All seven actual explicit decoded
  alpha/grass/litter maps dispose once. Near eight twig meshes plus one shared
  instanced twig retain exact source-alpha/depth ownership.
- New candidate ground failures **5/5** pass: actual held decoded map after
  cancellation, 5002.3ms timeout, partial404, corrupt decode and held fetch.
  No late attachment, masks or collision changes.
- Additional matched old-edge and exact masking suite **2/2** passes: all
  **59** masked indices are either the preserved 19 near footprint indices or
  the 40 actual replacements; repeat show is exact and unrelated indices stay
  unchanged. Original terrain/collision stay unchanged, **340933** triangles.
- Production build passes with the existing >500kB chunk warning. Source
  correspondence/hash proof, syntax and diff-whitespace checks pass.
- Initial added movement capture failed at Chrome's 180s screenshot protocol
  deadline after queuing the predecessor's 24 complete software-rendered
  advances. Failed `play/` originals/report/log are retained. Retry preserves
  all 24 advances, every real render and every original behavior assertion,
  but drains each actual render with WebGL finish before queuing the next.
  This is capture queue control, not skipped rendering or a changed 5s asset
  deadline. No GPU/FPS conclusion follows from either run.
- Retry trusted-input checks **3/3** pass. Individually inspected its original
  before-turn, after-turn/movement and paused ground PNGs. All 24 real rendered
  advances complete; simulation advances exactly two seconds, heading changes
  from 3.14159 to 3.47008 and hero moves from `[38,19.84,603.83]` to
  `[35.41,30.53,580.19]`. Existing camera follows the genuine turn; no camera
  code changes. Pause freezes simulation and inspection restores paused state.
- Final integrity passes: **56 focused checks** plus source/hash proof,
  all **14** original new captures verified at1600x900 with recorded SHA256,
  ground bytes/provenance intact, source vertex/PBR actor audit, protected
  tracked files unchanged and trial excluded from production. All 14 originals
  were actually inspected. Failed first movement report remains separate.
- Owned listener CHILD **98120**, parent98113, was re-proven by TCP, exact
  command and trusted cwd immediately before SIGTERM. Only that child was
  signaled. Subsequent lsof returned1 with no listener on5341.
  `listener-shutdown.json` preserves proof and closure, including unrelated
  existing Time Machine SMB stat warnings. No other listener was touched.

## Reproduction

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5341 --strictPort
node tools/woodlanddepth68-trial.mjs "$OUT/candidate"
node tools/woodlanddepth68-boundary.mjs "$OUT/boundary"
node tools/woodlanddepth68-existing.mjs "$OUT/baseline-checks" checks
node tools/woodlanddepth68-existing.mjs "$OUT/baseline-detail" detail
node tools/woodlanddepth68-existing.mjs "$OUT/baseline-late" late-decode
node tools/woodlanddepth68-existing.mjs "$OUT/failures" failures
node tools/woodlanddepth68-existing.mjs "$OUT/play-retry" play
node tools/canopycoherence65-source.mjs "$OUT"
npm run build
python3 tools/woodlanddepth68-pixels.py "$OUT"
node tools/woodlanddepth68-integrity.mjs "$OUT"
git diff --check
```

Collector-owned result.md/progress.jsonl/exit and wrapper exit.json are never
written by these tools. Only owned listener CHILD may be stopped after fresh
PID/command/cwd proof and subsequent verified port closure.
