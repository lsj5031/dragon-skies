# Authored forest: actual Three.js evaluation

This is an implemented **default-OFF non-game runtime sample**, not another board or woodland108 rock trial. No gameplay, 107, prior candidates, camera rig or collision owner is changed. No CG acceptance or flight-suitability claim.

## Replay

From this repository, using existing dependencies:

```sh
node tools/forestscene-serve.mjs \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0738/B/pine-forest-scene.glb \
  5351 \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0808/B/authored-proxy-subset.glb
```

Open `http://127.0.0.1:5351/src/assettrial/forestscene-runtime.html`. Explicit load is required; no GLB request occurs while OFF. The server binds loopback only, serves exact allowlisted filenames before Vite fallback, and never copies the large assets into Git/public/build.

1. Load the original 210 MB diagnostic first, unchanged.
2. Orbit/ground/above expose its actual export losses.
3. Explicitly select **exclude unsupported fog-volume mesh** to see through the broken opaque volume representation. This opt-in visibility diagnostic does not modify the file, terrain, rocks or material.
4. Show the existing warm procedural dragon at fixed `1/120 s`. Lighting exactly matches `src/main.js`: sun `#ffe2b4/2.85` in normalized `[-.78,.30,.42]`, hemi `#f7d8e4/#b3a894/1.5`, bounce `#e4e0cc/.42`, rim `#ffcf9a/.85`, sRGB/NoToneMapping. Background is the isolated gray sample, not the game's sky/fog/world.
5. Optionally load the bounded authored **viewport proxy** instance subset. This recovers placement evidence, not full render-quality foliage. The subset dragon sample is anchored five metres in front of the original source camera, eight metres above a terrain ray hit, to keep it inside the diagnosed patch. No movement controller, terrain owner or collision is connected.

## Immutable source and rights

Official scene https://polyhaven.com/collections/pine_forest links https://dl.polyhaven.org/file/ph-assets/Scenes/pine_forest.zip . Author project Rob (insiderrr): https://blenderartists.org/t/fir-and-pine-forest/1463567 . CC0 redistribution: https://polyhaven.com/license . Existing exact source attribution remains in `public/forestscene-board/PROVENANCE.json`; no new research or site previews were used this tick.

The original0738/B archive and diagnostic were rehashed byte-exact:

- Archive **2,746,288,533 bytes**, SHA256 `9d08c4883a0b0eac2bd001ef874795d5120889b59e97c52f482cf1da77e42c33`.
- Diagnostic **210,525,644 bytes**, SHA256 `16cfdaef1497c1f18bf0377c24b74baa8eec127ea7afb00d4a6ef3b45ed6fef0`.

Neither was overwritten or put into Git. Original extracted textures/Blender file were not saved or modified.

## Export fidelity: observed failures, not prerequisites

Actual first original PNG at **184.149 seconds** from0808/B start, after an exact routing-failure receipt at135.275 s. Render happened before deciding fidelity.

Source inspection:299objects,267mesh datablocks/268meshobjects,28curve objects,53materials. Original derivative:147nodes/141glTFmeshes/32materials/44embeddedimages, no `EXT_mesh_gpu_instancing`. Runtime inventory:142meshobjects,141geometries,32materials,46texture objects,3,202,141logical triangles. Do not confuse glTFbase triangles2,668,627 with logical/runtime/drawn counts.

- The source evaluated graph has **34,540 instances**:34,539 under `terrain_main` plus one `river_water`. The original derivative has none of that GPU-instancing extension, and its actual ground/above views lack the forest scatter.
-25named procedural objects and17source-assigned material names are absent from the original glTF. Name absence alone is not a proof against merged geometry; combined source-instance and actual image evidence establishes missing forest coverage here.
- Source `fog` uses a **Volume Scatter → material Volume** connection and no surface. Its exported opaque box occludes the above/orbit/dragon views. The opt-in exclusion isolates this unsupported-volume failure.
- `main_terrain` source ends in Mix Shader surface and mixed displacement; derivative has a simplified PBR base/normal/roughness representation. Actual originals show broad brown ground and flat pale river, not the authored forest-floor/water appearance. No faithful source-render comparison or bake is claimed.

