# Grass Path 2, bounded dev-only trial, rejected

Trusted local continuation: `e1414e105086de6d7e094513fc1a4266758c6fbc`.
No canonical remote or fetch. Original Forest Floor evidence is retained.

Exactly two official Poly Haven CC0 candidates were inspected from original
previews and 1K diffuse maps: Grass Path 2 and Grass Path 3, both by Rob Tuytel.
Neither has enough green coverage. Path 2 has more visible tufts and received
the best bounded actual-game trial; Path 3 was rejected at preview. No third
candidate, recolouring, displacement, placement, light or camera change.

`?groundMaterial=grass-path-2` selects original 1K JPEG diffuse, OpenGL normal
and packed AO/roughness/metal channels. Author physical scale is 1 m.
The existing shader and 4 m/12 m root blend are unchanged. Default is OFF;
the historical `forest-floor` selector keeps its old asset and 2.1 m scale.
Both optional paths and acquired images remain excluded from production.

## Exact reproduction, headless port 5233

```sh
cd /Users/liu/Code/wingsoffire-cg-ground18-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5233 --strictPort
```

In another shell, with a new absolute evidence directory:

```sh
OUT=/absolute/evidence
GROUND_PORT=5233 GROUND_SELECTOR=grass-path-2 node tools/ground-blend-trial.mjs "$OUT/verified"
GROUND_PORT=5233 GROUND_ASSET=grass_path_2 node tools/ground-blend-lifecycle.mjs "$OUT/lifecycle"
GROUND_PORT=5233 GROUND_ASSET=grass_path_2 node tools/ground-blend-pixels.mjs "$OUT/pixels"
# Expected exit 1: unchanged zero-outside-pixel gate FAIL7, max channel delta1.
GROUND_PORT=5233 GROUND_SELECTOR=grass-path-2 GROUND_MISSING_CONTROL=1 node tools/ground-blend-trial.mjs "$OUT/expected-failure"
# Expected exit 1: missing selector must fail 'off' !== 'loaded'.
npm run build
git diff --check
```

Actual completed evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/ground18`.
Validate that completed run with:

```sh
node tools/grass-ground-integrity.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/ground18
```

This validator requires the retained adjacent ground17 baseline and the
completed runtime/provenance records. It does not award visual acceptance.

## Pixel inspection and checks

Personally inspected both official originals/diffuses and all 21 real-game
1600×900 originals, whole/coast/base and four ordered flight frames, in
default-off, unchanged alphaHash primary, and opaque-coverage secondary.
Seven camera/time/dragon/light hashes match across modes and historical ground17.
Six of seven default-off PNGs match historical ground17 byte-for-byte.
An added whole-PNG historical check initially failed on flight2. Its difference
is confined to the top-center HUD rectangle x712–887, y21–51, not ignored or
masked for acceptance. The whole-PNG historical gate remains FAIL1/7.

Whole: tan repetitive ground island beneath sparse scans and procedural cones.
Coast: the same contrasting patch remains clearly visible behind the dragon.
Base: one-metre repeated tufts/stones read as a regular stamped pattern;
feathering does not make this lush green grass. Flight0–3: the tan island persists
through the ordered wing poses. Opaque secondary does not solve the material
mismatch. REJECT. This is not a fix to the original scene or CG acceptance.

Existing focused harnesses now take optional port/asset selectors, preserving
their old defaults and exact thresholds. Loaded, request failure, timeout,
partial failure, corrupt decode, cancel, reload, disposal, recompilation and
real WebGL loss/restore checks pass. New integrity check validates hashes,
historical baseline state/pixel results, unchanged shader body, production exclusion and
retained expected failures. Disposal/reload each have zero changed pixels.
Strict outside invariance remains FAIL7 pixels, max1, not relaxed.
Build passes with the existing chunk warning. No full suite or performance run.

Existing negatives remain: current parent-verified exact12 fold0/0 is distinct
from archived expectedFAIL392/373; wider coverage is bounded. Original
multi-trunk south-lane failure remains open, regardless of isolated passes.
Original flight membrane29/124 and endpoint26/120/26/49/26 failures remain.
Landing22m/dense3268/artpass28 and prior triangle-only no-speedup evidence are
not rerun or relabelled. Parent remains sole integrator and publisher.
