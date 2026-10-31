# One bounded authored ground trial, rejected

Authorized local base: `344ca46d06a3c9838fce3c57f5ba087db3c81795`.
Development-only selector: `groundMaterial=forest-floor`, default OFF.
No remote, package installation or runtime third-party hotlink is needed.

Poly Haven **Forest Floor**, author **eye-candy.xyz**, is free CC0:
https://polyhaven.com/a/forest_floor
https://polyhaven.com/license
https://creativecommons.org/publicdomain/zero/1.0/

`public/ground-trial/forest_floor/provenance.json` records exact official
download URLs, upstream verified MD5s, local SHA256s and channels.
Three local 1024×1024 JPEGs contain sRGB diffuse, linear OpenGL normal,
and linear packed R=AO/G=roughness/B=metalness. Displacement is deliberately
unused. One author tile is 2.1 m wide. No geometry displacement occurs.

The acquired environment board was inspected first; existing acquired rock
materials were not a coherent forest-floor set. The existing terrain has
**no UV attribute**, so there was no existing terrain UV contract to reuse.
This trial temporarily adds x/2.1, -z/2.1 UVs and material groups selecting
existing triangle centroids within 25 m of (26,588). It never moves,
duplicates, reorders or removes a vertex or triangle. Standard Three
MeshStandardMaterial/TextureLoader do shading/loading, with bounded abortable
fetch transport like the existing vegetation facility. Removal cancels,
failure restores the original material, decoded late textures are released,
and dispose is idempotent. All original attributes/groups are restored.
Before removing temporary UVs, geometry disposal releases their uploaded GPU
buffer; Three re-uploads unchanged original arrays on the next draw.
The production build excludes this development module and trial public assets.

## Reproduce, headless 5230 only

```sh
cd /Users/liu/Code/wingsoffire-cg-ground16-20261031
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5230 --strictPort
```

In a second shell, use unused absolute output paths:

```sh
cd /Users/liu/Code/wingsoffire-cg-ground16-20261031
node tools/ground-material-trial.mjs /absolute/evidence/root/final
node tools/ground-material-lifecycle.mjs /absolute/evidence/root/lifecycle
GROUND_MISSING_CONTROL=1 node tools/ground-material-trial.mjs /absolute/evidence/root/expected-failure
node tools/ground-material-integrity.mjs /absolute/evidence/root
node tools/coastal-material-test.mjs
npm run build
git diff --check
```

The missing-selector control must fail at the actual loaded-material check.
Captures retain original author alphaHash. `opaque-secondary` is explicitly
secondary corrected coverage context, not an accepted replacement.
All seven paired camera/time/dragon/light state hashes must match, with original
1600×900 PNGs: whole, coast, treebase and ordered flight-0 through flight-3.
Geometry byte hashes, placements, collision triangle count and sampled heights
must match. Lifecycle exercises actual abort, 5 s timeout, removal during load,
partial failure, corrupt decode, reload and exactly-once disposal.

**Reject visually, do not tune or repeat a forest.** The authored detail breaks
up flat green locally but the orange leaf litter, repeated tile and hard,
triangle-aligned boundary form an obvious pasted patch. Scanned stone,
procedural cones and noisy crown remain incoherent. Bounded GPU cost was
deliberately not measured because visual viability failed first. No speedup,
full CG acceptance, sustained FPS or collision/penetration inference is claimed.

Retain Parent2038 CURRENT exact12 fold0/0; historical392/373 is archived
expectedFAIL, not a current failure. Broader coverage remains bounded.
Original south-lane multi-trunk failures remain failures, not closed by isolated
tree passes. Parent2108 landing22m, dense3268/artpass28/build PASS and exact
flight membrane29/124blocked FAIL remain. Parent2338 anticipationV3 original
sequence and earlier rest/takeoff gates remain FAIL; its 26/124 flight subset
does not close them. All thresholds and those original tests are untouched.
