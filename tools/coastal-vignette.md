# One coast vignette, default-off, visually rejected

Three standalone ground choices failed the same premise: each remained an
isolated carpet within mixed vegetation. **Remove the ground-only assignment.**
This bounded attempt is a composition check, not another texture, boundary,
tint, decimation or forest-repetition trial.

Trusted local base `b872ef708af2c53f8451c15d8348e7cf4acc8172`,
branch `cg/biome20-20261101`. No remote exists or was used.

`?composition=grass-jacaranda` is explicit, development-only and default-off.
It uses one complete acquired Jacaranda authored LOD1 at native scale1,
original author alpha with maintained alphaHash, acquired green Grass001
through the unchanged maintained terrain blend, and the already-present
acquired coast rocks. One existing cluster, tree root `(26,588)`.
No new rock copy, asset acquisition or supplier geometry/material edit.
Release forest matrices, colors, count and visibility stay exact.
Existing rocks, cameras, lights, dragon, terrain geometry and global collision
implementation stay untouched. The added exact rendered trunk is registered
with the existing collision factory; no crown/footprint proxy.

The full composition falls back if either optional asset fails. Disposal,
removal during load, reload and real WebGL loss restore the original terrain
and collision index. Existing earlier trial selectors remain available as
archived rejected experiments. The new selector takes precedence over them.

## Reproduce, headless, port5237 only

```sh
cd /Users/liu/Code/wingsoffire-cg-biome20-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5237 --strictPort
# In a second shell, use a fresh absolute output root:
OUT=/absolute/new/evidence
node tools/coastal-vignette-trial.mjs "$OUT/verified"
VIGNETTE_MUTATION=clear-forest node tools/coastal-vignette-trial.mjs "$OUT/negative"
# Expected exit1: reproduces previous registration clearing release trees.
GROUND_PORT=5237 GROUND_ASSET=grass001 node tools/ground-blend-pixels.mjs "$OUT/pixels"
# Expected exit1: retained strict outside-pixel gate FAIL7/max1, threshold0.
npm run build
node tools/coastal-vignette-integrity.mjs "$OUT"
git diff --check
```

The new actual-game check captures14 original1600×900 PNGs: baseline/candidate
whole, coast, treebase and ordered flight0–3. Seven camera/time/dragon/light
records match exactly. No proxy/studio or native GUI. Eight-minute stale and
twenty-minute total watchdogs are built into the harness.

Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/biome20`.
All14 originals were personally inspected. Whole/coast retain a conspicuous
faceted conifer in front of the sparse authored crown; the tree has readable
trunk branches but the surrounding forest speaks a different visual language.
Base still reads as dark flat ground, with little visible grass relief.
Ordered flight preserves this mismatch beside the large scanned rock. This
one same-place attempt is **REJECTED**. Do not remove blockers, repeat trees,
claim a cost win, or grant CG acceptance.

All assets remain licensed CC0. The integrity tool checks original provenance
hashes for Grass001, authored LOD1, original alpha, nine Jacaranda PBR images
and the acquired coast rock bundle. No asset bytes changed.

Current parent-verified exact12phase fold0/0 remains distinct from archived
historical expectedFAIL392/373. Broader folds are bounded. Original multi-trunk
south-lane failures remain open; isolated trunk ownership does not close them.
Parent landing22m/dense3268/artpass28/build PASS, flight29/124blocked FAIL,
triangle-only no-speedup evidence and grass19 strict7/max1 remain retained.
No native GPU benchmark, full suite, forest repetition or publication.
Parent alone integrates and publishes.
