# Forestasset63 candidate board, 2026-11-02

Official pages researched with Tinyfish search/fetch only. No account, gate or payment. All three are Poly Haven, Rico Cilliers / Rob Tuytel, free CC0-1.0, redistribution and modification permitted: https://polyhaven.com/license . Official page previews, not search snippets, are linked below.

| Candidate | Exact official page / preview | Format and PBR | Download / integration gap |
|---|---|---|---|
| **Fern 02, selected new understory** | https://polyhaven.com/a/fern_02 / https://cdn.polyhaven.com/asset_img/primary/fern_02.png | glTF + bin, 1k diffuse, GL normal, packed AO/rough/metal; separate authored alpha PNG | Official complete 1k glTF 1,146,361 bytes + alpha 114,589 bytes. Small enough for bounded real acquisition. Need restore separate alpha, ground seating, assess card silhouette. Not a canopy replacement. |
| Pine Sapling Small, existing understory companion | https://polyhaven.com/a/pine_sapling_small / https://cdn.polyhaven.com/asset_img/primary/pine_sapling_small.png | Existing local glTF + bin and six 1k PBR maps, three authored variants; existing LOD derivative | Previously acquired source 21.88 MB; existing LOD 8.04 MB bin. One b-variant placement 46,524 triangles. New official 159,896-byte alpha PNG restores missing coverage, not a recolor. Passable trunk remains dev-only. |
| Fir Tree 01, existing landmark canopy | https://polyhaven.com/a/fir_tree_01 / https://cdn.polyhaven.com/asset_img/primary/fir_tree_01.png | Existing local glTF c derivative, 83,014 triangles, six 1k PBR maps | Source bundle 487 MB exceeds new download budget; reused local derivative 7.50 MB. New official 371,026-byte alpha PNG restores needle coverage. Existing trunk UV deficiency remains, not accepted release art. |

Inspected prior pine/fir provenance and vegetation1 handoff first. Final assembly: one native fir, one native pine, twelve native ferns, **148,234 triangles**. New downloads total **1,791,872 bytes**, including both authored needle alpha PNGs. No geometry or color shader edits. Leaves warm dragon, flight, collision, lighting and main camera source untouched. Default OFF, isolated dev entry; no CG award, native GPU or FPS claim. Fir Sapling Medium was researched but its page default 322.85 MB package was not acquired.

Raw official extraction: evidence root `official-research.json`. Tinyfish emitted a version notice, but search/fetch returned successfully; no upgrade/install was performed.