Receipts in0808/B: `source-derivative-inventory.json`, `procedural-probe.json`, `source-materials.json`. Safe Blender operations used factory startup and disabled autoexecution.

## Bounded source subset

`tools/forestscene-export-subset.py` exports existing evaluated terrain-instance meshes/matrices within30m of original camera, nearest-first stable family tie-break, cap1800.8053eligible,1800retained,24shared source meshes. No new placement or individual-rock substitution. Derivative image max512; originals unchanged.

Local `authored-proxy-subset.glb`: **6,632,860 bytes**, SHA256 `95c8eba0b047eb41806ab2b88e0a7aa0a970a7a91b2a5d9818d9c6043ae7fcad`. `subset-export.json` retains every exact original Blender matrix, selection bounds/counts/families and limitations.

Actual subset images show coarse green tree silhouettes and pale placeholder/proxy ground shapes, not high-quality foliage. It proves omitted authored instance placement can be rendered, **not** that the source has been faithfully ported. With subset:1982meshobjects/171geometries/51materials/53texture objects/3,774,685logical triangles. All large local derivatives remain outside Git.

## Checks, originals and costs

Evidence root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0808/B`.

- New `tools/forestscene-runtime-checks.mjs OUTPUT --subset`:8checks covering defaultOFF, full original decode/render, ground/above and8ordered orbit originals, explicit volume exclusion, existing dragon/baseline lights/time, bounded source subset, hide/show and unique-resource disposal. Final captures/reports in `render-final-proxy/`; earlier raw/fog-excluded originals remain in `render-recovery/`, `render-evaluation/`, `render-final/`.
- New `tools/forestscene-lifecycle-checks.mjs OUTPUT`:8checks PASS, zero pageerrors. Injected HTTP503/invalid bytes/timeout are explicit fault tests, not visual fixtures. Pending fetch cancellation, cancellation during real parse, two load/hide/show/dispose cycles returning exactly0geometries/0textures, real WebGL context loss/restore, terminal destroy/reload rejection.
- Scene disposal closes141geometries/32materials/46textures/44ImageBitmaps for the base. With a retained hidden dragon,56geometries/1texture remain owned by that dragon until terminal sample destroy; this is not labelled zero-resource scene baseline. Subset resources are included in root disposal.
- Base geometry arrays133,507,224bytes.46texture objects total48,111,616pixels, estimatedRGBA8+mip footprint256,595,286bytes, **an estimate**, not a GPU measurement. First orbit13draws/2,519,729drawn triangles. Other views have different culling/costs; complete per-view counts and shader/SwiftShader stall warnings are retained.
- Existing `npm run build`:PASS, existing >500kBchunk warning. Dev sample/assets are not production entries. No dependency/config change.

I personally reviewed raw orbit/ground/above, fog-excluded warm-dragon, and bounded source-proxy originals. They expose an incomplete port, not CG success. NativeGPU remains unknown/unmeasured; SwiftShader is not native performance proof. Prior CPUstrict FAILED, continuousFullRig/strictOutside OPEN, Argon/GLM402 failures retained.

## Retained failures and ownership

Initial server route was registered after Vite HTML fallback, yielding `Unexpected token '<'` instead of GLB; fixed by early configureServer middleware. The exact failed `render/` report remains.

First bounded export used temporary depsgraph iterator object references, raising `Object does not have geometry data`; Blender still exited0. The log was retained and missing receipt correctly treated as failure. Root fix reacquires original named objects from the same evaluated graph. Recovery receipt and actual render are required, not process exit alone.

Parent0808 browser release verified before launch; browsers ran sequentially under B only. Owned server/browser identities and terminal events are recorded in0808/B. Ports5175/5178 untouched. No workers/messages/Hermes/remotes/push/deploy/install/config/spend. Canonical annotated1.0 remains untouched. Wrapper owns exit.json; enabled collector owns delivery.
