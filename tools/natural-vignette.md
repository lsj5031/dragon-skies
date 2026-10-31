# Natural vignette, local development study

Enable only in Vite development with `?q=high&sceneAsset=natural-vignette`.
Default and production exclude this module. No release assets, dragon, controls,
camera solver, collision algorithms or terrain geometry are changed.

This is an implementation trial, **not CG acceptance**. Groundcontext28 removes
the rejected Grass001 polygon island entirely. The original continuous terrain
keeps its exact material, geometry, UV, index and group identities while active.
Original Jacaranda authored alphaHash rendering still has dark grain and a sparse
crown. Subtraction is not a claim that the mixed scan/cone/crown scene is coherent.
No GPU, FPS, native-display or aesthetic acceptance claim is made.

## Groundcontext28 visual result

All fifteen fresh original 1600×900 pairs pass exact camera/time/state/context
matching, including wide/close/orbit and twelve actual-flight frames. Original
views/endpoints and both full flight contact sheets were personally inspected.
The hard polygon island and its shiny patch are gone. The continuous green
ground is less distracting, but the large scanned rocks, procedural conifers,
and sparse/dithered Jacaranda crown still do not read as a coherent environment.
**Insufficient for CG acceptance; keep the trial default OFF.** No further
boundary, roughness, lighting, clearing or camera tuning is attempted.
The first exact wide pair completed in 380.55 seconds, within eight minutes.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/groundcontext28`.

## Sources and transformations

All assets were already present and byte-identical to authorized local base
`142b70359cc1ec3ba25ae1b449e38abff04ab3be`.
No downloads, installation, payments, mesh edits or new texture processing.
The evidence `asset-hashes.json` lists exact SHA256 and local path
for all 42 verified source/provenance files in six existing asset directories.
All six provenance manifests declare CC0-1.0; their listed local file hashes
were verified, and the directories have no diff from the authorized base.
Existing tracked provenance records contain
the source URLs and per-file checksums.

- Poly Haven [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree),
  Rico Cilliers, guidance Rob Tuytel, CC0-1.0. Complete authored LOD1,
  native scale, original nine PBR maps and original linear alpha PNG.
  Trunk 28,744, branches 615,642, leaves 1,201,217 triangles.
  LOD1 BIN SHA256 `6af6325fb1e5c32c94d81a823e3a8cdddd16c0e0511476090c32e2a08881df9f`,
  glTF `f27aa2b51962f346f57d4903c53c58f397be652f57546dd22a6276c20ed56b67`,
  alpha `c708a7e928a2e4d26981b021a22deeefc0ebb0e467f60b53cfa636a7e24d68f7`.
  See `src/world/assets/jacaranda_tree_author_{lod1,material}/PROVENANCE.json`.
- Poly Haven [Namaqualand Boulder 02](https://polyhaven.com/a/namaqualand_boulder_02),
  Greg Zaal and Rico Cilliers, CC0-1.0. Original 97,964-triangle 2K glTF and
  original PBR materials. Three instances at uniform scales 7, 9 and 4.
  Original open scan rim sampled over the complete world-space footprint and
  buried below the unchanged rendered terrain, no ground blocks or contact disk.
  See `src/world/assets/namaqualand_boulder_02/PROVENANCE.json`.
- Poly Haven [Pine Sapling Small](https://polyhaven.com/a/pine_sapling_small),
  Rico Cilliers and Rob Tuytel, CC0-1.0. Four complete original source variants,
  existing native-scale placements. No derived low-poly version.
  See `src/world/assets/pine_sapling_small/PROVENANCE.json`.
- Removed from this trial, retained unchanged as an archived asset:
  ambientCG [Grass001](https://ambientcg.com/view?id=Grass001), CC0-1.0,
  existing acquired 1K maps. Original 1.4 m physical tile size, sRGB diffuse,
  linear GL normal and existing packed ARM. No tint or texture-boundary solver.
  Diffuse SHA256 `b9b6d61bc3b6137b868a3447eef18737896acd26d58fe2f4b83ce8c0e9d3f8ad`,
  GL normal `eef0b56db5f00a6fcb3d0e0f8463e4e141e88aa85b26527a04d617b75a4ab5d2`,
  ARM `3f3b4d4ff4dee94cc79f12041a37c6a2c9067867225c8ee4c112928cfa0d1488`.
  See `public/ground-trial/grass001/provenance.json` for packing and all hashes.

The packed ARM was compared pixel-for-pixel against the acquired source archive:
R matches AO, G matches roughness, B is zero. Mean roughness is 138.7248/255,
range 6–230. The original MaterialX uses the source roughness directly and GL
normal at scale 1. The broad golden sheen is not a channel-swizzle bug: the
existing warm lights and low-roughness pixels really produce highlights.
No roughness override, tint, exposure, bloom, lighting or alpha adjustment hides
that defect. `grass-diagnosis.json` preserves the measurements and source intent.

## Ownership and collision

The global visibility-isolation assignment is removed. All original forest,
outcrops and coast retain exact visibility, matrices, counts and colours, even
while the study is active. The study adds only five trees (one complete Jacaranda,
four original saplings), with unchanged native placements and three scan rocks.
No Grass001 fetch, terrain clone, UV generation, material array, material-group
assignment or patch radius remains in the module. There is no boundary tuning,
roughness adjustment or replacement ground surface. Tree/rock placement,
original context, collision construction and solid policy are unchanged.

The study waits for the base-world collision bake before starting vegetation's
unchanged five-second source deadline. This avoids racing initial shader/bake
work. The unchanged 15-second asset abort now has a delayed boulder-buffer test,
since ground loading no longer exists. A blocked-Grass001 test must still load
successfully with zero Grass001 requests. Dispose restores original collision
descriptors; terrain identities never change. Load failure, cancellation and
context loss release owned geometry, materials and textures. Repeated disposal
is safe.

Every nondegenerate rendered trunk, branch and boulder triangle is registered
through the existing collision factory. Alpha leaves and needle cards stay
passable, not opaque proxy solids. Retained coast remains registered. Existing
mesh geometry and instance matrices supply non-rendered ordinary-mesh nodes to
the existing collision factory, which does not interpret InstancedMesh matrices.
No new collider engine or proxy geometry is introduced. The regression
independently counts and samples every retained forest/outcrop instance,
plus all **940,318** study solid triangles. With the original coast loaded,
the observed 1,765 instances contribute 2,415,600 triangles and the full index
has 3,696,851 triangles. Contended headless startup also exposed the existing
coast loader's five-second fallback: 1,753 instances, full index 3,386,129.
Both lifecycle paths preserve the exact original state they receive. That
pre-existing fallback is not repaired here. The final capture gate rejects it
and requires loaded coast plus an exact hash of original coast/instance state.
This is not a universal flight/contact guarantee.

## Verification

Use only an owned server on port **5253**, not primary ports 5175/5178.
Both owned tools accept explicit `ORIGIN=http://127.0.0.1:5253`.

