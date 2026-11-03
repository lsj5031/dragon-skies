# Mature authored grove, default-OFF game trial

The isolated inspection page adds **Load mature authored grove (OFF until shown)**.
It calls `__canopy64.load({nativeBank:true,nativeGrove:true,timeoutMs:100000})`;
`trial.show(true)` activates one reversible terrain/render/collision owner.
The normal game and original eight-meter native-bank mode stay unchanged by default.

## Source and footprint

The existing CC0 Poly Haven **Pine Forest**, Rob (insiderrr) and published component
artists, is the only source. License: https://polyhaven.com/license.
Collection: https://polyhaven.com/collections/pine_forest.

The preserved `parent-20261103-1308/B/authored-grove.glb` is879,952,548bytes,
SHA256 `31b0e2ff743e9aa4c087e20abb76d53777a6b07be52c76b8fd5f0531b32c1e3a`.
Its adjacent `grove-provenance.json` records the original archive hash, species,
occupied matrices, logical triangles, texture derivative and author.
No asset is copied into Git or production public files.
`tools/forestscene-grove-export.py` reproduces the derivative from the original
Blender scene without saving or executing source scripts. It changes only the
viewport/render geometry selector, not procedural density or placements.
It deduplicates identical occupied species/matrices and limits derivative images
to2048pixels. Original meshes, scale, rotations and occupied transforms remain.

The18m core centered at game `[23,588]` includes1,670original actors:
1mature `pine_04`,23medium trees,31small trees and1,615ground actors.
The mature pine alone has6,689,675triangles; the derivative has41,814,632logical
triangles across52shared species. Understory uses39instanced draw owners;
ordinary tree meshes share source buffers and keep exact wood collision.
`pine_trunk_04` joins the existing wood materials. Foliage stays passable.
There is no grove water, transmission target or six-face reflection allocation.

The same joined terrain supplies visible ground and the collision envelope.
The36m core and4m conforming ring occupy the44m outer square
`x=[1,45],z=[566,610]`. Scanned-rock geometry is subtracted only inside that
prism; exterior faces remain, with no fabricated solid caps. A widened cut
exposed T-junctions at the exterior half-plane corner extensions. Retained
triangle edges now include every introduced cut point with original interpolated
attributes. Existing12terrain checks plus2expanded-footprint checks pass.
Hide/dispose restores the original geometry/material, collision descriptors,
forest matrices and retired object visibility.

## Lifecycle regression diagnosis

Evidence: `parent-20261103-1408/B`, including the untouched failing run,
`geometry-diagnosis.json`, and repaired `fixed-game/checks.json`.

The original whole view has243cached geometries. The mandatory original near
view, still before any native load, uploads one additional original geometry.
Both the independent parent run and local instrumented run show
`243 → 244 → native320 → disposed244`, textures `10 → 36 → 10`.
The retained geometry was explicitly identified as an original3258-vertex,
nonindexed BufferGeometry in the original `rocks` group
(`Scene#9/rocks#45/Group#58/Mesh#66`), GPU-registered during the baseline phase. All76
GPU geometries registered during native activation are released.
The earlier empty `newlyCachedOriginalGeometries` result was measured after the
near view, so it could not diagnose the earlier whole-to-near allocation.

The regression incorrectly compared disposal against the earlier whole-view
snapshot. Its lifecycle baseline now sits immediately before native load, after
the two required original captures. No extra warmup, count tolerance, original
geometry disposal or runtime resource exemption is added. Exact geometry/texture
count equality remains. The test also compares the exact GPU geometry UUID set,
audits registration/release/disposal stacks, and injects a real one-geometry GPU
leak to prove that the same exact assertion fails, then cleans up that control.
It would be incorrect for the grove owner to dispose a borrowed original mesh.

## Reproduce

Start `tools/forestscene-serve.mjs` with absolute arguments in this order:
base GLB,5351,proxy GLB,render-slice GLB,pine-mask PNG,grove GLB.
The grove provenance must be beside `authored-grove.glb`.
Run `node tools/nativebank-grove-game-checks.mjs /absolute/evidence/fixed-game`.
The test owns one browser,230s soft deadline and239s hard close. It captures
1600×900whole/near originals with exact camera/projection/time/complete dragon
rig/lights/environment/exposure parity, actual wood/foliage queries, three
ordered real S-key route frames, repeated disposal and the negative control.
Stop the owned5351server afterward. Do not reuse someone else's browser.

CPU checks: `tools/nativebank-terrain-checks.mjs`; and
`tools/nativebank-tree-checks.mjs SLICE_GLB BASE_GLB PROVENANCE_JSON OUTPUT_JSON`
for both the original slice and the mature grove. These extend existing tests,
not replacements for CPUstrict or continuous full-rig verification.

## Limits

CG remains **rejected**: mature organic variation is present, but rectangular
brown/green ground boundaries, sparse dark crowns and mixed low-poly/scanned
styles remain. No tint/translucency loop was added. Route clearance is sampled
body-sphere evidence while climbing, not landing or continuous full-rig proof.
CPUstrict remains inherited failed; strict-outside/full-rig remain open.
SwiftShader evidence is not native-GPU performance or memory validation.
The runtime reports about814MBofgeometryarrays and39owned source textures,
not a GPU-byte measurement. Quality was not constrained by the old9M budget.
The primary mature asset loaded successfully, so no resource-blocked fallback
or redundant source export was needed.

1408 verification: all6browser checks PASS in140.299s, load4.147s. Exactly244
GPU geometry UUIDs and244geometry/10texture objects return after disposal;
439/439owned resources released,67bitmaps closed. The real injected leak raises
the count to245, fails the exact assertion, and its disposal returns244.
Mature-source11CPU, original-source11CPU and14terrain checks PASS; build PASS.
Whole-view renderer draw counter is45,423,114triangles/516calls; near view
33,909,022triangles/437calls. These are renderer counters, not native-GPU timing.
Zero page errors and shader failures; two inherited boot404console messages
remain, as in the independent parent run.

After this coherent unit, the concrete integration decision is the authorized
source-author environmental footprint: retain the original terrain/vegetation
composition as a whole regional unit rather than expanding isolated brown
rectangles or altering individual crowns. A larger replacement needs explicit
footprint authorization and the same outside-surface/atomic restoration proof.
No such expansion or speculative remodel is included here.
