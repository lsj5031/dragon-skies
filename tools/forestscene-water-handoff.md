# Authored river material translation, default OFF

Scope: isolated `forestscene-runtime.html` only. No game integration, new placements, source edits, dependency changes, or deployment. Parent remains sole integrator.

## Source diagnosis

`tools/forestscene-water-source.py` reads the existing immutable Blender source with auto-execution disabled. Material **river_flow**, assigned to **river_water**, is procedural, not image-textured. Source IOR is 1.333; roughness 0; linked transmission, bump strength .205298, and VolumeAbsorption (.8,.8,.8), density .1. UV1/UV2 named attributes drive procedural noise/ramps. The exported river contains POSITION/NORMAL only; exported material contains metallic 0/roughness 0, but no transmission, volume absorption, or bump. The pale opaque ribbon is an export-semantics loss, not a missing water image.

## Translation and controls

Load base, exclude the unsupported fog volume, load actual render slice, then use **Enable / reference source-semantic water translation**. API `setWater(true/false)`; default OFF. Original geometry, world matrices, and original material object are retained. OFF restores the exact material identity, not a reconstruction.

`forestscene-water.js` uses existing Three MeshPhysicalMaterial facilities:

| Source meaning | Runtime mapping / limit |
|---|---|
| IOR 1.333, linked transmission | IOR 1.333, transmission 1; linked foam/base-color variation is not reproduced |
| Roughness 0 | .045 to filter undersampled reflections, an explicit approximation |
| Absorption color .8, density .1 | attenuationColor .8, attenuationDistance 10, approximate coefficient mapping |
| Procedural bump with unavailable UV1/UV2 | two world-space analytic ripple directions, fixed diagnostic time |
| Volume depth | sampled existing terrain grid, clamped .02–6m; no closed water volume |
| Shore contact | .015–.22m depth alpha fade on the original river geometry |
| Reflections | fixed 128px local cube, generated from the unchanged scene and baseline lights; PMREM, not planar reflection |

Terrain depth uses 257² cells: 64,649 cells receive original terrain vertices; 1,400 raster holes receive explicit neighbouring-height interpolation. This is not an exact underwater ray query. Probe position is recorded in `state.waterReport`. No camera, dragon pose/time, tone mapping, or light adjustment sells the effect.

## Ownership and costs

One new material; no new scene mesh/geometry. Owned depth DataTexture: 264,196 bytes. Cube RGBA16F 128² × six faces, mipmapped, approximately 1MiB color storage. PMREM has 196,608 packed pixels, approximately 1.5MiB RGBA16F. Three also creates a viewport-sized, mipmapped, multisampled transmission target. At 1600×900 its resolved RGBA16F color alone is 15.36MB including mips; multisample color/depth and driver overhead are additional, not measured native GPU allocation.

Reflection setup renders six views plus PMREM filtering. Enabled rendering adds Three's opaque-scene transmission pass and material work. It is not a flight-performance result. Inventory counts material texture properties only: shader-uniform depth maps and renderer targets need the explicit owner report and `renderer.info.memory` delta.

Dispose first restores original materials, then releases material/depth/cube/PMREM. Three retains its per-camera transmission target after material disposal; the compiled sampler texture's `renderTarget` is explicitly disposed in this isolated renderer, which has no other transmission owner. Repeated base load/enable/dispose cycles verified target reinitialization and zero texture/geometry baseline. Context restoration rebuilds the translation; full-slice recovery remains subject to the recorded lifecycle result below.

Creation is synchronous and has no additional asset fetch or async late owner. Existing base/render-layer abort, timeout, HTTP/decode fallback, and parse-cancellation checks remain. Initial allocation failure restores visibility and frees partially created resources. Turning water OFF keeps its prepared resources until scene disposal.

## Evidence and replay

Artifacts outside Git:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0908/B`.

Existing server command and immutable asset locations remain in `forestscene-render-slice-handoff.md`.

```sh
node tools/forestscene-runtime-checks.mjs OUT --render-quality --water
node tools/forestscene-lifecycle-checks.mjs OUT --render-quality --water
node tools/forestscene-water-checks.mjs OUT
npm run build
```

The full runtime regression passed 13 checks with zero page/console errors, before the final depth-grid correction. Its `water-proof/water0908-{ground,orbit,above}-render-after.png` are the water-OFF reference; `*-translated-after.png` are the initial 512-grid candidate. These intermediate originals are retained, not represented as final bytes.

Final paired originals and reports are in `water-final/`, using `water0908-final-{ground,orbit,above}-{before,after}.png`. Consult that `checks.json` for final verification, including exact projection/camera, dragon matrix/time, lighting and unchanged material/geometry identities.

Initial lifecycle run passed repeated water cleanup but timed out at **20 seconds** on full-render-slice water context recovery. Retained receipt: `water-lifecycle/checks.json`. The **60-second** bounded retry passed all **15 lifecycle checks**, zero page errors, including rebuilding water resources after actual context loss and zero geometry/texture baseline on disposal. Receipt: `water-lifecycle-retry/checks.json`. Do not erase or reinterpret the initial failure. Recovery latency remains a budget concern; a longer timeout is not itself a root-cause fix.

## Visual and integration gates

Personally reviewed the six initial original PNGs. The pink opaque ribbon becomes clear reflective water; ground-level ripple distortion remains stylized/repetitive, overhead water has weak separation from the brown bed, and the fixed probe is not a true planar reflection. Sparse crowns, repetitive brown floor, and the warm floating dragon without coherent contact/shadow remain unchanged. No source-fidelity or CG acceptance claim. No canopy alpha change was attempted without a demonstrated material fault.

Parent's prior replay found ground/above source images byte-exact but six orbit/volume images different. Do not claim all historical originals were byte-identical.

CPUstrictFAILED / strictOutsideOPEN / fullrigOPEN / nativeGPUunknown remain. Argon/GLM observed failures remain; configured authenticated Sol high unchanged. Native GPU performance, full flight rig, artistic review, and production resource budget remain integration gates. No deploy.
