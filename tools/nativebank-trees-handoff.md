# Native authored trees, 1208/B

Base: `f3c3085303f365bd17e0ca5b11c131a05720849f`. Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-1208/B`.
The parent remains the sole integrator and publication owner.

Rejected premise: repeated edge microfixes assume a flat material patch can
become coherent without authored vertical vegetation and compatible surrounding
materials. This unit adds actual source trees, not another edge shader.

## Source and ownership

Eight eligible source rows contain three exact geometry/material/world-matrix
duplicate pairs, leaving five occupied trees. Collapse duplicate owners, without
inventing replacement placements. All roots and bounds fit the native core.
Keep `T * source.matrixWorld`, scale 1 and authored 2 cm root burial. No reseating,
rotation, random positions, tint, exposure changes or new lights.

Materials already separate `pine_bark`, `fir_bark`, `fir_sapling_branches` from
`pine_twig`, `fir_twig`. Ordinary rendered wood meshes enter the existing combined
collision owner directly: 24,326 exact wood triangles. Foliage and dead branches
remain render-only. No broad barriers or approximate trunk geometry.
Foliage uses the existing game alpha-hash/depth coverage policy with two owned
matching depth materials. Preserve source RGB, maps, UV transforms and PBR values.
`nativeTrees:false` retains the previous ground-only comparison mode. The entire
native-bank trial remains opt-in and default OFF.

Assets remain outside Git. Render slice SHA256:
`648738cfef0dc0c309eea23b071e87a0f46cb9b97dae1a6872055b784c9d6d49`.
Poly Haven Pine Forest, CC0-1.0, Rob (insiderrr):
https://polyhaven.com/collections/pine_forest and https://polyhaven.com/license.
See `tree-source-inspection.json` and the preceding native-bank handoff.

## Checks and limitations

Existing 12 terrain CPU checks and all 11 browser regressions passed. New
actual-GLB CPU checks: 11 passed, 217 wood fits (maximum 1.31e-13 m), five
positive contacts, 74 foliage-only negatives and 30 short negative paths.
Two initial fixture coverage failures are preserved in `cpu-fixture-failures.md`.

The main browser run passed fixed whole/bank A/B camera, projection, time,
complete dragon rig and light/environment parity, actual game-index wood/leaf
checks and a 13-frame real-keyboard entry/core/far-exit route. It failed the final
restoration assertion because the test retained `lastEnvelope` from before its
intentional original-owner teleport. A focused reproduction identified that
single descriptor; all structural references and forest matrices matched.
Refresh the descriptor snapshot at that transaction boundary, not by ignoring
telemetry or changing runtime restoration. `--cleanup` runs the focused corrected
resource/restoration check; its evidence is `tree-cleanup/checks.json`.
The original failed reports remain intact. No claim of a single all-green full
rerun; read the separate cleanup result.

Single production build passed (626 ms, inherited chunk-size warning).
Geometry arrays increase by 124,915,486 bytes over ground-only mode.
Renderer objects increase by 10 geometries and 12 textures while active.
These are not native GPU memory measurements.

Personally inspected all four A/B images and ordered route core/exit images.
Native vertical stems and fine foliage appear in the bank view. Whole-view gain
is mostly occluded and small: 28,313 / 1,440,000 changed pixels, versus 177,723
in the bank view. Pixel differences alone do not establish visual quality.
Crowns remain sparse/dark, the brown footprint remains obvious, and the low-poly
surrounding forest and warm dragon remain mismatched. CG REJECTED. CPU strict
FAILED; strict outside and continuous full-rig safety OPEN; native GPU unknown.
The sampled body-sphere route climbs, not a landing or full-rig proof.

Timing targets were missed: standalone progress intervals and result/cleanup
900/1000-second targets. Preserve those failures, not retrospective success.

## 1238 recovery

Evidence: `parent-20261103-1238/B/full-trees/checks.json` under the same task-runs
root. One complete corrected `--trees` run now passes all eleven existing checks
and four tree checks, including exact fixed-state A/B, actual collision tests,
13 ordered real-keyboard frames and repeated disposal. All 400 resources release;
renderer objects return from 275 geometries/40 textures to 243/10. All original
references and descriptors, including `lastEnvelope`, restore. Eleven tree CPU
checks pass again. Browser deadline is 360 seconds. Older failed reports are
unchanged. The current first-unit 400-second target was missed.
