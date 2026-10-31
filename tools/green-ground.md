# Green living turf, bounded dev-only trial, rejected

Trusted local base: `af6f6b9c25e5dcc3cc84bdb15ad693267cb34343`.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/grass19`.
No canonical remote, network Git operation, dependency or configuration change.

Inspected exactly three official original previews before full acquisition:
ambientCG Grass001, Grass004, and Poly Haven Aerial Grass Rock. Grass001 is
predominantly green short living turf. Grass004 has more yellow/olive speckling;
Aerial Grass Rock has broad gray stone and is not turf. Earlier nonexistent
Poly Haven page lookups returned404, not additional inspected previews.
Only Grass001's complete free CC0 1K-JPG ZIP was acquired.

Official source: https://ambientcg.com/view?id=Grass001.
License: https://docs.ambientcg.com/license/ (CC0-1.0).
Physical tile: approximately1.4m ×1.4m, publisher identifies procedural creation.
`public/ground-trial/grass001/provenance.json` contains exact archive/member,
runtime image hashes, formats, sizes and conversion details. Diffuse and OpenGL
normal JPEGs are unchanged original bytes. ARM PNG losslessly packs decoded
original AO/roughness and dielectric metalness0. Original diffuse is not tinted.
The complete ZIP, including unused displacement/DX normal/native materials,
remains in task evidence. No displacement or geometry changes.

`?groundMaterial=grass001` is defaultOFF and development-only. Existing
forest-floor and grass-path-2 paths remain. Shader body, root positions,
4m/12m radii, maintained terrain geometry, collision and all cameras are exact.
Production excludes all three optional material paths and acquired images.

## Exact reproduction, HEADLESS, assigned port5235 only

```sh
cd /Users/liu/Code/wingsoffire-cg-grass19-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5235 --strictPort
```

In another shell, use a new absolute output directory:

```sh
OUT=/absolute/evidence
GROUND_PORT=5235 GROUND_SELECTOR=grass001 node tools/ground-blend-trial.mjs "$OUT/verified"
GROUND_PORT=5235 GROUND_ASSET=grass001 node tools/ground-blend-lifecycle.mjs "$OUT/lifecycle"
GROUND_PORT=5235 GROUND_ASSET=grass001 node tools/ground-blend-pixels.mjs "$OUT/pixels"
# Expected exit1: strict outside-region zero-pixel gate remains FAIL7/max1.
GROUND_PORT=5235 GROUND_SELECTOR=grass001 GROUND_MISSING_CONTROL=1 node tools/ground-blend-trial.mjs "$OUT/expected-failure"
# Expected exit1: missing selector yields 'off' !== 'loaded'.
npm run build
git diff --check
```

Validate the completed evidence (requires its retained adjacent ground18):

```sh
node tools/green-ground-integrity.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/grass19
```

Existing actual-game harness:21 originals, seven1600×900 matched camera/time/
dragon/light states, defaultOFF vs unchanged alphaHash primary vs opaque
secondary. Personally inspected all21 original images, ordered flight0–3,
three official previews and original diffuse. Whole/coast: tan island is gone,
but dark green pooling remains under the sparse crown. Base: almost no readable
blade relief at this camera/physical scale, still a flat carpet against scanned
trunks/rocks and procedural cones. Ordered flight retains that mismatch.
Opaque secondary does not make this convincing turf. **REJECT**, no CG award.
No boundary/shader tuning, tint, repeated forest placement or performance claim.

Loaded, abort, timeout, cancellation, partial/decode failure, reload,
double-disposal, shader recompilation and actual WebGL loss/restore pass.
Dispose/reload each change0pixels. Pixel change at the trial area:320008.
Strict outside-region gate still FAIL7pixels/max1; zero threshold unchanged.
Six of seven historical defaultOFF originals match ground18 byte-for-byte;
flight2 differs only within x712–887/y21–51 HUD. Historical whole-PNG gate
remains FAIL1/7, without masking or tolerance.

Build passes with its existing chunk warning. New provenance/integrity check
passes, verifies241 previously tracked files outside the three adapter changes,
source/image hashes, all21 image dimensions/state pairs, archived gates,
main/tag1.0 preservation and production exclusion. Its first implementation
hit ENOBUFS while buffering a huge archived tree binary; replaced that comparison
with bounded Git changed-path validation, then passed. Runtime tests unchanged
apart from lifecycle's new asset cache-key selection. No full suite/native GUI.

Current parent-verified exact12phase fold0/0 is not historical expectedFAIL
392/373. Broader folds remain bounded. Original multi-trunk south-lane failure,
flight29/124 and endpoint26/120/26/49/26 remain open. Landing22m/dense3268/
artpass28 and triangle-only no-speedup evidence are not rerun or relabelled.
Parent alone integrates/publishes.

Concrete alternative: keep the default terrain; assess a coherent authored
ground-and-vegetation scene at the existing game camera before any forest
repetition. A small green PBR patch alone does not solve the visual mismatch.
