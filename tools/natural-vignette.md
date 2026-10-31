# Natural vignette, local development study

Enable only in Vite development with `?q=high&sceneAsset=natural-vignette`.
Default and production exclude this module. No release assets, dragon, controls,
camera solver, collision algorithms or terrain geometry are changed.

This is an implementation trial, **not CG acceptance**. Original Jacaranda
authored alphaHash rendering still has dark grain and a sparse crown. A
Grass001 material does not make the distant terrain detailed geometry.
No GPU, FPS, native-display or aesthetic acceptance claim is made.

## Sources and transformations

All assets were already present and byte-identical to the authorized local
`/Users/liu/Code/wingsoffire-cg-alpha13-20261031/src/world/assets/` originals.
No downloads, installation, payments, mesh edits or new texture processing.
The evidence `asset-hashes.json` lists exact SHA256, source and local path
for all 38 verified source files. Existing tracked provenance records contain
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
  See `src/world/assets/pine_sapling_small/provenance.json`.
- ambientCG [Grass001](https://ambientcg.com/view?id=Grass001), CC0-1.0,
  existing acquired 1K maps. Original 1.4 m physical tile size, sRGB diffuse,
  linear GL normal and existing packed ARM. No tint or texture-boundary solver.
  Diffuse SHA256 `b9b6d61bc3b6137b868a3447eef18737896acd26d58fe2f4b83ce8c0e9d3f8ad`,
  GL normal `eef0b56db5f00a6fcb3d0e0f8463e4e141e88aa85b26527a04d617b75a4ab5d2`,
  ARM `3f3b4d4ff4dee94cc79f12041a37c6a2c9067867225c8ee4c112928cfa0d1488`.
  See `public/ground-trial/grass001/provenance.json` for packing and all hashes.

## Ownership and collision

The trial commits its visibility, UV, material and collision changes only after
all assets load. It hides existing procedural forest/outcrops and the coast scan
only for this opt-in study, without editing matrices, instance counts or colours.
Dispose restores exact visibility, material/UV object identities and original
collision descriptors. Load failure, cancellation and context loss release owned
geometry, materials and textures. Repeated disposal is safe.

Every nondegenerate rendered trunk, branch and boulder triangle is registered
through the existing collision factory. Alpha leaves and needle cards stay
passable, not opaque proxy solids. The hidden coast scan is excluded from the
trial index. The test checks all **940,318** nondegenerate solid triangles, not
just the trunk, and actual nearest/contact resolution at 27 samples.

## Verification

Use only an owned server on port **5249**, not the primary ports.

```sh
node tools/natural-vignette-capture.mjs /absolute/evidence baseline
node tools/natural-vignette-capture.mjs /absolute/evidence candidate
node tools/natural-vignette-regression.mjs /absolute/evidence
node tools/contact-controller-regression.mjs
npm run build
git diff --check
```

Captures are original uncropped 1600×900 headless-browser PNGs. Both runs freeze
RAF before initialization, share time, camera, controls and dragon state, then
advance actual flight in 0.1-second increments. No synthetic replacement scene.
The flight segment starts above the authored canopy, identically in both runs.
The earlier low pass diverged in its final two frames after ten matched frames;
that full negative capture and state difference are retained in the evidence,
not trimmed or called matched. The clear-above-canopy segment is a separate
capture, not a repair of the retained membrane/contact negatives.
The new regression covers load/repeat, rock/ground HTTP failures, decode failure,
cancel, timeout, actual WebGL context loss, exact restoration and once-only
resource disposal. Existing support-controller checks are separate from these
new tests.

The original negative gates are retained, not reclassified: current exact
12-phase fold 0/0 is distinct from historical 392/373 expected FAIL. Strict
outside threshold 7/max1 and the original membrane failure remain. Continuity21
dense244 reported original102/glade54 membrane-blocked steps, worst124/124 and
284/284, despite glade four 0/0/0/0. This trial does not repair those problems
and does not repeat their camera solver, tree clearing or boundary tuning.
