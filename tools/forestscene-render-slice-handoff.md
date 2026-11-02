# Actual render-species slice, not viewport proxies

This extends the existing default-OFF **non-game static** runtime. No107/game/collision owner changes, no new research/download/dependencies, no individual-rock tuning. No CG acceptance or completed Cycles forest-port claim.

## Exact source mapping and export

Already-local source: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0738/B/source/polyhaven_pine_fir_forest.blend`. Official collection https://polyhaven.com/collections/pine_forest ; author project Rob (insiderrr), https://blenderartists.org/t/fir-and-pine-forest/1463567 ; component artists as published by Poly Haven. Redistribution permitted CC0: https://polyhaven.com/license .

Source `Information` explicitly says render swaps viewport proxies for actual high-detail assets. `render-source-map.json` captures Geometry Nodes/collection references. Examples:

- `NodeGroup.006`: `fir_proxy_large` → `fir_trees_l`.
- `NodeGroup.007`: `pine_proxy_large` → `pine_trees`.
- `NodeGroup.032/.033`: medium fir/pine proxies → `fir_trees_m`/`pine`.
- `NodeGroup.034/.035`: small proxies → native small-sapling collections.
- `NodeGroup.005`: fern proxies → native fern_lod0/lod1.
- Source groups likewise map moss and grass to render collections.

`tools/forestscene-render-slice.py` changes **only geometry-selector switches** to the source render branch in memory. Numeric viewport density switches remain unchanged, preserving original authored points. It matches render instances to original near-camera16-element matrices, then assigns the original matrices exactly. No new placement, proxy mesh export or rock substitution.

Selection:22m from source camera, per-family caps and9M logical-triangle budget. **463source instances**:200cover,128fern,96moss,19grass,7medium trees,10small trees,3large trees;45shared render meshes;8,999,501logical triangles. Budget excludes expensive candidates (e.g native pine_04 has6,689,675triangles); exact skipped candidates are recorded, not passed off as complete coverage.

Safe installed Blender5.2.3, factory startup, disabled autoexecution. Images uniformly limited to2048 in derivative only. Original source/archive/textures/old210MBdiagnostic were not saved or overwritten.

New local artifact (outside Git):

- `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0838/B/authored-render-slice.glb`
- **299,426,136bytes**, SHA256 **648738cfef0dc0c309eea23b071e87a0f46cb9b97dae1a6872055b784c9d6d49**.
- `render-slice-provenance.json`: every original matrix, render/proxy source name, material, family, triangle count and selector mapping; max matrix delta **0**.
- `slice-integrity.json`: hash verified,463glTFnodes,45glTFmeshes,12materials/23embeddedimages; all original matrices exact and all render names non-proxy.

Initial export had1.9e-6 matrix drift. It was tightened to assign original matrices exactly and re-exported before proof. Initial path typo/unsupported modifier-IDProperties failures remain in mapping logs; Blender exit0 was never treated as successful artifact production.

## Runtime replay

```sh
node tools/forestscene-serve.mjs \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0738/B/pine-forest-scene.glb \
  5351 \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0808/B/authored-proxy-subset.glb \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0838/B/authored-render-slice.glb
```

Open `/src/assettrial/forestscene-runtime.html`. Load original base, explicitly exclude its unsupported fog-volume mesh, then **Load bounded actual render species**. The legacy proxy-study route remains preserved but is not used for this proof. Neither file loads by default.

`forestscene-render-layer.js` groups identical exported geometry/materials into **57 THREE.InstancedMesh owners**, retaining490primitive instances from463source objects (multi-material primitives differ from source-object counts). It preserves exported world matrices and source materials. No animation, physics, terrain owner or collision registration. Instance buffers, shared geometry/material/texture and ImageBitmaps are disposed explicitly.

## Original image proof and limitations

Evidence root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0838/B`.

`render/ground-render-before.png`/`ground-render-after.png`, corresponding `orbit-*` and `above-*`: six actual1600×900 original canvas PNGs. Report asserts **exact camera position/target/FOV, baseline lights, warm-dragon position and1/120s time, fog-exclusion state** across each pair. No before state was synthesized. Baseline lights/sRGB/NoToneMapping are unchanged from the previous runtime.

I reviewed all six originals. Ground gains real ferns at right; orbit/above expose the bounded native groundcover/sapling/tree placements. Large trees still look sparse/bare, coverage is limited, and brown stretched ground/flat pale water remain. The dragon is still a static airborne sample, not grounded collision-safe flight. This is **not a faithful complete source render**, not high-quality forest acceptance, and not CG. Source-material alpha/translucency/complex Cycles equivalence and full canopy coverage remain unproven.

## Checks and costs

- Existing runtime harness extended with `--render-quality`: **11PASS**,0pageerrors/consoleerrors. Includes three matched original pairs, exact source-matrix/provenance checks, shared instancing, layer/base hide-show and disposal.
- Existing lifecycle harness extended with `--render-quality`: **12PASS**,0pageerrors. Base HTTP/decode/timeout/context recovery plus render-layer HTTP/decode fallback, pending cancellation, actual299MB parse cancellation, full real layer disposal to **0geometry/0texture** baseline and terminal destroy.
- Resource release in visual proof:198geometries,46materials,81textures,67ImageBitmaps,57instanced owners; hidden retained dragon owns56geometries/1texture until terminal destroy, not labelled a zero-resource scene baseline.
- Whole base+slice:199mesh owners/632primitive instances,198shared geometries/46materials/81textures,12,201,642logical triangles. Geometry arrays333,970,142bytes. Texture pixels194,416,640; estimatedRGBA8+mip1,036,888,747bytes, **not measured GPU usage**. One measured render165draws/18,191,090drawn triangles (transparent double passes can exceed logical triangles). Heavy resource costs are not a native-performance pass.
- Existing production build PASS618ms, existing >500kBchunk warning retained. Assets and sample remain dev-only, not deployment entries.

First source-mapping artifact133.209s, progress84.810s, both before240s. Full source rendering occurred later; no claim that matched final views were ready by240s.

NativeGPU unknown/SwiftShader only. Prior CPUstrictFAILED, continuousFullRig/strictOutsideOPEN, Argon/GLM402 failures remain. Parent sole integrator, Bsole browser after current0838 release;5175/5178 untouched. Wrapper owns exit.json; enabled collector owns delivery.
