# Continuous Forest Floor blend, dev-only and visually rejected

Trusted local base: `9de16d0c8564905a36329f439eaaa1c28144039d`.
This continuation replaces whole-triangle assignment, not terrain geometry.
The historical module, tests, failed attempts and original thresholds remain.
`tools/ground-material.md` describes the historical trial at its recorded base,
not the new selector implementation.

`?groundMaterial=forest-floor` remains development-only, default OFF.
The adapter clones the maintained MeshStandardMaterial, chains its existing
`onBeforeCompile`, and extends its explicit program cache key. It reuses
`vWPos` and the existing derivative tangent frame. Four existing mature scan
bases define nearest horizontal world distance, full author material within
4 m and smoothstep feather to the original terrain at 12 m. This is evaluated
per fragment, never per triangle. All channels share the acquired 2.1 m tile.

The diffuse is unmodified sRGB Forest Floor, not terrain-tinted or recoloured.
Linear OpenGL normal and packed R=AO/G=roughness/B=metalness blend into the
standard PBR lighting path. No UV, group, vertex, collider, placement, light,
camera, displacement or overlay changes. The original shore shader is chained,
not replaced. Production excludes the adapter and acquired trial images.

Abort, timeout, partial failure and corrupt decode preserve original terrain.
Removal and explicit disposal cancel pending work and dispose resources once.
Shader recompilation retains the hook and cache key. Real WebGL context loss
cancels the optional trial while the old context owns its resources, restores
the original material, and permits a fresh explicit trial after restoration.
It does not automatically reload on context restoration.

## Reproduce, headless port 5231 only

```sh
cd /Users/liu/Code/wingsoffire-cg-ground17-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5231 --strictPort
```

With a new absolute output root `$OUT`:

```sh
node tools/ground-blend-trial.mjs "$OUT/verified"
node tools/ground-blend-lifecycle.mjs "$OUT/lifecycle-context-fix"
node tools/ground-blend-pixels.mjs "$OUT/pixels-verified"
# Strict outside pixel gate currently FAILS, do not treat exit 1 as acceptance.
GROUND_MISSING_CONTROL=1 node tools/ground-blend-trial.mjs "$OUT/expected-failure"
# Missing selector must FAIL with 'off' !== 'loaded'.
node tools/coastal-material-test.mjs
npm run build
git diff --check
```

Evidence integrity for the original completed run, including trusted-base
historical captures, asset hashes, production exclusion and retained failures:

```sh
node tools/ground-blend-integrity.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/ground17
```

The capture harness uses real game scenes at 1600×900, unchanged author
alphaHash primary and opaque-coverage secondary. Whole/coast/base plus four
ordered flight frames have identical camera/time/dragon/light state hashes.
Terrain positions/normals/index, collision count, placements and height queries
match the default-off control. It is not a camera solver or a performance run.

## Outcome

The hard triangular edge is gone. The orange leaf-litter field still reads as
a pasted material island against flat green terrain, procedural cones and scans.
Reject this authored material for the scene; retain only the opt-in adapter.
No additional tuning, asset search, tree repetition, GPU timing or CG acceptance.

Exact framebuffer restoration after disposal and candidate reload both pass
with zero changed pixels. The extra strict outside-terrain comparison remains
FAIL: 7 of 1,440,000 pixels differ, maximum one 8-bit channel step, on the
western-cove actual-game view. The zero-difference gate is not relaxed. These
small differences are consistent with shader recompilation precision, but the
cause is not proven and pixel-exact outside invariance is not claimed.

All existing negatives remain: Parent2038 CURRENT exact12 fold0/0 is not the
historical archived392/373 expectedFAIL. Broader folds remain bounded.
Multi-trunk south-lane failures are not closed by per-tree isolated passes.
Parent2108 landing22m, dense3268/artpass28/build PASS and original flight
membrane29/124blocked FAIL remain. All five corridor endpoints remain blocked
26/120/26/49/26; no camera scoring was repeated.
