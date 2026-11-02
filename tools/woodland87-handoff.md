# Woodland87, rejected complete-asset comparison

Opt-in entry: `/src/assettrial/canopysource64.html`, **Load complete Tree Small02 trial87**, then Show. No asset is requested by default.

This is not an aesthetic or release acceptance. The failed premise was retaining the mismatched Island Tree while tuning its foliage. One additional actor was reassigned; the208 baseline trees,240 ferns and79 ground are retained.

Tree Small02 by Rico Cilliers, Poly Haven, CC0:
- https://polyhaven.com/a/tree_small_02
- https://polyhaven.com/license

Original supplier glTF geometry, materials, normals, UVs and samplers are retained. Source leaf alpha is restored losslessly into diffuse RGBA, using the existing hashed-coverage rendering path. No custom decimation, shader change, ground disk, ring, root warp, extra burial, grass removal or scene-light change. Native-scale tree at14/607,yaw1.1 uses the existing2cm mounting convention.

## Costs and verdict

2,062,487 triangles:28,293 trunk,94,814 branches,1,939,380 leaves. GLB101,449,312 bytes, SHA256 `352322cfe7d73a024e8b121848a7e974697a47a6dac89ff6e0742ba9912d4184`. Geometry95,102,322 GPU attribute/index bytes, two unused source-padding bytes in95,102,324-byte source buffer. +917,668 triangles and+49,607,648 geometry bytes versus85. Nine1k texture maps, approximately36MiB RGBA8 base/48MiB with mips, estimate only.

Matched whole/forest, contact, detail and root-closeup captures show no pale circular scan foot, but abrupt unrooted trunk end and continuing fine speckled canopy. Rooted-ground requirement FAIL. Higher cost is not a visual success. Do not conceal the root end with another patch.

Rejected sources: existing Grass001/Forest Floor and official Forest Ground04 are repeating surfaces without finite authored soil/grass boundary; Root Cluster01 is a bank, not a replacement crown; Jacaranda's24.2m width and1.845M-triangle authored LOD1 do not fit the small-tree role. Tree Small02 lacks integrated rooted ground, as actual closeups demonstrate. This is the concrete bounded trial rather than another research list.

## Collision and verification

Reuse86's immutable-index lifecycle owner with an explicit checked material name.87 registers only the exact rendered trunk,28,293 triangles, on the same collision object retained by flight/camera. Thin foliage/fine branches remain passable. Hide/dispose restores the exact original descriptors; no global solver edit. Existing86 lifecycle12PASS and adapted87 lifecycle12PASS, including404, decode,5003ms timeout,cancel,context loss and no duplicate show.

Captures: `woodland87-capture.mjs OUTPUT` and `--root`,12 original1600x900 PNGs,8 same-state gates. Collision counts intentionally differ:85=340933,86=375720,87=369226. Source and capture hashes: `woodland87-integrity.py OUTPUT`.

Single production buildPASS, existing large-chunk warning. Native GPU/FPS unmeasured. Research180s and first-image400s deadlines missed; final reporting1000s also missed. Retain truthful failed receipts. Parent alone integrates/publishes/notifies.