```sh
git show 142b70359cc1ec3ba25ae1b449e38abff04ab3be:src/world/natural-vignette.js > src/world/natural-vignette-before.js
ORIGIN=http://127.0.0.1:5253 node tools/natural-vignette-capture.mjs /absolute/evidence before
ORIGIN=http://127.0.0.1:5253 node tools/natural-vignette-capture.mjs /absolute/evidence candidate
ORIGIN=http://127.0.0.1:5253 node tools/natural-vignette-regression.mjs /absolute/evidence
node tools/contact-controller-regression.mjs
npm run build
git diff --check
rm src/world/natural-vignette-before.js # only the temporary source just created
```

Captures are original uncropped 1600×900 headless-browser PNGs. Both runs freeze
RAF before initialization, share time, camera, controls and dragon state, then
request actual flight advances of 0.1 seconds. The game clamps each advance to
1/12 second, so the twelve flight captures span one simulation second, not 1.2.
No synthetic replacement scene.
The before run serves an exact temporary copy of the preserved base module
beside the current module, so Vite resolves its original imports and asset URLs.
Both modules are instantiated after the same base-world initialization.
The temporary source is removed after capture; the evidence retains its bytes
and SHA. Both states use the newly framed study-only camera.
The capture helper now uses the first fresh, RAF-frozen real-game document.
Four candidate attempts with the inherited warmup/reload sequence failed the
unchanged five-second original coast deadline on reload, even when their first
documents loaded successfully. Their logs and warmup state remain in evidence.
The fresh before captures used that inherited sequence; the candidate uses the
first document. This startup difference is explicit, not a performance comparison.
Both must have loaded coast, the identical original context hash, and exactly
matching per-frame camera/time/dragon/control state; no deadline is extended.
Exact actual camera position/quaternion/FOV, time, controls and dragon state are
saved per frame. The inherited composition27 camera plan is unchanged here:

| View | Old position → target | Matched new position → target |
| --- | --- | --- |
| Wide | (1,27,628) → (24,18,588) | (-10,31,650) → (23,20,605) |
| Close | (12,15,615) → (26,17,595) | (-3,25,637) → (22,20,609) |
| Orbit | (62,27,611) → (24,18,588) | (64,31,639) → (22,20,605) |

The capture asserts projected bounds of every visible dragon vertex against
frame margins and the bottom HUD/minimap, without hiding UI or cropping images.
The flight segment starts above the authored canopy, identically in both runs.
The earlier low pass diverged in its final two frames after ten matched frames;
that full negative capture and state difference are retained in the evidence,
not trimmed or called matched. The clear-above-canopy segment is a separate
capture, not a repair of the retained membrane/contact negatives.
The regression covers load/repeat, rock HTTP failure, absent/blocked ground, decode failure,
cancel, timeout, actual WebGL context loss, exact restoration and once-only
resource disposal. Existing support-controller checks are separate from these
new tests.

The original negative gates are retained, not reclassified: current exact
12-phase fold 0/0 is distinct from historical 392/373 expected FAIL. Strict
outside threshold 7/max1 and the original membrane failure remain. Continuity21
dense244 reported original102/glade54 membrane-blocked steps, worst124/124 and
284/284, despite glade four 0/0/0/0. This trial does not repair those problems
and does not repeat their camera solver, tree clearing or boundary tuning.
