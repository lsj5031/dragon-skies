# CG look journal

Running record of the CG-grade look loop. One visual change per pass, captured
at the same four camera setups, diffed against the previous accepted frame,
and kept only if it is visible at preview scale and does not drop the headed
frame time below the 20 fps floor.

## Method

- Branch: `cg/cglook-20261106` (worktree `/Users/liu/Code/wingsoffire-cg-cglook-20261106`).
- Capture: `node tools/look-shots.mjs <dir>` — four 1600x900 frames:
  `01-cinematic` (behind the hero over water), `02-dragon-side`,
  `03-dragon-hero`, `04-woodland-wide`.
- Compare: PIL channel-max diff against the previous accepted directory,
  reported as mean, px > 8 and px > 24 (of 1,440,000).
- Bar: a change must move pixels at >24 levels across a real area, or be
  decisive in a native-resolution crop. Zero `px > 24` means reject.
- Performance: headed `node tools/headed-bench.mjs` (`__benchRaf(240)`),
  acceptance floor ~20 fps / ~50 ms median. Baseline is 41.6 ms, 396 calls,
  6,317,648 tris. A 49.9–50.0 ms reading with the same counts is environmental
  noise; rerun before rejecting.
- Ship: commit on the branch, fast-forward `main`, `npm run build`, confirm
  the annotated tag `1.0` still points at `c0d51f39…`, keep both worktrees
  clean apart from the `node_modules` symlink, push `main`, then
  `cf build` + `cf deploy --prebuilt` for the `dragon-skies` Worker.
- Hashes for passes 45–52 predate the 7 Nov LFS rewrite and name the
  pre-rewrite objects; pass 53 onward use current hashes.

## Pass ledger

| pass | commit | change | result |
| --- | --- | --- | --- |
| 45 | `adfffdc` | canopy-shade ramp `0.3..2.2` → `smoothstep(0.010, 0.060)` at 0.40, so forest floors actually darken | accepted |
| 46 | `d4fe9a6` | one crown-density grid over conifers + broadleaf; spend it on crown interiors too (0.26) | accepted |
| 47 | — | warm leaf-litter hue on the shaded floor | rejected: 0 px > 24, then ≤ 142 px > 24 after retune; invisible |
| 48 | — | groves and clearings via a long-wavelength acceptance field | rejected: visible, but traded dense canopy for bald lawn in the hero framing |
| 49 | `1751cbe` | stand-scale age field: mature stands taller, emergents punched through, young growth low | accepted |
| 50 | — | ocean shelf gradient + broad sun sheen | rejected: sun elevation is 14–19°, camera looks down, so no glitter path can exist in frame; shelf only a few metres deep |
| 51 | — | depth-based contact AO in the grade pass (16 taps, no extra scene render) | rejected: 0.42 invisible (≤ 1,211 px > 24); 1.1 darkens the whole frame and halos trunks |
| 52 | `de9a34d` | baked mineral-contact aprons under outcrops, written into terrain colour at load | accepted: 30,060 / 6,100 / 41,331 / 541 px > 24; bench 41.7 ms, 396 calls, 6,317,648 tris |
| 53 | `f4a9d4c` | inland ground material: two-scale CC0 soil/dry-patch detail in the terrain shader, masked off beach, tide, cliffs and bank | accepted: 30,557 / 6,138 / 41,542 / 540 px > 24; bench 41.6 ms, 396 calls, 6,317,648 tris |
| 54 | `3cb7974` | forest-floor response: retune the crown-density bake to the measured 0.008–0.042 range, shade toward litter brown | accepted: 7,920 / 181 / 5,921 / 8,593 px > 24; bench 41.7 ms, 396 calls, 6,317,648 tris |
| 55 | — | baked contact aprons under the fallen deadwood, oriented along each trunk | rejected: 15 / 0 / 0 / 0 px > 24; the logs and their cast shadows cover the apron |
| 56 | `e051e2d` | deepen the offshore palette: `deep #5d9a96→#3f7d78`, `mid #8dc0b3→#74b1a7` | accepted: 299,614 / 375,926 / 498,017 / 551,079 px > 24; bench 41.6 ms, 396 calls, 6,317,648 tris |
| 57 | — | UnrealBloomPass after the grade: strength 0.30, radius 0.55, threshold 0.90 | rejected: 33,153 / 6,428 / 42,737 / 644 px > 24, but 1:1 crops were identical; the difference sat on already-white wing and glint pixels |
| 58 | — | key:fill ratio: hemi 1.5→1.05, sun 2.85→3.05 | rejected: visibly too dark against the pastel sky; the capture framing also drifted that run, so it was not judged further |
| 59 | — | key:fill ratio: hemi 1.25, sun 2.95 | rejected: 6,978 / 4,860 / 15,303 / 691 px > 24, inside the frozen-camera pose-noise floor |
| 60 | — | stand-level conifer tint from 190 m fbm: lightness ±0.10, hue ±0.0225 | rejected: only `04` moved (7,152 px > 24); the wide woodland read the same, and distant crowns are too small to register |
| 61 | — | stronger membrane transmission (0.24→0.48) and Fresnel rim (0.18→0.32) | rejected: 24 / 0 / 0 / 0 px > 24; the low sun front-lights the sheets, so transmission is ~0 and the rim is silhouette-only |
| 62 | `d64d710` | forest-floor litter: canopy ramp 0.008–0.042 → 0.006–0.032, darkening 0.50/0.58/0.68 → 0.60/0.70/0.84 | accepted: 77 / 0 / 0 / 5,861 px > 24, but 103 / 0 / 0 / 265,466 px > 8; the wide woodland floor now reads as leaf litter; bench 41.8 ms, 396 calls, 6,317,648 tris |
| 63 | — | front-lit membrane: chord-wise warm gradient and stronger vascular tint on rewritten parametric UVs | rejected: the magenta test changed 0 / 3 / 0 / 0 px > 8; the visible hero wings are not the membrane material |
| 64 | `8517ee4` | display clones keep their material shader hooks (`onBeforeCompile` + program cache key) | accepted: 636 / 4,191 / 9,111 / 3 px > 24 and 41,944 / 19,258 / 116,333 / 407 px > 8; the hero wing now shows its vascular pattern and the hide its banding; bench 32.4 ms, 396 calls, 6,317,648 tris |
| 65 | — | membrane legibility: widen the branch masks, raise the vein tint to 0.55, add 0.6 chord warmth | rejected: 73 / 0 / 1 / 0 px > 24; at 1:1 the veins strengthen only slightly and the chase frame is unchanged |
| 66 | — | baked membrane tone: per-web offsets, stronger mottling, wider trailing rim | rejected: 7,319 / 4,749 / 16,308 / 59,334 px > 24, but the 1:1 wing crop gains only faint blotching and the mean wing level is unchanged; the `04` delta is missing foreground trees (capture streaming), not the pass |
| 67 | `410745f` | directional cross-chord gradient per web, alternating direction | accepted: 7,323 / 4,726 / 16,313 / 728 px > 24 and 11,089 / 6,350 / 24,324 / 2,469 px > 8; the fan reads as curved sheets at 1000 px; bench 33.4 ms, 29.9 fps, 396 calls, 6317648 tris |
| 68 | — | arm sheet: raise its cross-chord gradient from 0.18 to 0.30 | rejected: 53 / 0 / 0 px > 8 and 36 / 0 / 0 px > 24 (the 36 are the FPS counter in `01`); the plagiopatagium already reads with the shared gradient |
| 69 | `464a2e5` | sea haze pulled in: sea 450–1900 m, horizon tint 850–2600 m | accepted: 27,327 / 31,209 / 26,201 / 0 px > 24 and 117,214 / 129,639 / 127,232 / 0 px > 8; the sea recedes into the sky while the near water keeps its turquoise; bench 33.2 ms, 30.1 fps, 396 calls, 6,317,648 tris |
| 70 | — | scene fog 300–2600 m to carry the sea's aerial perspective onto the land | rejected: 0 / 0 / 0 / 0 px > 8 in `04` against the fog-off baseline; the land does not take scene fog at this range |
| 71 | `6490405` | land aerial perspective: scene fog 520–5200 m → 180–1800 m | accepted: 47 / 12,429 / 0 / 376,348 px > 8 and 43 / 566 / 0 / 63,392 px > 24; the far rainforest recedes into the cream horizon while the near canopy is untouched; bench 41.7 ms, 24 fps, 396 calls, 6,317,648 tris |
| 72 | `58b8552` | cloud form: `clouds.js` now served from this worktree; deepen the cumulus base (AO floor 0.74→0.54, shade ramp 0.54–0.94), shrink and push the billboards so each reads as a puff (horizon 650–1350 at 2200–3800 m, mid 320–720 at 900–2200, close 200–420 at 260–560), firm alpha to 0.40–0.62, cut the alpha-edge rim 0.45→0.16 and the haze tint 0.32→0.14 | accepted: 118,077 / 52,456 / 90,973 / 619 px > 24 and 325,700 / 326,221 / 223,553 / 2,295 px > 8; the sky now carries separate mauve cumulus with open sky between them in `01`–`03`; bench 25.0 ms, 40 fps, 399 calls, 6,416,216 tris |
| 73 | — | cloud crown: move the highlight from billboard-up to the low-sun face (`smoothstep(0.55, 0.98, l)` at 0.34) | rejected: 7,208 / 4,738 / 16,273 / 619 px > 24, but stacked 1000-px sky crops are indistinguishable; the 16k was baseline drift (the `p72e` capture lost the pass-67 wing hook), and the crown move itself changed nothing — the cream cap is the existing `lit` mix |
| 74 | `8855514` | cloud coverage: draw 84 puffs instead of 118 (same seed and far-first sort), so the nearest drawn mid billows stop closing the sky | accepted: 38,368 / 91,380 / 3,373 / 0 px > 24 and 148,636 / 186,326 / 35,352 / 0 px > 8 against a fresh HEAD baseline; `02` trades the dark ceiling for two separate puffs, `01` keeps a thinner horizon bank; bench 41.4 ms, 24 fps, 396 calls, 6,317,580 tris |
| 75 | `3c174c1` | water: feed a 55-90 m swell into the surface normal (slope 0.72 / 0.62) and the tonal bands (0.34), instead of only 6-18 m chop | accepted: 47,086 / 70,138 / 4,388 / 0 px > 24 and 429,375 / 291,659 / 351,749 / 41,782 px > 8 against pass 74; `02`'s sun path widens into a broken glitter trail, `01`/`03` lose the tiled carpet without banding; bench 25.0 ms, 40 fps, 398 calls, 6,318,184 tris |
| 76 | `e880f0c` | cloud layering: generate exactly `count` puffs instead of sorting 260 candidates and drawing the farthest 84; spend 52% horizon (2400-3800 m), 36% mid (1000-2200 m), 12% low near (520-1040 m, y 90-250) | accepted: 127,611 / 122,471 / 67,652 / 0 px > 24 and 265,876 / 250,393 / 142,525 / 0 px > 8 against pass 75; the sky gains mid-size puffs and a near bank in `01`-`03`, the horizon no longer reads as one distant shell; bench 41.6 ms, 24 fps, 396 calls, 6,317,580 tris |
| 77 | `6762ebf` | cloud lobes: steepen the billboard lobe field (symmetric smoothstep 0.34-0.66 on fbm q*3.1), lift the detail octave q*6.4->9.2, expand the composite 1.35x around 0.57, tighten alpha to 0.40-0.60 and the rim feather to 0.80-1.0 | accepted: 48,120 / 74,804 / 45,591 / 618 px > 24 and 145,362 / 178,517 / 100,111 / 2,294 px > 8 against a fresh HEAD baseline; at 1:1 the puffs gain defined cauliflower cells instead of smoke, and rim crops show no billboard ring; bench 33 ms, 30 fps, 396 calls, 6,317,580 tris |
| 78 | `4a5b616` | cloud base: keep each billboard's top and clamp its height to `top - 40` so the base sits above the sea, instead of letting the opaque ocean slice it on the horizon | accepted: 68,697 / 119,268 / 76,897 / 618 px > 24 and 144,765 / 213,658 / 130,466 / 2,294 px > 8 against pass 77; the straight underside in `03` becomes a soft curved base, and `02`'s banks now sit on the horizon haze; bench 33.5 ms, 30 fps, 396 calls, 6,317,580 tris |
| 79 | `c26db03` | cloud shade: a second value term keyed to the billow field (`smoothstep(0.44, 0.62, micro*0.60 + lobes*0.40)`) darkens the anti-sun side by 15%, fading out on the lit cap | accepted: 7,230 / 4,736 / 16,287 / 618 px > 24 and 11,032 / 6,300 / 24,263 / 2,294 px > 8 against pass 78; the flat lavender shade side gains mottled self-shadow cells at 1:1 while the lit cap stays clean; bench 41.5 ms, 24 fps, 396 calls, 6,317,580 tris |
| 80 | `42b44dc` | cloud base: widen and deepen the condensation term (`0.30 * smoothstep(0.30, 0.95, -p.y)`) so the near puffs carry cloud, not cream haze, at their underside | accepted: sky rows > 24 = 5,535 / 7,576 / 5,187 px (max 48-52) against pass 79, with `04` at exactly 0; the bases read fuller and the puffs sit on the horizon instead of fading into it; bench 42.6 ms, 23.5 fps, 396 calls, 6,317,580 tris |
| 81 | `accf566` | cloud shadows: the near bank hands the ocean up to 8 ellipses (strength 0.9, radius 0.95x sprite width) and the water shader cools and dims them before the aerial mix | accepted: the patches read as broad soft teal shadows in `01`/`02`/`03` at 1:1, with `02`'s dragon-free left water stable (max 4); water > 24 counts (7,190 / 4,577 / 12,381) still include dragon motion, so the crops carry the decision; bench 41.7 ms, 24 fps, 396 calls, 6,317,580 tris |
| 82 | — | cloud-shadow dapple: offset the ellipses along the sun azimuth, then warp the boundary with fbm and grain the inside with a thresholded cell field | rejected: 28 px > 24 and 26,460 px > 16 (max 25) confined to `02`'s right water; at 2x the edge still reads as a smooth gradient and the offset moves the patch without reading; reverted |
| 83 | `23d52f4` | beach material: damp-sand drift above the tide line from the broad/mid fields, with shore-parallel ripple lines, masked to 1.2-10 m and `vShoreContact` | accepted: 2,658 / 6,895 / 13,584 px > 24/16/8 in `04`'s east beach (max 89) and 27 / 232 / 1,086 in the west beach, 0 in water; the ribbon above the tide now reads as sand instead of one flat cream band; bench 24 fps, 396 calls, 6,317,580 tris |
| 84 | `2bcafe0` | shoreline surf: widen the ocean wash to a 3-22 m band and let a slow tongue field (0.045 fbm, reach +/-5 m) cut into it | accepted: 360 / 657 / 1,262 px > 24/16/8 in `04`'s west shore and 456 / 962 / 1,895 in the east, 0 in the offshore water; the waterline reads as surf instead of a one-pixel cut; bench 23.7 fps, 396 calls, 6,317,580 tris |
| 85 | — | along-shore surf: gate the band's width with a 55 m field (0.48-1.03x, then 0.72-1.34x), dim and pull in the gated stretches, then try a 1.3-3.5 m bright lip at 0.62-0.92 mix | rejected: the 0.72-1.34x gate moved 0 px > 24; the 0.48-1.03x gate scored 366 px > 24 (max 43) only by thinning the east band (mean pale width 1.49 to 1.07 px); the lip drained a sampled edge column from (203,212,209) to (155,189,181). All three read as less surf, not as tongues; reverted to pass 84 |
| 86 | — | cloud-shadow dapple: bake the near bank's footprint into a 512 px mask (14 lobes per puff, three clusters, mean 25/255) and gate the water shade by it (floor 0.45), then raise strength 0.9 to 2.4 and the footprint 0.95x to 1.5x | rejected: the bake works and binds (in-page bounds 2253x1879 m, mean 25, 512 px), but the shadow itself only reaches the framed water at 10-17 levels - 0 px > 24 at every tuning, and 86,711 px > 8 at most. The seven shadow centres sit over the beach and shallows, so the ocean sees the skirt of each ellipse and never its core; reverted |
| 87 | `9666d3b` | cloud form: deepen the cloud shade (#c4a3bc to #997691) and widen the base AO ramp (0.54-0.94 to 0.40-0.92) so each puff separates into a lit crown and a shadowed base | accepted: 62,745 / 131,261 / 60,112 px > 24 (max 35-36) in the cloud band of `01`/`02`/`03`, `04` at 608 px (dragon pose noise only). The puffs now carry crown highlights and shadow cells instead of one mauve smear; the heavier #8d6a84 tuning (138,695 px, max 44) was rejected on look as a storm mass against the pastel sky. Bench 24.1 fps, 41.5 ms median, 55.8 ms p95, 396 calls, 6,317,580 tris |
| 88 | — | horizon separation: give the far sea its own cooler colour (PAL.sky.seaFar #bcd5cc) and add a cool aerosol rim to the bottom of the sky dome (uSea * 0.72 over 0.095 rad) | rejected: the ocean half moved the seam by at most 24 levels (0 px > 24, 13,352 > 16 in `01`'s dragon-free seam), and the sky rim is a no-op - p88d, with the rim pushed from 0.85/0.075 to 0.95/0.095 rad, is pixel-identical to p88c. That band is the ocean's far field, so no sky is drawn there; reverted |
| 89 | — | horizon separation, second try: serve `src/world/sky.js` from this tree (it was silently coming from B) and give the dome's lowest 0.095 rad an aerosol rim into `uSea * 0.72`, with the far water's `uHaze` moved to a cooler `PAL.sky.seaFar #bcd5cc` | rejected: with the sky finally served the rim is real (21,007 px > 16 in `01`'s dragon-free seam, max 23; graded at 1:1) but the zone caps at 24 levels, and matching the far water to the rim merges both into one flat blue-grey slab under the cloud bank (`p89b`: 34,695 px > 16, max 24, a visible band edge in `02`). Kept the override fix, reverted the look |
| 90 | — | wing membrane: a spanwise gradient from a cool, occluded root to a warm tip, multiplied into `diffuseColor` and the constant emissive term in `createCgMembraneMaterial` | rejected: against a clean capture on the same tooling it is 0 px > 24 in the hero wing and 49 px > 16 (max 22), with panel means moving 2-5 levels (221,191,168 -> 219,187,163). The sheet's value is emissive and sheen, not albedo. Reverted |
| 91 | + | wing membrane: stop the glow being a flat wash - `emissiveIntensity` 0.18 -> 0.02, and scale the constant and fresnel lifts by a span ramp (thin tip hot, root cool) and by vessel occlusion (0.70) in `createCgMembraneMaterial` | accepted: 15,270 px > 24 (max 76) in the hero wing and 1,536 in `02`; `04` with no dragon moves 52 px, waves only. At 1:1 the near wing ramps from a pale root to a deep amber tip instead of reading as one white sheet |
| 92 | + | wing membrane relief: give the finger webs the ripple folds the Membrane class already had (`ripple: 0.40` in `_memOpts`; only the arm sheet was passing it) | accepted: 6,421 px > 24 (max 212) in the hero wing and 17,389 in `03`; at 0.16 the same term moved 51 px, so it has to be comparable to the 0.46 sag to read. Each web now bows between its digit bones and the trailing margin undulates instead of running dead straight |
| 93 | + | wing membrane contact occlusion: a soft band into each rib, scaled on the final `outgoingLight` rather than on `diffuseColor` | accepted: 6,278 px > 24 (max 212) in the hero wing and 16,969 in `03`; the sheet now darkens toward each bone, so the digits sit in the membrane instead of being drawn on it |
| 94 | + | vascular absorption: the vein tree's wide halo now scales `outgoingLight` (x0.80) instead of tinting the albedo | accepted: 11,950 px > 24 (max 214) in the hero wing and 29,417 in `03`; the panels carry soft vessel shading, so the pattern reads as tissue under the sheet rather than ink on it |
| 95 | - | sheen and clearcoat scaled per pixel along the rib, wet at the bone and dry at the free margin | rejected: 0 px in the hero wing. Pushing the lobes to their extremes in one paused scene moves 1 px (sheen 0 -> 1) and 62 px (clearcoat 0 -> 1), so the glaze never reaches these pixels; the waxed-paper read is the emissive sheet, not a specular lobe |
| 96 | - | vessel-wall relief raised 0.0024 -> 0.0060 (`hideHeight`) | rejected: 16 px > 24 in the hero wing, and 5x (0.0120) reaches only 110 px. The trough each vessel sits in carries the read; the wall's own shading does not |
| 97 | - | ground value floor lowered to 0.86 (and 0.74) to pull the meadow off the tone-map shoulder | rejected: 0 px > 24 at 0.86 (max 11); 0.74 still 0 px > 24 (max 22, 109,781 px > 16). At shot `04`'s camera this reads as a slightly darker meadow, not a CG change |
| 98 | + | exposure 1.12 -> 0.80: the whole frame sat at the top of the ACES shoulder | accepted: 812,592 px > 24 at shot `04` (1,195,609 at 0.68); the meadow reads deep green, the sand warm rather than cream, and the sea and membrane gain separation. A 10% cut (1.12 -> 0.95) had moved 0 px > 24, so this needed a large step, not a nudge |
| 99 | + | landform value structure: a warped 200 m basin field (+/-45%) and a slope value split on the meadow | accepted: 10,874 px > 24 in shot `04`'s ground (max 42) at exposure 0.80; the floor reads as uneven wet/dry ground instead of one green plane. At +/-30% it moved 185 px, so this field needs real amplitude |
| 100 | + | membrane gore shading: rib AO deepened and widened (0.70/0.20 -> 0.46/0.32) | accepted: 14,571 px > 24 in the hero wing (max 52) at exposure 0.80; each bay now falls from a bright centre into shadow at both digits, so the sheet reads as stretched between bones instead of one flat panel |
| 101 | + | membrane span ramp: `outgoingLight` x mix(0.58, 1.0, smoothstep(0.0, 0.85, vMemUv.x)) | accepted: 11,511 px > 24 (max 40) in the hero wing; the inner third now sits in the body's shadow and the tip stays luminous, so the sheet reads thick at the root and thin at the tip. 0.44 measured 20,953 px but muddied the inner bay to a dull brown |
| 102 | + | shore contact: the shore heightfield's alpha now packs distance-to-water (40 m linear), and sand within 2-14 m of the waterline darkens with its roughness down to 0.14 | accepted: an in-scene A/B with the contact term zeroed moves 14,962 px > 24 (max 71) in the coast box of shot 04, repeat exact, and the post-deploy capture of the same box reads 14,985 px; the sand at the edge now reads wet and sky-bright instead of pale cream, with the water's wash sitting on a dark contact line |
| 103 | - | canopy contact band at the beach's inland edge, tried at waterline 0.55-0.75 and 0.30-0.55 | rejected: 0 px > 24 in the coast box at every placement; a canary paints 162,042 px where `vShoreContact > 0.5`, so the visible land is a strip within ~40 m of water and its sand within ~10 m, which the pass-102 wet band already owns. The 10-18 m band only reaches forest floor under canopy, where a 0.6 multiply stays under 24 levels |
| 104 | ocean fresnel haze 0.34 -> 0.12 | accepted: in-scene A/B 113,114 px > 24 (max 48) in shot 01's water box, repeat 0 px; near-sea mean falls (136,166,157) -> (121,159,149) and the swell structure reads where a flat milk sheet was. Horizon keeps its distance haze |
| 105 | `208a9a0` | membrane lift on the span axis, 0.06-4.00 | accepted: in-scene A/B 42,487 px > 24 (max 175), 65,424 > 16; axis alone moved 53 px and 0.14-2.80 only 2,783, so the lift needed strength before the axis could show. Tips read as a thin lit sheet, restore 0 px |
| 106 | — | cloud shadows: feather the discs, tear the plateau, kill glitter inside; follow-ups on the shallow wash, aerial ramp, broad sheen, chop, fresnel, sky veil and cloud base/cells | rejected: the shadow field is 0 px in all four looks. Seven discs sit at strength 0.9 over the island near z=250, while the looks frame water past z=700; a shade-mapped capture from directly above a disc saturates, so the shader is fine and the lever is simply off-camera. Every follow-up on the pale water stayed under the bar: shallow wash x0.10 max 17, aerial ramp 0.55 to 0.40 max 11, broad sheen 0.05 to 0.015 max 10, chop 0.55 to 0.30 max 15, fresnel x0.5 = 2 px > 24 (max 29) |
| 107 | `f4011ba` | sea body colour carries the vertex swell height: `col *= 1.0 + clamp(vCrest, -3.5, 3.5) * 0.26 * nearFade` | accepted: in-scene A/B 131,219 px > 24 (max 84), 378,711 > 16; ladder x0.06 max 14, x0.10 4 px, x0.16 11,136, x0.20 22,602, x0.26 131,219, x0.32 263,296. The 1:1 crop reads as swell bands, not stains; restore 0 px; bench 9.7 ms, 16.7 ms median |
| 108 | — | sun glitter road: a corridor about the flat-sea mirror point along the sun azimuth (`exp(-(across/spread)^2)`, spread 20 + 0.12*dist), broken by a scrolling noise twinkle, laddered 0.10-0.90 | rejected: the mirror point projects to NDC x 1.51 - the sun is 42 deg off the hero camera axis (fov 35.2 deg) - so only the corridor's tail enters at the right edge. 0.10 = 0 px > 24 (max 6), 0.18 = 0 (17), 0.28 = 7,107 (36), 0.45 = 9,294 (37), 0.65 = 22,236 (48), 0.90 = 37,280 (60); at 1:1 it is a flat brightening, not a path. A tighter corridor at 0.65 (spread 10 + 0.06*dist) moved 0 px (max 14). Canary 1,052,243 (max 221), restore 0 |
| 109 | — | baked ground-contact field: a 2048 px world-space mask (0.86 m per texel) splatted from every placed conifer, broadleaf and outcrop, sampled per fragment in the terrain colour; laddered at trunk footprint (1.6-4.4 m) and at crown footprint (2.2-7.4 m) | rejected: trunk footprint 0.20/0.35/0.50/0.65 moved 0 px > 24 (max 7/12/17/22; 1,677 px > 8 at 0.65), crown footprint + outcrops 0.30/0.45/0.60/0.75 moved 0/0/0/101 px > 24 (max 12/18/24/31; 11,430 px > 8 at 0.75) inside shot 04's ground box. Canary at 6.0 paints 44,421 px > 24 of the same box and restore is 0, so the field binds and the shader is live. The anchor trees project on-camera (NDC 0.245/-0.108, 0.152/-0.024, -0.035/0.009), and at 1:1 the base and 0.60 crops are indistinguishable |
| 110 | — | outcrop foot AO: the lower half of every crag (object Y below 0.42) multiplied into `outgoingLight`, laddered 0.25-0.85 | rejected: 0 / 81 / 205 / 296 px > 24 (max 16 / 31 / 47 / 66) inside shot 04's rock box, 222-514 px > 8. The canary at 4.0 - a saturated version of the same term - paints only 507 px > 24, so every crag's visible foot in frame is under 600 px and no strength can make it a real area. At 1:1 the 0.85 crop darkens the boulder bases a few levels; the read is unchanged, because both rock families already bake a base ramp (outcrops `darkCol` 0.62 with a `u` ramp, spires `(1 - hN) * 0.35` plus the waterline `wet` lerp) |
| 111 | `ff36afc` | grade mid-tone contrast: `uGamma` in the linear grade pass, gamma 1.20 (1.0 leaves the look untouched) | accepted: in-scene A/B on shot 04 moved 1,386,015 px > 8, 1,363,239 > 16, 419,437 > 24 and restore 0; shot 01 at 1.20 moved 1,003,998 > 8, 704,880 > 16, 174,754 > 24. The ladder is not linear: 1.06 = 155k > 8 but 329 > 24 (HUD floor), 1.12 = 1.37M > 8 and still 337 > 24, 1.20 = 419k > 24, 1.30 = 1.35M > 24. At 1:1 the sea loses its milk, canopy greens separate and the sand keeps its warmth while the cloud caps stay clean; bench 49.0 ms median, 20.4 fps headed, 396 calls, 6,317,580 tris |
| 112 | - | cloud shadows on land: the near bank's eight discs (the sea's own field) multiplied into the terrain
| 113 | - | aerial perspective: live `scene.fog` range ladder on the land frame - 130/1500, 100/1300,
| 114 | - | sun shadow coverage: widen the follow box from +/-170 m to 240/300/380 m (it already follows the animal
| 115 | - | foliage transmission: a view-space backlight term (pow(dot(viewDir, sunDir), 3) x uLeafGlow x diffuseColor)
| 116 | `25200e3` | wing membrane: remove the constant emissive span lift (up to 4.0 at the tip) that ignored the light rig, so the
| 117 | `0eb1e2c` | sea chop: stretch the surface chop field across the dominant swell axis only (`uSeaStretch`; 1.0 leaves the
| 118 | — | ground grain: a metre-scale sample of the CC0 normal map already bound to the terrain, in its own
| 119 | `3033a83` | ground grain in albedo: the CC0 map already bound to the terrain sampled at 4.5 m tiles and multiplied
into `diffuseColor`, masked to dry flat ground and gated by `uGrain` | accepted: colour survives the mip that flattened the pass-118
normal, but the first amplitude was too weak - 0.5 and 1.0 moved 0 px > 24 (22,848 > 8 at full). The 2.5 rung (±52% albedo) moved 333,902 px > 8 /
12,308 > 24 (max 33) in shot 04's ground box and read as soil/grass mottling at 1:1 and full frame, so that rung is now the 1.0 default
(0.42 -> 1.05). `01` stays exactly 0 and `02` moves 8,762 > 8 / 2 > 24. Restore exact. bench 50 ms median, 20 fps headed, 399 calls, 6319165 tris;
deployed `7b3150d3-0984-48b6-b604-57750b9392c1`, live chunk byte-identical |
| 120 | none (framing probe) | reframe the cinematic toward the sun: swept camera azimuth 80-190° x aim height 4-20 m around the
frozen animal and projected both the light and the animal to NDC with a depth check | rejected: the first sweep scored cameras with the sun
behind them (an NDC test without a depth sign), and the corrected search - sun at NDC (-0.56, 0.66) / (0.51, 0.65) / (0.68, 0.69), animal in the
lower third - exposed worse problems than it fixed. Looking sunward the sky is a blank pink field, the cloud layer's billboards read as detached
purple discs with no volume, the sea is a bottom sliver, and `sky.js` has no sun disc at all (only `pow(sd, 8)` / `pow(sd, 36)` scatter lobes), so
there is no sun to frame. Measured light dir (-0.78, 0.30, 0.42), az -61.7°, elev 18.7°, matching `SUN_DIR`; the older journal note of
(-0.56, 0.24, -0.79) is stale. No code change, no deploy |
| 121 | reverted | land takes the sea's cloud-shade ellipses: shared the ocean's `uCloudShadows` array with the terrain material and
multiplied the ground colour by the same falloff, behind a live `uCloudShade` | rejected: the lever is sound but there is nothing under the looks to
extend. The seven active ellipses sit at (-569, 267), (-48, -629), (-56, -764), (703, 395), (231, -797), (844, 253), (-813, 492) with radius 163-269 m,
while the woodland framing covers z 620-800. Shot 04's ground box moved 0 px > 8 / 0 > 24 at every rung including the 2.5 canary; `01` also 0. The
only response was 6,903 px > 8 (max 24) in `02` - the far headland at x ~ -813 that happens to sit inside the last ellipse. Restored exact. No deploy |
| 122 | reverted | make the cloud-shadow field follow the bank nearest the camera instead of the origin: kept the origin list as a
pre-122 reference and reselected the eight nearest near-band puffs each frame, re-uploading `uCloudShadows` per step | rejected: selection was
never the limit. This seed has only 7 near-band puffs (`band >= 0.88`), so both lists contain all seven - origin distances from the look camera
749/1343/1479/742/1522/932/874 m - and follow-mode just permutes them. Shot 04's 89 px > 8 / 53 > 24 is the same as the restore run, i.e. the known
~63-px noise floor on that framing; `01` and `03` moved 0; even the 1.6x canary moved `02` by only 3,976 px > 8 with max 10, because aerial
perspective (55% by 450-1900 m) has already mixed that water toward the haze. A per-frame 7-slot upload also threw inside `step()` until the array was
padded to eight, which is why the first run never booted. Restored exact. No deploy |
| 123 | `src/world/ocean.js` (`uCrestGain`, shipped 2.0) | crest foam never fired in the looks: `crest = smoothstep(2.35, 3.6, ...)`
was authored against open-ocean swell, and the water at the look area never reaches 2.35 m, so the term was dead in all four frames | accepted: gain
ladder against the shipped term on the four look cameras. `g1` (old) = 0 px in every sea strip; `g2` = 10,884 px > 24 (max 43) in `01` and 13,063 > 24
(max 40) in `02`; `g2.5` = 42,589 / 38,751; `g3` = 67,503 / 72,257, where the foam starts reading as one milk sheet; `g6` was a white field. `04` moved
420 px at g3 (far hazed water), `03` 0. Shipped 2.0: thin surf lines along the swell in `01`, whitecap patches around the hero in `02`, edges still
smooth at 1:1 - breakup is the next lever. Restore exact (0 px). Bench 20 fps, 399 calls, 6.32M tris. Deployed `d1b03d4b` |
| 124 | `src/world/ocean.js` (crest-foam lace via `uFoamLace`) | pass 123 left the foam as smooth sheets at 1:1, so the obvious next step was
to break each sheet into caps | rejected: two frequencies on the same contrast handle. 2 m cells (0.46): `f16` moved 22,133 px > 24 in `01` and 66,978 > 8 / 3,026 > 24 in
`02`, but the 700 m water in `01` sampled the field below a pixel and turned into static while `02` kept one continuous white mass. 5 m cells (0.20): `f1`
was 11,482 > 8 / 54 > 24 (`01`) and 21,777 > 8 / 0 > 24 (`02`) - mottling only; `f16` reached 3,477 / 4,178 > 24 and 7,071 in `03`, reading as a lacy
sheet near the hero and grain on the mid sea. `04` has no measurable foam (its residual diff is a fixed first-capture artifact). Restore was water-exact at
both frequencies; the only residual was the changing HUD line at (14,873). Canary `f22` moved 4.6k-9.6k px, so the handle was live |
| 125 | `src/world/ocean.js` (crest foam gated on `length(vGrad)` via `uFoamRidge`, shipped 0.015) | pass 124 proved that texture inside a broad crest mask can only
mottle a sheet; the foam needed per-crest localization | accepted: the wave gradient is nearly zero at a crest top and steep through the face, so
`1 - smoothstep(0, uFoamRidge, length(vGrad))` keeps foam on individual crest lines with no new noise field. Ladder against the gate off: `n06` 180 / 7,353 / 569 px
> 24 in `01` / `02` / `03`; `n03` 6,179 / 12,027 / 11,264; `n015` 9,955 / 12,961 / 19,660; `n008` 10,886 / 13,081 / 22,958; `n004` 10,935 / 13,099 / 23,540 - the
field is bimodal, so every width below 0.008 saturates and only the coarser rungs differ. Shipped 0.015: `02`'s white sheet resolves into bands separated by teal
troughs, `01` stays free of the 2 m static that killed pass 124, and `03` keeps more foam than the tighter rungs. `04` no measurable foam. Restore water-exact
(HUD line only). Canary `n004` moved 10.9k-23.5k px. Bench 20 fps / 50 ms median / 399 calls / 6.32M tris in two consecutive runs. Deployed `196fc76f` |
| 126 | `src/world/ocean.js` (shallow-water caustic net via `uCaustic`) | the shallows are painted as depth bands but carry no refracted light - the one coast
cue never tried | rejected: two crossed scrolling fbm fields sharpened into a web, masked to depth < 3.4 m. Against the term off, shot `02` moved 0 / 0 / 3 / 11 px
> 24 at gains 0.5 / 1.0 / 1.6 / 3.0 (max 11 / 20 / 28 / 40); `01` moved nothing beyond its HUD line; `03` was exactly 0 at every rung; `04` shows only its
constant first-capture artifact. The 3.0 canary adds 0.9 to the shallow water and still cannot paint an area, so the mask is empty where the cameras look: at
`02`'s shoreline the < 3.4 m band is a few metres wide, and the turquoise the frame actually shows is 4-17 m deep (`coast` spans 1.5-17 m). Same thin-strip
limit as passes 103 and 110 |
| 127 | `src/world/ocean.js` (swash tongue reach via `uWashTongue`) | the surf line reads as a near-uniform ribbon in every look, so the pass-84 tongue
amplitude looked under-spent | rejected: scaling the swash reach against the shipped amplitude left `01` and `03` at exactly 0 px at every rung, `02` at 1 / 25 / 78 px
> 24 at 1.5 / 3 / 6 (max 25 / 45 / 47), and `04` at 213 / 2,979 / 6,064. The `04` numbers are clean only against the late restore capture (5,024 > 24 in the sea
strip, max 103) because the first capture of a session carries the fixed artifact; the whole delta sits on the sand spit's waterline, and at 1:1 it thickens the
same line rather than breaking it into lobes. The visible coast at these cameras is a spit, not a beach - pass 84's 10 m reach already owns every pixel of it |
| 128 | `src/world/sky.js` (existing cirrus veil, `uCirrus`) | the upper sky's flat pastel looked like a missing cirrus layer; the shader already had
one at a 0.22 mix | rejected: the shipped mask asks the weighted field for a value above 0.54, so the gain ladder moved 0 px > 8 and at most 3 levels even at 8x. Lowering
the mask edge instead (bias 0.12 / 0.20 / 0.28 / 0.36) still moved at most 1 level in every frame. A diagnostic repaint of `uZenith` red proved the dome renders
(73 px > 24, 101 > 8, max 181) but is almost entirely behind the cloud billboards; the visible gaps sit at h 0.04-0.26 where the cirrus mask fades in and
`cirrusCol` is `uHorizon * 1.06` - cream on cream. Threshold, gain and colour all sit downstream of a surface the looks barely see |
| 129 | `src/main.js` grade split-tone (`uSplit`) | the grade had only been changed by gamma; its cool-shadow/warm-highlight split sat at 0.55
with +/-3% channel factors and read as invisible | rejected: two ladders. Shipped factors at 1.2 / 2.0 / 3.0 moved 0 px > 8 (max 2 / 4 / 6) and 0 px > 24.
Widened factors (shadows 0.930/0.980/1.070, highlights 1.070/1.000/0.940) at 1.0 / 1.5 / 2.5 moved max 3 / 5 / 10-11 levels: at 2.5, 11,350 px > 8 in `01`, 32,147
in `03`, 0 px > 24 anywhere. Turning the split fully off moves only 357 / 28 / 0 / 0 px > 24, so the shipped split owns a few hundred pixels. The grade multiplies
linear light before ACES, and the tone curve compresses a 17% linear darkening to ~10 display levels |
| 130 | `src/main.js` (post-ACES look pass, `uLookSplit`, shipped 1.8) | pass 129 showed a pre-ACES multiply caps at 11 levels, so the split was moved after
the tone map, where it acts on display values | accepted: ladder against off. 0.8 moved 542k / 680k / 561k / 7k px > 8 but max 15; 1.2 moved 807k / 934k / 923k / 45k > 8
and still 0 > 24 (max 22); 1.8 moved 375k / 500k / 287k px > 24 (max 186 / 89 / 31) and 2,368 in `04`. At 1:1 the warm light/cool shadow split separates the
membrane from the sea and forest crowns from their shadows without losing the teal or the greens; the 1.2 rung was invisible at the 24-level bar. Restore 0-355 px
(HUD/drift). Bench 50 ms median, 20 fps, 400 calls, 6319166 tris. Deployed `f832a4d6` |
| 131 | `src/world/ocean.js` foam colour (`uFoam`) | the foam bands still read as milk in the 123/125 crops, so the pass tried tinting the foam
toward the water instead of paper-white | rejected: multiplying the shipped foam linear colour by 0.92/0.985/0.97, 0.85/0.97/0.95 and 0.78/0.95/0.93 moved at most 5 / 9 / 13 levels
and 0 px > 24 anywhere (`03` max 3 / 6 / 9, `04` 5 / 9 / 13; `01` and `02` show only their fixed capture artifact at an identical 66 / 36 px). The canary that sets
foam to black removes the term entirely (5,608 / 16,879 / 17,040 / 7,181 px > 24), so the uniform is live - the colour just cannot move a mix that tops out at 0.55
alpha over water. The white the eye reads as milk is the shallow band and aerial haze behind the foam, not the foam colour |
| 132 | `src/world/map.js` canopy per-instance tint spread | vegetation is the lowest rubric item (3.1) and the forest reads as one flat green, so the pass
amplified the baked per-tree tint around each stand mean (`forest` 1,667 + `broadleaf` 380) | rejected: k=2 moves 36,870 px > 24 in `04` (max 119), k=3 111,501 (max 159), k=5 162,340 (max 171), but the
crops are confetti - k=2 already has pink and navy crowns, k=3 is paint, not foliage. `01` shows only its fixed artifact (84 px, identical at every rung), `02` and `03`
0 px because the canopy is out of frame at those cameras. The canary at k=0 (all crowns the stand mean) moves 17,405 px > 24 in `04`, so the handle is live; the baked
spread is simply small (canary max 50 levels) because species tint and HSL jitter are amplified together |
| 133 | `src/world/map.js` canopy AO (world-space value noise, `uCanopyAO` 1.6) | pass 132 showed per-tree hue is confetti, so this one touches only albedo inside each crown
with two octaves of value noise at 1.2 and 3.1 cycles/m | accepted: ladder against off in `04`, the only look with canopy in frame. 0.5 moved 24,884 px > 8 but 0 > 24 (max 16);
1.0 moved 1,880 > 24 (max 35); 1.6 moved 55,145 > 24 (max 63) and reads at 1:1 and at the 1024 preview as lit and shaded stands instead of one green cushion, with no new hue.
Canary 4.0 moved 200,404 > 24 (max 191); restore 0. `01` keeps a fixed 342 px artifact at every rung; `02`/`03` 0 because the canopy is out of frame. Bench 50.1 ms median,
20 fps, 58.4 p95, 400 calls, 6319166 tris. Deployed `ccf0f755`, chunk `index-C1Cebyqg.js` |
| 134 | `src/world/ocean.js` far-haze colour (ocean-only `uHaze`) | pass 128 left visible gaps reading as cream-on-cream at the horizon, so this pass tinted only the ocean's
far haze cooler, leaving the sky's cream untouched | rejected: multipliers 0.92/0.97/0.98, 0.84/0.94/0.97 and 0.75/0.90/0.95 moved max 4 / 9 / 14 levels and 0 px > 24 in `01`-`03`
(`04` changes 0 px at every rung - no water in frame). The black canary moves 96,522 / 95,095 / 95,865 px > 24, but that is the 0.12 fresnel veil acting on the whole sea, not the
850-2600 m band: from 700 m through a 35 deg lens that band compresses into a thin strip at the horizon, so no tint of it can separate the two planes |
| 135 | `src/world/sky.js` horizon colour (`uHorizon`) | pass 134 showed the ocean side cannot part the horizon, so this pass tinted only the sky's own horizon haze
(the `smoothstep(-0.12, 0.012, h)` band) | rejected: multipliers 0.94/0.96/0.99, 0.86/0.91/0.96 and 0.75/0.84/0.92 moved max 2 / 4 / 10 levels and 0 px > 24 in `01`-`03`
(the 66 / 36 px in `01`/`02` are the fixed capture artifact, identical at restore; `04` sees no sky). The black canary moves 162,245 / 115,324 / 115,604 px > 24, so the uniform
binds - but the dome above the horizon is cloud, and the haze band is a thin strip, so the visible sky has almost no horizon colour on screen |
| 136 | `src/world/sky.js` + `src/main.js` distant mist bank (camera-following 2.6 km cylinder, `uMist` 0.6) | 134/135 proved neither existing plane can part the horizon, so this pass adds
the missing element: a soft two-octave haze band drawn at the horizon | accepted: ladder against inert. 0.35 moved 2,205 / 2,087 / 3,457 px > 24; 0.6 moved 9,561 / 17,752 / 12,949 (max 50);
0.85 moved 15,497 / 27,602 / 19,349; canary 2.0 moved 34,047 / 73,524 / 49,404; restore back to the 63 px capture artifact. `04` is 0 px at every rung - the bank sits behind that
frame. At 1:1 the band has soft top and bottom edges and reads as distance haze, not a wall; the far sea now parts from the cream sky in `01`-`03`. Bench 50 ms median, 20 fps, 58.4 p95, 401 calls, 6319358 tris. Deployed `9079074c`, chunk `index-DTjxH7uQ.js` |
| 137 | `src/dragon/cg-materials.js` body skin rim (`uRim` 1.0 on `dragon-cg-skin-v7` body + legs) | the hero is at 3.9 and its orange body reads as a flat mass
against the sea, so this pass appends a warm Fresnel edge to the skin's existing `onBeforeCompile` and leaves the membrane alone | accepted: ladder against off. 0.5 / 1.0 / 1.6 / canary 4.0 moved
3,140 / 4,032 / 4,498 / 5,202 px > 24 in `01`, 1,235 / 1,665 / 1,946 / 2,546 in `02`, 7,871 / 9,867 / 11,030 / 13,621 in `03`, 141 / 171 / 191 / 216 in `04`; restore 0-63 px (artifact).
At 1:1 the neck ridge, back and legs carry a cream edge that parts the body from the teal; 1.6 bleaches the dorsal ridge, so 1.0 ships. Bench 41.7 ms median, 24 fps, 58.3 p95, 398 calls, 6317773 tris. Deployed `decd5239`, `index-DCodVr6F.js` + `dragon-Dm7god96.js` |
| 138 | `src/dragon/cg-materials.js` head skin rim (`uRim` 1.0 on `dragon-cg-head-skin-v4`) | 137 left the rim stopping at the neck, so the skull stayed flat; this pass appends
the same Fresnel term to the head material | accepted: ladder against off. 0.5 / 1.0 / 1.6 / canary 4.0 moved 1,007 / 1,197 / 1,248 / 1,368 px > 24 in `01`, 651 / 864 / 997 / 1,309 in `02`,
1,725 / 2,214 / 2,522 / 3,232 in `03`, 2 / 4 / 5 / 6 in `04`; restore 0 in `02`-`04` and 348 px drift in `01`. At 1:1 the snout's top edge and the jaw carry the same cream line as the
neck, so the hero's lit silhouette is continuous and the mouth line stays an edge, not a glow. Bench 49.9 ms median, 20 fps, 58.3 p95, 398 calls, 6317773 tris.
Deployed `28591dad`, `index-WkoNqaC0.js` + `dragon-o1Mifnbk.js` |
| 139 | `src/world/map.js` beach wet contact band (`contactWet` 2.0-14.0 m to 1.5-7.0 m) | 04's beach reads as a mud wash reaching into the grass, and the contact darkening reached 14 m
inland | accepted: ladder against 2.0-14.0 m. 1.5-7.0 / 1.5-10.0 / 1.0-4.5 / canary 0.5-40.0 m moved 11,749 / 696 / 23,690 / 10,336 px > 24 in `04`, 1 / 0 / 212 / 336 in `02`,
55 px in `01`, 0 in `03`; restore 0. At 1:1 the brown wash retreats and more dry sand shows above the waterline; 1.0-4.5 m leaves too little wet sand and 1.5-10.0 m is still the old smear.
Bench 50 ms median, 20 fps, 58.3 p95, 401 calls, 6319358 tris. Deployed `0dff6387`, `index-Cg0rMVad.js` + `index-Cg0rMVad.js` |
| 140 | `src/world/map.js` beach damp-drift tint (runtime A/B only, no source change) | 139's finding said the brown smear came from `beachMask`'s `vec3(0.30, 0.23, 0.09)` drift, so this pass replaced that
colour and held coverage and strength fixed | rejected: no rung is decisive. Neutral-warm `vec3(0.42, 0.40, 0.34)` moved 2,349 px > 24 in `04` (max 32), cool grey `vec3(0.38, 0.42, 0.40)` moved 6,646
(max 38) but reads as grey-green and dulls the sand, neutral dark `vec3(0.30, 0.30, 0.28)` moved 137; canary black moved 10,620 (max 57), so the swap was live. `01` 55 px, `02` max 22, `03` 0;
restore 0. At 1:1 the smear survives every rung because the tint is only a 0.30 mix - the mud read is the drift's coverage, not its hue |
| 141 | `src/world/map.js` beach damp-drift strength (runtime A/B only, no source change) | 140's finding said the mud read is coverage, so this pass weakened the drift mix constant in `damp * beachMask * 0.30`
while holding tint and mask fixed | rejected: weakening is a no-op at the bar. 0.20 / 0.12 / 0.06 moved 0 / 0 / 147 px > 24 in `04` (max 13 / 23 / 32), canary 1.00 moved 14,869 (max 58);
`01` 53-55 px, `02` max 6, `03` 0; restore 0. At 1:1 the smear does not change at all, which disproves 139: the brown band is not `beachMask` |
| 142 | `src/world/map.js` dry-sand shelf on the shore band | 04's beach carries a wide olive smear where the pale sand vertex colour blends into dark green across one mesh cell, and 140-141
proved the damp drift is not the cause | accepted at 0.55: ladder against off. 0.35 / 0.55 / 0.75 / canary 1.0 moved 55,933 / 58,123 / 58,935 / 59,543 px > 24 in `04` (max 123 / 153 / 172 / 186),
2,727 / 2,880 / 2,957 / 3,023 in `02`, 0 in `03`, `01` 333 px (first-frame artifact); restore 0. At 1:1 the shelf replaces the olive smear with a cream ribbon that ends before the grass;
0.75 paints sand up to the tree line, 0.35 still leaves the smear. Bench 50 ms median, 20 fps, 58.4 p95, 401 calls, 6319358 tris. Deployed `2164430e`, `index-BakWKrpq.js` |
| 143 | `src/world/map.js` steep-face darkening (runtime A/B only, no source change) | terrain silhouette is the lowest rubric at 3.1, so this pass tested stronger value separation on steep faces
(`mix(1.0, 0.90, ...)`) to see whether landform read could be lifted without geometry | rejected: no rung reaches the bar. 0.20 / 0.30 / 0.40 moved 0 / 0 / 0 px > 24 in `04` (max 4 / 8 / 11),
canary 0.90 moved 170 (max 33); `02` max 8, `03` 0, `01` 312 px (first-frame artifact); restore 0. At 1:1 nothing changes: the visible land is either vegetated or seen flat-on, so the steep term has
almost no reach in these four framings |
| 144 | `src/world/map.js` baked canopy-shadow mask (experimental, reverted) | vegetation structure is 3.2 and 04 reads as trees standing on a bright floor, so this pass baked the placed crowns
into a 512x512 density texture and darkened the terrain under them | rejected: the mask tops out near half density. 0.35 / 0.55 / 0.75 moved 0 / 0 / 163 px > 24 in `04` (max 13 / 20 / 29),
canary 1.40 moved 23,623 (max 65); `02` and `03` 0, `01` 63 px (first-frame artifact); restore matches 0.55 exactly. At 1:1 the shade reads as faint mottling, not canopy shadow | reverted, not deployed |
| 145 | `src/world/sky.js` mist sun-side warmth (runtime A/B only, no source change) | lighting/atmosphere is 3.8 and the mist bank is one flat colour, so this pass warmed the sun-facing azimuth
with a uSunDir-driven side factor | rejected: the bank's alpha caps the change below the bar. 0.25 / 0.45 / 0.70 moved 0 / 0 / 0 px > 24 in `02` (max 6 / 10 / 14) and `03` (max 5 / 9 / 14),
canary 1.00 reached only max 19; `04` 0, `01` 310 px (first-frame artifact); restore 0 |
| 146 | `src/world/sky.js` HDRI veil strength (runtime A/B only, no source change) | 03's mauve cloud blobs looked like the HDRI veil modulating the upper sky, so this pass dialled the veil
strength at the dome | rejected: the veil is inert in these frames. 0.32 / 0.18 / 0.06 moved 0 / 0 / 0 px > 24 in `02` (max 2 / 3 / 4) and `03` (max 1 / 1 / 2), canary 1.50 max 7; `04` 0,
`01` 331-338 px (first-frame artifact); restore 0. The blobs are not on the sky dome | not deployed |
| 147 | `src/world/clouds.js` cloud density contrast 1.35 → 0.90 (fills the internal alpha holes) | the overhead puffs showed cream sky through their lobes and a knife-edge
silhouette, so the density field was compressed toward its mean instead of steepened | accepted: 1.10 / 0.90 / 0.70 moved 2,335 / 7,590 / 15,952 px > 24 in `01`, 2,288 / 11,181 / 20,787 in `02`,
1,990 / 5,559 / 9,533 in `03`; canary 2.40 12,607 / 16,744 / 8,645 (more perforated); `04` 0; restore 0. 0.70 melts the puffs together, 0.90 fills the holes and keeps the
lobes separate; visible at 900 px preview | deployed; bench 20.0 fps / 50.1 ms median, 401 calls, 6,319,358 tris |
world-projected frame, masked to dry flat ground and gated by `uGrain` | rejected: at 0.87 m tiles full strength moved 5 px > 24 in
shot 04's ground box (1,291 > 8); at 4.5 m tiles 252 > 24 / 6,087 > 8, and the 3.0 canary only 3,632 > 24 / 57,240 > 8. `01` is exactly 0
and `02` moves 0-12, so the term lives only on the woodland floor and never crosses the bar. Restore exact; reverted, no code commit |
isotropic field) so the near water breaks into wind streaks instead of round blobs | accepted: 2.0 moved 114,357 px > 8 / 32,142 > 24 in shot
02's sea box and 133,758 / 30,403 in 01, restore exact; 3.5 (25,975 > 24) and 6.0 turned the streaks into brushed silk at 1:1, so the ladder
peaks at the gentlest rung that still reads. At 1:1 the water gains a wind direction and a broken sheen; the shoreline wash and cloud shadows stay
coherent. bench 50.1 ms median, 20 fps headed, 399 calls, 6319165 tris; deployed `b617cf9a-fbdc-4816-8068-1a3a535f1a1a`, live chunk byte-identical |
sheet is lit by the rig plus the existing transmission term | accepted: an in-scene A/B on one compiled program moved 98,497 px > 8 /
67,826 > 24 in shot 03 and 37,322 > 8 / 26,404 > 24 in 01, with restore exact; the 0.25 rung (tip lift 1.0) still crossed at
40,914 > 24 but read flat at 1:1, and the 3.0 canary was brighter and flatter. The source capture matches the accepted probe
frame exactly in 02/03. At 1:1 the sheet now has a shaded root, a cream tip and readable rib AO instead of one self-lit fill.
bench 50.0 ms median, 20 fps headed, 399 calls, 6,319,165 tris; deployed `a7286df6`, live dragon chunk byte-identical,
marker present and the old expression absent from the live bundle |
on the conifer and broadleaf standard materials, laddered 0.25-0.8 with an unconditional 4.0 canary | rejected: 0.25 =
21,155 px > 8 but 52 > 24; 0.5 = 95,806 > 8, 52 > 24; 0.8 = 126,874 > 8 and 18,075 > 24, but at 1:1 the trees go milky -
every bough lifts toward the shoulder and the ice/rain/larch tints bleach before any backlight reads. Canary 4.0 =
150,700 > 24, all white; `01` moved exactly 0 px (no foliage in frame); restore 89 > 8 / 52 > 24 = pose noise. The canary
caught a sign bug on the first run: `vViewPosition` points to the camera, so the term measured exactly 0 until the view
vector was negated. Reverted. |
at z 698) | rejected: 240 = 8,029 px > 24, 300 = 8,865, 380 = 9,347 in shot `04`, all confined to the far tree band,
and 16-96 px in `01`; at 1:1 the extra streaks are visible but the same 2048 map spread over 760 m doubles the shadow
texel size and softens the near shadows the earlier passes tuned. Restore 37-55 px (noise floor). Reverted. |
75/1100 against the authored 180/1800 | rejected: 130/1500 moved only 1,428 px > 24; 100/1300 crossed the bar at
393,217 px > 24 (far band 251,468, mid 121,313, beach 20,364) but at 1:1 the cream veil flattens the canopy greens
into a low-contrast wash, and 75/1100 (635,032 px) turns the forest pale. Scene fog never reaches the ocean shader,
so shots 01-03 measured exactly 0 px at every setting - the lever cannot unify the four frames. Restored 180/1800. |
and both instanced tree materials' `outgoingLight`, laddered 0.35-2.5 | rejected: the discs sit at x -813..844,
z -797..492 and project to NDC y 1.15-1.86 or x 2.7-4.4 at shot 04 - every one is outside the frame, so the field
is 0 px > 8 at every strength. The unconditional full-land canary moved 250,925 px > 24 (106,181 forest, 65,836
meadow, max 34) and restore 0, so the multiply is live on the terrain and on both tree materials; the lever is
placement, not shading. Reverted. |
| 148 | cloud `uShade` hue toward warm grey (runtime A/B only, no source change) | the remaining mauve in 03 is the shade colour `#997691`, so the shade was walked to warm grey | rejected: below
the bar. `#9c8a80` / `#a38b76` / `#aa8c6c` moved 0 / 0 / 0 px > 24 in `02` (max 13 / 16 / 21) and `03` (max 12 / 16 / 21); canary `#8f7bb0` 0 (max 16); `04` 0;
`01` 331 px artifact at every rung including restore. The shade is composited through `uMid`/`uLit` and `baseAO`, which caps a pure hue swap at 21 levels; warming further turns the puffs brown-orange | not deployed |
| 149 | `85b6cce` | cloud alpha low edge `0.40` → `0.28` (`smoothstep(0.28, 0.60, density)`) | the 0.20-wide density band cut the puffs to a stencil edge at 1:1, so this pass widened only the low edge to give the silhouette a soft outer skirt |
accepted: 0.34 stayed under the bar (186 / 63 / 0 px > 24, max 32 / 28 / 24), 0.28 moved 5,029 / 12,606 / 1,427 px > 24 in `01`-`03` (max 49 / 46 / 40; 63,538 / 77,592 / 22,492 > 8),
0.22 moved 19,462 / 34,258 / 10,130 but spreads the veil until the cloud reads out of focus. Canary (hard cut 0.485-0.515) 11,189 / 16,368 / 5,759; restore exact 0 in all four. `04` 0 at every rung
(the look cameras' clouds all sit in `01`-`03`). At 1:1 the curled inner edge stays crisp and the outer 15-20 px feather reads as haze, not defocus; visible at preview | deployed; bench 25.1 ms median, 39.8 fps headed, 398 calls, 6,317,773 tris |
| 150 | cloud `baseAO` floor `0.40` → 0.36 / 0.30 / 0.24 (runtime A/B only, no source change) | 149 closed silhouette and 148 closed hue, so this pass took the
value lever the 148 finding named: the shade side is `uShade * baseAO`, so the floor was dropped toward black | rejected: the composite caps it. 0.36 / 0.30 / 0.24 moved 0 / 0 / 0 px > 24
(max 4 / 10 / 16; 0 / 2,414 / 79,137 > 8 in `01`, 0 / 4,283 / 194,633 in `02`). The canary at 0.10 - a near-black base - reached only 7,472 / 31,122 / 5,499 px > 24 (max 31), i.e. only a
storm-coloured cloud clears the bar; `04` 0; restore exact 0 in all four. `baseAO` scales the shade before the `uMid` mix, so most visible puff area never sees it | not deployed |
| 151 | cloud shade→mid mix curve: `smoothstep(-0.06, 0.60, ...)` upper edge → 0.48 / 0.40 / 0.32 (runtime A/B only) | 148/150 closed hue and value, so the last lever
was the curve that decides where shade becomes mid | rejected: 0 / 55 / 2,388 px > 24 (max 12 / 17 / 31); `02` 0 / 0 / 1, `03` 0 / 0 / 105, `04` 0. The lit term is bimodal, so almost
no area sits in the transition band. Canary 0.12 - shade effectively removed - moved 70,068 / 124,121 / 48,187 (max 63), and at 0.32 the crops show the puff flattened into a cream
sheet, which costs form. Restore exact 0 in all four | not deployed |
| 152 | `a3a43a9` | membrane chord response: `diffuseColor.rgb *= mix(vec3(0.70,0.52,0.40), vec3(1.10,1.05,0.99), smoothstep(0.05,0.95,uv.y))`, cache key v7→v8 | 149-151 closed the clouds, and the wing was still one flat tan fill; the journal named the baked sheet as the next material target | accepted: runtime A/B moved 5,936 / 1,403 / 15,708 px > 24 (max 77 / 75 / 85; the mild rung at 5,262 / 1,336 / 14,104), the magenta canary 42,879 / 19,767 / 116,489 and restore exact 0. The real build shows a warm inner chord and pale trailing edge at 1:1, and 20,118 px > 12 survive a 1024 px preview. Albedo is live again now that 116 removed the constant span lift, so pass 93's dead-albedo result no longer holds. Bench parity: HEAD 41.7 ms / 24.0 fps vs 41.5 / 24.1, 398 calls, 6,317,773 tris (high machine load, both runs in one session) | deployed |
| 153 | — | beach sand grain: sample the settled CC0 rock map over the dry sand between the tide strip and the meadow, laddered at 0.625 m tiles (0.12/0.22/0.36) and at 4.5 m and 9 m tiles (0.36/0.70/0.70) | 152 reopened albedo, and the dry beach is the largest unfed albedo area in 04 (the inland grain fades below 3.2 m) | rejected: the 0.625 m tiles moved max 4/7/12 levels (0 px > 24), the 4.5 m tile 13/26 (33 px > 24) and the 9 m tile 27 (66 px > 24) — monotone but capped, and the 1:1 crops are indistinguishable. The canary paints 103,485 px > 24 (max 144) in 04 and 4,390 in 02, restore is 0, so the mask is wide and the shader live; the binding limit is the source map's contrast at 50+ m, not strength. A sand pass needs a procedural full-contrast field or a nearer camera |
| 154 | — | sun-side crown warmth: tint only the normals facing the low sun (`mix(diffuseColor, diffuseColor * vec3(1.30,1.04,0.58), dot(n,sun) * k)`) on both instanced species, laddered 0.25/0.45/0.65 with a magenta canary | vegetation is 3.2 and the canopy still reads as one flat green carpet; a directional albedo tint would give lit and shaded foliage without 132's per-tree hue confetti | rejected: 0 px > 24 at every rung in `04` (max 6/10/14), 0 px in `02`/`03` and a fixed 70 px artifact in `01`; at 1024 preview 0/0/358 px > 12 and the native crops are identical. The canary moves 151,782 px > 24 (max 153), so the varying and snippet are live — the 04 camera looks down on crowns while the sun sits at 18.7°, so visible top surfaces only reach dot(n,sun) ~0.3 and the term cannot paint an area. Restore 0. Directional foliage form is the light rig's, not albedo's |
| 155 | `a954489` | cloud silhouette: the fragment alpha was clipped by the quad's inscribed circle (`if (r2 > 1.0) discard`), so every sprite — including the 600-1250 m horizon bank — read as a geometric ellipse; warp the radius with two seeded angular lobes, `r2 *= 1 + uWob*(0.55 sin(3*ang+seed) + 0.45 sin(5*ang-seed))`, shipped 0.28 | 149 closed the alpha skirt, but `02`/`03`'s giant puffs still read as flat lavender disks with perfect rims | accepted: runtime A/B in one page moved 5,471 / 9,857 / 3,006 px > 24 at 0.10, 13,326 / 20,660 / 7,481 at 0.18 and 21,767 / 31,662 / 12,503 at 0.28 (max 185 / 94 / 91); canary 1.2 63,029 / 78,118 / 37,480; restore 60 / 0 / 0 / 0. Preview >12 totals 50,755 at 0.28. At 1:1, 0.18 is still a clean ellipse and 0.28 breaks the underside into billow lumps without starfishing, so 0.28 ships; `04` is 0 (no cloud in frame), and 0.10 would have been the smallest rung if the bar were the only test. Fresh-load capture vs the probe baseline moves 29,313 / 36,943 / 29,485 > 24 with different cloud drift, not a like-for-like. Bench 20 fps, 50 ms median, 401 calls, 6,319,358 tris |
| 156 | `15e4dc0` | cloud lobe scale: the lobe field is sprite-relative, so the 600-1250 m horizon bank showed cells 1.5-2.5x wider than a near puff; normalise the field by sprite world size (`cloudDet = clamp(iScale.x / 700, 1, 2.8)` as a varying), shipped 700 | 155 broke the bank's silhouette, but at 1:1 its interior was still a stretched flat sheet | accepted: runtime A/B in one page moved 45,881 / 52,474 / 10,015 px > 24 at 700 (max 187 / 92 / 87), 54,738 / 59,180 / 25,227 at 500 and 57,304 / 66,910 / 26,127 at 380; canary 180 59,197 / 81,019 / 24,808; restore 87 / 0 / 0 / 0. 500 and 380 add cells but read busier and 380 grains into static, so 700 ships: the mildest rung that visibly breaks the sheet, leaving every sprite under 700 m untouched. The real-build capture matches at 45,869 / 52,474 / 10,015 (preview >12 31,834 / 33,938 / 6,519), `04` 0. Bench 24 fps, 398 calls, 6,317,773 tris |
| 157 | aerial perspective on the cloud layer: mix the final colour toward the scene fog/horizon colour by camera distance, `smoothstep(600.0, 2400.0, dist) * k` (runtime A/B only, no source change) | the assessment's named missing point: a 600-1250 m bank held the same contrast as a near puff while the sky behind it was already haze | rejected: the hook binds - 0.15/0.30/0.45 moved 19,782/37,421/19,443, 95,104/189,399/72,554 and 112,514/208,091/82,296 px > 24 (max 186/33/34, 189/56/57, 189/71/73), canary 1.0 142,590/236,935/92,170, `04` 0, restore 80/0/0/0 - but the look is a wash. At 0.15 the bank's mauve body already lifts to pale pink-beige, the shade base loses its weight and the cream cells merge; at 0.30 it is a milky ghost; at 0.45 nearly sky. A uniform composite mix lifts the shade side as much as the lit crown, so distance costs form instead of adding air - it erases exactly the 155 rim and 156 cell reads | not deployed |
| 158 | shade-only aerial desaturation: strip chroma from distant shade, `mix(col, vec3(lum), smoothstep(600.0, 2400.0, dist) * uAerial * shadeW)` (runtime A/B only) | 157's finding prescribed chroma rather than value, so this pass tested whether saturation could carry distance | rejected: the chroma is not there. 0.25/0.50/0.75 moved 0/0/0 px > 24 in `02` and `03` (max 5/9/13); `01` shows only the known 67-80 first-frame artifact. Even the canary at 1.0 - every distant shade fragment fully desaturated - peaks at 18 levels (191,040 px > 8 in `02`, 72,847 in `03`), and 0.75 survives only 2,558 px > 12 in `02`. The mauve shade is already near-neutral, so its chroma budget cannot reach the 24-level bar at any strength | not deployed |
| 159 | dappled sunflecks on the forest floor: additive warm patches keyed to the terrain's `broad`/`mid` fields, masked to dry land above the beach (`diffuseColor.rgb += vec3(0.20,0.21,0.14) * gapN * mask * k`) (runtime A/B only) | 109/110 rejected the contact field on area, so this tested the complementary cue - light patches instead of darker ground - on the same floor | rejected: the floor is behind its own canopy at `04`. 0.25/0.40/0.55 moved 0/15/1,055 px > 24 (max 17/25/33; 4,404/9,702/12,730 > 8); the canary at 0.90 - a bright additive field - reached only 6,298 px > 24 (max 51, 16,971 > 8), and 0.55 survives 3,628 px > 12 in a 1024 preview. Restore 0 in `04` and 0 in `01`-`03` either way (the 86 px in `01` is the known first-frame artifact). The visible ground between crowns is too small a fraction of the frame for any strength to reach a real area, confirming 109/110 from the light side | not deployed |
| 160 | dragon albedo chroma: luminance-preserving saturation lift on every dragon material's diffuse, `mix(vec3(lum), diffuseColor.rgb, uSat)` at `#include <color_fragment>`, laddered 1.15/1.30/1.45 against `reference/dragon.png` (runtime A/B only) | item 4: the painting's body is rust (#c8662a chest, #a35a32 back) while the hero renders pale sand | rejected: 1.15/1.30/1.45 moved 85/2,034/16,507 px > 24 in `01`, 372/5,590/10,662 in `02`, 5/5,474/35,374 in `03` (max 186/56/73); canary 2.2 49,340/30,551/133,136; restore 43/0/0. At 1:1 the lift warms the membrane from cream to orange - away from the reference, whose membrane is cream - while the body barely moves, so chroma is the wrong axis. (The first run used an undeclared uSat and returned four identical rungs; the canary rule caught it and the re-run declares the uniform.) | not deployed |
| 161 | per-surface rust on the body: luminance-preserving hue shift toward rust on every dragon material except wing/membrane/eye/horn by name, `mix(diffuse, vec3(lum) * vec3(1.45,0.78,0.48), k)`, laddered 0.20/0.35/0.50 (runtime A/B only) | 160 showed global chroma is the wrong axis; this tested the body alone against `reference/dragon.png` | rejected: 0.20/0.35/0.50 moved 0/1/156 px > 24 in `02` and 0/1/4 in `03` (max 15/29/45 and 13/35/48); the canary at 0.90 - a near-total rust recolor - reached 32 px > 24 in `03` (max 72) and 1,707 in `02`. The body is a minority of the hero frame, so a per-surface body recolor cannot clear the area bar at these cameras. The name mask also could not run: all 18 dragon materials report `name === ''`, so every one was tinted. The skin is a distinct MeshPhysicalMaterial whose program key is `dragon-cg-skin-v8-rim`, the only reliable handle for a future per-surface pass | not deployed |
| 162 | — | display-space halation: a 12-tap golden-angle ring around already-bright pixels (`uHalation`) | rejected, twice. Threshold 0.62 sits under this frame's sky/water display luminance, so 0.25 lifted the whole picture to milk (821k / 958k / 880k px >24). Raised to 0.95 and laddered 0.15-1.5, and **every rung was pixel-identical** (2,571 / 1,596 / 2,397 / 0) because the only pixels above 0.95 are already clipped at 255, where added light cannot move a value. Ships at 0; a glow needs a scene-referred bright pass, not a display-space one |
| 163 | — | sun direction (`?sun=`): ahead-low, ahead-right, near head-on | rejected: the wok backlit-street lesson does not transfer. Ahead-low (`-0.78,0.22,-0.55`) moved 148k / 85k / 127k / 212k px >24 but the 1:1 hero crop is nearly indistinguishable from the shipped light; ahead-right (`0.78,0.22,-0.42`) warms the hero and shifts the palette; head-on (`-0.2,0.35,-0.92`) flattens the cloud layer to cream and erases the 155/156 silhouette work. The hero is already effectively front/side lit and its pale membrane does not turn into a silhouette. Shipped direction kept |
| 164 | `src/look.js` + `src/main.js` display-space contrast (`uContrast`, shipped 0.18) | accepted after the S-curve failed: `c*c*(3-2c)` at 0.18 / 0.28 moved a mean 3.9 / 6.0 levels and 0 px >24 because the frame lives in its bright shoulder. `pow(c, 1+k)` is the lever that reaches the mid-tones: 0.10 / 0.18 / 0.28 moved 1.39M px >8 at every rung, max 9 / 16 / 24, and 0.18 deepens the sea and canopy while keeping the pastel key. 0.28 removes that key. Accepted at 0.18 even though it does not cross 24 alone |
| 165 | `src/look.js` display-space saturation (`uSat`, shipped 1.18) | accepted: 1.10 moved 0 px >8 (max 7), 1.18 moved 83,516 >8 in the hero (max 17), 1.26 moved 322k >8 and 2,429 >16 (max 24); the 1.8 canary moved 445k >24, i.e. candy. 1.18 is the mildest rung that reads as richer water without leaving the palette |
| 166 | `src/look.js` accepted combination (contrast 0.18 + sat 1.18) | accepted: each lever alone peaked under the 24-level bar (max 16 / 17), but together they clear it where it matters: 22,668 / 13,809 / **66,768** / 2,484 px >24 against the pre-pass capture (max 28-31). At 1000 px the sea holds a deeper teal, the sun path warms, and the cloud lobes keep their silhouette. Bench parity: 381 calls, 6,273,895 tris, 5.47 ms submit, 60 fps rAF, 0/120 frames over 25 ms; `npm run build` passes |
| 167 | `src/look.js` + `src/main.js` scene-referred glow in the linear grade pass (`uGlow`, 12-tap golden-angle ring, threshold 1.0) | rejected: the hypothesis was that 162 failed only because it ran after ACES on clipped pixels, while the half-float grade target still carries the sun, glints and foam above 1.0. The hook binds - 0.35 / 0.7 at threshold 1.0 move `02` 36,115 / 43,427 px >24 (max 185 / 197), and 0.7 at threshold 0.8 moves 126,667 - but the look is a wash. At 1:1 the change lands on the broad foam sheets and the sun band, softening crest detail instead of adding a light source; `01` / `03` move only 154-457 px and `04` is 0. The frame's above-1.0 energy is low-frequency, so a compact ring has nothing to bloom and only veils what it samples. Ships at strength 0 (branch skipped); a real bloom needs a downsampled bright-pass chain and a scene with compact highlights |
| 168 | `src/look.js` grade vignette 0.22 -> 0.30 / 0.38 (runtime A/B, no source change) | rejected: the frame is evenly lit into the corners, so this tested whether a stronger photographic edge adds focus. 0.30 moved 8,152-15,083 px >8 but max 12; 0.38 moved 113,883-165,132 >8 and max 23-24 with 0 px >24. The gradient is smooth and broad (only 11,714-21,528 >16), a corner darkening rather than a decisive shape, and under the 24-level bar at every rung. Shipped 0.22 kept |
| 169 | `src/look.js` + `src/main.js` display-space clarity (1-px unsharp mask, `uClarity`) | tested, not shipped: 0.15 moved max 21-24 levels (0 px >24), 0.30 moved 69-181 px >24 (max 42-49), 0.50 moved 529-1,797 (max 65-71). At 1:1 the hero membrane and scale edges gain only slight definition at 0.30 and begin to halo at 0.50; four extra taps per pixel were not worth it while the frame was being paced for lag. Ships 0; the lever is available |
| 170 | `src/main.js` (uncommitted) cloud coverage | each authored puff now draws a second lobe, so the old 84-puff budget became ~168 billboards and closed the sky again; drop the authored count to 60 high / 42 low while keeping the layered lobes | accepted: look-loop against the current 84-puff baseline moved 114,498 / 93,064 / 106,389 px >24 in `01`–`03` (max 245; `04`'s 68,930 is the known capture/streaming drift, not a cloud frame). At 1024 preview the horizon bank separates into distinct puffs with open peach sky instead of a near-continuous ceiling; 385 draws, 6.45M tris, 5.18 ms submit, 4.00 ms/step, 60 fps, 0/120 >25 ms | local, not committed |
| 171 | `src/dragon/display.js`, `src/world/collision.js`, `src/main.js` (uncommitted) | performance/stability: reuse a proven-clear presentation certification within one fixed-step pose; remove per-triangle arrays and closure allocation from the terrain sweep; cache each terrain plane's norm; keep the forest colour but remove canopy and understorey shadow casters | kept: the collision floor/sweep hot path disappeared from the 900-step CPU profile (profiled ms/step 16.51 -> 4.69; live simulation 4.49/4.63 -> 4.31/4.40 ms). Same-frame shadow A/Bs moved 389 and 1,569 px >24 in 1.44M, while the removed casters cost ~5.5 ms of forced-sync shadow time. The 300-frame live check passed: DPR 1 8.30 ms, DPR 2 median 16.80 / p95 22.10 ms, 0/300 over 25; 387-391 draws, 6.36M tris. A longer 600-frame run still caught 2/600 marginal >25 ms cadence frames (median 16.70, p95 21.40), so pacing is improved but not fully green; no resolution cut was applied. `flytest` passes; `worldtest` is 22/23 (one atlas-travel heading assertion, all collision/landing/pickup checks pass); `npm run build` passes | local, not committed |
| 172 | `src/world/map.js`, `src/main.js` (uncommitted) | performance: split the 1,700-instance conifer layer into 320 m world-space `InstancedMesh` chunks with per-chunk bounds and frustum culling; keep the original map-wide source hidden so the async coast loader can still compact it, then rebuild the chunks when the coast settles; make the caster pass cover every chunk | kept: post-coast population is 1,654 instances in 19 chunks, an exact count match. At the open-water camera the source submitted 6,360,673 tris / 376 draws; chunks submit 2,207,713 / 375, with all 19 chunks culled and no forest contribution (the 273 px difference is the same HUD/noise seen between two identical source frames). At the woodland camera the scene crop is exactly 0 px >24 against the source and 0 px against culling-off, while 82,024 invisible forest tris are culled; 245 -> 256 draws. Two 600-frame live runs both passed: DPR 1 median 8.30 / p95 9.30 ms, DPR 2 median 16.70 / p95 17.60-19.70 ms, 0/600 over 25 in both; 398-417 draws, 3.00-3.81M tris. `npm run build` passes; `flytest` passes on rerun (one prior run tripped the sprint assertion at 17.6 < 20 m/s without a flight change); `worldtest` remains 22/23 (landmark heading only) | local, not committed |
| 173 | `src/world/map.js`, `src/main.js` (uncommitted) | performance: reuse the spatial-chunk builder for the 380-instance broadleaf layer on a 640 m grid, keeping the source hidden and culling off-camera rainforest crowns; generalize the caster pass to every `*-chunk` mesh | kept: 380 instances in 6 chunks, exact count. At the open-water camera the source submitted 1,846,113 tris / 236 draws; chunks submit 1,642,433 / 235, with all six chunks culled and an exact 0 px scene-crop difference; 203,680 tris and one draw are removed. At the woodland camera the source/chunk scene crop is again exactly 0 px >24, at 3,537,004 -> 3,536,468 tris and 255 -> 259 draws: four extra draws on land for 536 culled tris, but no visible cost. Fresh 600-frame check: DPR 1 median 8.30 / p95 8.90 ms, 0/600 over 25, 405 draws, 3.59M tris; DPR 2 median 16.70 / p95 17.50 ms, 0/600 over 25, 415 draws, 2.32M tris. `npm run build` and syntax pass | local, not committed |
| 174 | `src/world/map.js`, `src/main.js`, `tools/forest-chunk-regression.mjs` (uncommitted) | performance/stability: give conifer chunks a 276-triangle far mesh against the 1,440-triangle near mesh, selected only when the whole chunk is beyond 650 m, with a 590 m exit for hysteresis; rebuild both sets after the async coast compaction; add a browser regression that proves source-to-chunk transforms/colours are lossless and that each pair selects exactly one mesh | kept: post-coast 1,654 instances match exactly across 19 near + 19 far chunks; 380 broadleaf remain in 6 chunks. At a 420 m camera the high view submits 3,770,802 -> 3,131,766 tris / 427 draws (639,036 removed, 17.0%) and a 190 m camera 3,764,878 -> 3,358,642 (406,236 removed). Against all-near, the 650 m high-camera frame moves 11 px >24 / 1,030 >8 (max 39, mean 0.04) of 1.44M; midfield moves 4 px >24 / 51 >8 (max 29). The shipped woodland camera keeps 13 distant chunks on the far mesh with 0 px >24, and the water camera also remains 0. A forced-sync A/B did not separate frame time from noise (near median 5.31 ms, LOD 5.18 ms), so only the triangle reduction is claimed. 600-frame live check passes: DPR 1 median 8.30 / p95 9.30 ms, 0/600 >25, 409 draws, 1.91M tris; DPR 2 16.70 / 18.30 ms, 0/600, 402 draws, 1.95M tris. `forest-chunk-regression`, `npm run build`, syntax and `git diff --check` pass | local, not committed |
| 175 | `src/dragon/dragon.js`, `src/main.js` (uncommitted) | performance: hide the 22 subpixel claw meshes on each far-LOD ambient dragon beyond 180 m, restore them inside 180 m with a 220 m exit; the near hero and its display clones are untouched | kept: at the hero water camera the frame drops 373 -> 307 draw calls (66 fewer) and 1,800,353 -> 1,796,393 tris; a same-page hidden-vs-visible scene crop is exactly 0 px >8/>16/>24. Forcing the far claws visible restores all 66 calls. A close pass restores 22 claws on the approached ambient dragon while the other two stay hidden and the main dragon keeps 22. Forced-sync alternation measured 5.13/4.99 ms with claws and 4.92/4.89 ms without (about 0.15 ms). The 600-frame live check passed on rerun (DPR 1 median 8.30 / p95 10.20 ms, DPR 2 16.70 / 17.70 ms, 0/600 over 25, 349/342 draws), after one prior run caught 1/600 DPR-2 frame. `forest-chunk-regression`, build, syntax and diff check pass | local, not committed |
| 176 | `src/world/map.js`, `src/main.js`, `tools/forest-chunk-regression.mjs` (uncommitted) | performance/stability: give the 380 broadleaf crowns a 136-triangle far mesh against the 536-triangle near mesh, selected with the same 650/590 m per-chunk hysteresis; extend the regression to prove both LOD copies are lossless and halve the triangle cost; make the shadowless predicate cover `-chunk-far` | kept: 380 instances in 6 near + 6 far chunks, 203,680 -> 51,680 tris over the whole layer (74.6% removed). At a 1.25 km camera framing three far chunks, 4 pairs select far and the scene drops 1,856,870 -> 1,816,470 tris (40,400, 2.2%) at an unchanged 368 calls; a same-page A/B moves 10 px >8, 0 >16/>24, max 14, mean 0.00. The predicate fix removes shadow casting from the six far broadleaf chunks (the forest far meshes were already rebuilt after the caster pass). `forest-chunk-regression`, build, syntax and diff check pass. 600-frame check passes on the clean rerun: DPR1 8.30 / p95 10.30 ms, 0/600, 341 draws, 2.79M tris; DPR2 16.70 / 20.00 ms, 0/600, 351 draws, 2.68M tris. One prior run was browser-contended at DPR2 (49.90 ms median, 316/600) and was discarded | local, not committed |
| 177 | `src/dragon/dragon.js` (uncommitted) | performance: frustum-cull each whole background dragon with a conservative local bounding sphere; the near hero is exempt, their simulation and detail state is unchanged, and a close pass restores the full mesh set | kept: at the hero camera all three far animals were outside the frustum yet still submitting 34 meshes each; actor culling drops 306 -> 204 draws and 1,185,833 -> 1,023,365 tris (102 draws / 162,468 tris). A same-frame off-screen A/B is exactly 0 px >8/>16/>24. An 80 m close pass keeps the approached animal visible with all 56 meshes; 24 orbit views report 0 false hides. Build, syntax and diff check pass. 600-frame check passes on rerun: DPR1 8.30 / p95 10.10 ms, DPR2 16.70 / 17.90 ms, 0/600; the first run caught 3/600 DPR-2 frames and was rerun | local, not committed |
| 178 | `src/main.js` (uncommitted) | performance: keep the hero's eyes, teeth, tongue, mouth and 22 claws receiving light and shadow but out of the shared shadow-map caster pass; display clones copy the flags | kept: 70 -> 39 hero casters; at the hero camera 204 -> 173 draws and 1,023,365 -> 1,006,485 tris (31 shadow draws / 16,880 tris). Same-frame A/B max 4/255 at hero and 1/255 in the close head view, 0 px >8/>16/>24. Build, syntax and diff check pass. Two 900-frame runs: DPR1 8.30 / p95 9.0-9.9 ms, 0/900; DPR2 16.70 / p95 17.9-18.0 ms, 1/900 in each run. The isolated 25 ms-class frames are 0.11% of 900 and no sustained lag appeared, but the strict zero-hitch gate remains open | local, not committed |
| 179 | `src/dragon/dragon.js` (uncommitted) | performance: keep the 9 facial micro meshes on background dragons visible to 500 m, then hide them with a 560 m exit; the 22 claws keep their earlier 180/220 m tier, and both sets restore in full on approach | kept: at 200 m the approached animal still renders 34 meshes including all 9 facial pieces; the previous 4 px near-range difference from the 180 m tier is avoided. At 650 m with two far animals visible the frame is 296 draws / 1,740,554 tris; forcing the facial tier back on makes 314 / 1,763,754 (18 draws / 23,200 tris, 9 per animal). The same-frame 650 m A/B moves 1 px >8 / >16 / >24 (max 57, mean 0.00). An 80 m pass restores the approached dragon to 56/56 meshes and 31/31 micro meshes. Build, syntax and diff check pass. Two 600-frame live checks were sparse but not green: DPR1 8.30 / p95 9.60-10.30 ms, 0/600 both; DPR2 16.70 / p95 18.30 ms with 9/600 and 5/600 over 25 ms. No sustained lag, but the strict zero-hitch gate remains open | local, not committed |

## Look table and loop (2026-11-15)

- `src/look.js` is now the one owner of the sun, lights, exposure, fog, grade and post finish. `?look=prev` is the pre-pass table, `?look=0` renders the raw composer, `?sun=x,y,z[,intensity]` moves the key, and `?fx=contrast:0.18,sat:1.18` overrides one flat name. `window.__lookSet({...})` applies a rung to the live page.
- `node tools/look-loop.mjs --out DIR --ladder "contrast:0,contrast:0.18" --labels base,c018 --crops` captures the same four lenses at every rung **in one page, on one compiled program**, which is what makes a rung comparison honest. The DOM overlay is hidden by default (`--hud` restores it): the fps readout was contributing a constant ~2.5k px >24 to every diff.
- `node tools/look-diff.mjs A B` reports mean, >8 / >16 / >24 and max with no image dependency (Chrome canvas). `--diff` writes amplified PNGs.
- Raw-vs-grade is one flag: with the neutral path corrected, `?look=0` against the shipped look moves 624,735 / 738,817 / 674,062 / 85,705 px >24 in `01`-`04` (max 48-49), so the finish is a frame-wide grade rather than a micro-tone. The first measurement (1.16-1.22M) was taken while `?look=0` still carried the accepted contrast and saturation: the neutral table had been cloned from the updated one. A baseline flag is only as honest as its neutral state.

## Findings

- **A display-space bright pass cannot bloom clipped highlights.** Above the threshold the pixels are already 255, so a ladder changes nothing; below it, the whole pale sky contributes and the term veils the frame. Halation needs a scene-referred bright pass before the tone map, not a post-ACES ring.
- **A ring glow needs compact highlights, and this frame has none.** The scene's above-1.0 energy is broad foam sheets and the pale sky band, so a 12-tap ring averages across a sheet and returns a uniform lift: it softens the crests and adds milk instead of light. Moving the same ring before ACES (pass 167) only changes which values feed it; the filter, not the space, is the limit. A bloom here needs a downsampled bright-pass plus a scene with small bright sources.
- **Two sub-threshold grade levers can compound past the bar.** Contrast 0.18 alone peaked at 16 levels and saturation 1.18 at 17, yet together they move 66,768 px >24 in the hero: the power curve darkens the mid-tone, then saturation spends the chroma that darkening leaves behind. Grade these together, not one at a time.

- **Altitude kills small detail.** At ~96 m over 26 m water, sub-10 m detail
  does not clear the bar; only large-area changes do.
- **Bake beats post for cost.** Passes 45/46/49 are load-time bakes and cost
  nothing per frame; draw calls and triangle counts are unchanged.
- **Depth-only contact AO does not survive this framing.** At 0.42 strength it
  moved ≤ 1,211 px > 24 (invisible); at 1.1 with a tighter divisor it darkened
  the whole frame and haloed trunks. Every pixel has depth variation and the
  term has no normal to separate contact from slope, so it fails in both
  directions. three's `SSAOPass` would re-render the scene twice and cannot fit
  the frame budget.
- **Baked contact works where screen-space AO did not.** Pass 52 writes the
  apron into terrain colour at load, so it is free per frame, has no depth
  noise to fight, and its radius is in metres rather than pixels — which is
  why it clears the visibility bar at 96 m. Anything contact-shaped should be
  baked, not post-processed.
- **Ground detail reads only where the floor is open.** Pass 53 moved 30–42k
  px > 24 in the coastal meadow shots but only 540 in the woodland wide, where
  canopy covers the floor. Judge ground-material passes on `01`/`03`.
- **Bakes tuned to the wrong range do nothing.** The floor ramp was written for
  0.010–0.060 while the splatted crown density actually runs 0.008–0.042, so
  the bake removed only ~10% and the floor stayed lawn-bright. Retuning to the
  measured distribution, and letting green and blue fall faster than red, is
  what made pass 54 read at all.
- **Deadwood contact cannot be baked into this framing.** Pass 55's oriented
  aprons moved ≤15 px > 24; the log mesh and its cast shadow cover the contact
  and the visible fringe is too narrow. Unlike the outcrops, there is no
  exposed seating to darken, so the deadwood item is closed.
- **The flat sea was the palette, not the shader.** The ocean already had
  depth-driven shallow, foam and wash; its offshore tones were pale mint.
  Deepening `deep`/`mid` moved 300–551k px > 24 at no frame cost.
- **The capture camera is now frozen.** The look shots had been rotating their
  offset by the dragon's bank, and the page often loads past the requested
  sim time, so every run framed a different pose. Passing `upright` to
  `__view` pins the camera in world axes; identical builds now match camera
  arrays exactly, and only the wing flap differs: **7,175 / 4,938 / 15,874 /
  617 px > 24** is the pose-noise floor. A world pass has to beat that, and
  `04` is the cleanest probe.
- **Bloom and small lighting moves are below that floor.** The bloom diff was
  entirely on near-white highlights; a 25% ambient cut measured 6,978 in `01`
  against a 7,175 floor. The 30% cut that did show was too dark for the pastel
  sky, so key:fill stays at 2.85 / 1.5.
- **Stand tint needs a bigger lever than a tint.** At 190 m the fbm band moved
  only `04`, and its crops read the same; the canopy's problem is silhouette
  and lighting, not per-crown hue.
- **The membranes are front-lit in every look shot.** Doubling the directional
  transmission and lifting the Fresnel rim moved 24 px > 24 in `01` and zero
  elsewhere: the low sun puts the lit face toward the camera, so `trans` is ~0
  and the rim only exists at the silhouette.
- **Litter needed the ramp, not another tint.** Lowering the canopy ramp to
  0.006–0.032 and deepening the darkening to 0.60/0.70/0.84 moved 18% of `04`
  by 8–24 levels — enough to read as forest floor, without touching the coast.
- **The hero wings are not the procedural membrane.** The membrane meshes are
  visible, carry the new shader and valid rib/span UVs, yet forcing their
  albedo magenta changed 0 px in `03`/`04` and 3 px in `02`: an authored wing
  surface covers them. Membrane material work cannot move these shots, so
  identify the mesh that actually draws the wing before the next attempt.
- **The display clone was dropping every CG material hook.** `Material.clone()`
  does not copy `onBeforeCompile`, so the dragon the player sees had stock
  parameters only; the vascular membrane, hide banding and eye shading lived
  on the source meshes. Copying the hook and cache key onto the clone put the
  pattern back on the wing — passes 61 and 63 could never have shown it.
- **Shader micro-contrast cannot save the wing at chase distance.** Widening
  the vein masks and adding a 0.6 chord warmth moved 1 px > 24 in `03`; the
  sheet is dominated by its vertex-colour wash and emissive term, so the next
  membrane attempt has to change the baked palette in `parts.js`, not the
  shader.
- **Baked mottling still is not structure.** Per-web tone offsets (±8.5%) and
  a wider trailing rim changed 16k px >24 in the hero, yet the wing's mean
  level stayed at 176.7/176.8 and the crop read as faint unevenness. The sheet
  needs a directional form cue — a cross-web gradient or real secondary veins
  — not random tone.
- **`04` is not a stable look frame.** Its 59k px >24 came from foreground
  conifers vanishing between runs, not from the membrane; treat `04` as a
  streaming-stability check, not a look measurement.
- **A directional cross-web gradient is the cue that survives.** Alternating
  ±9% across each web read as curvature at 1000 px and moved 16.3k px >24 in
  `03` — the first membrane change that reads at chase distance.
- **The arm sheet needs no stronger gradient.** Raising its amplitude from 0.18
  to 0.30 moved 0 px in `02`/`03`; the shared gradient already reads across the
  plagiopatagium.
- **A capture started while sources are being written can serve an old bundle.**
  Pass 68's first capture was pixel-identical to pass 64 even though pass 67 was
  committed; rerunning after the tree settled produced the pass-67 frame. Land
  an edit, then capture in a separate command, and treat an exact-zero diff as
  a stale-build signal.
- **Aerial perspective has to start in the mid-ground.** The water held full
  turquoise to the horizon, so the sky change read as a paper cut-out. Pulling
  the sea haze in to 450 m and the horizon tint to 850 m changed 26–31k px >24
  and made the distance recede without touching the near water.
- **Pass 70's fog was out of range, not missing.** Dropping the range to
  300–2600 m changed nothing because the woodland's visible ground sits
  150–800 m from the camera, nearly all of it before the fog start. With
  180–1800 m the same scene fog moves 63k px > 24 in `04` and leaves the near
  canopy untouched: terrain and foliage do take scene fog.
- **Land haze has to start inside the shot.** At 180 m the far rainforest
  crowns sit in a cream veil and the near floor does not change; at 300 m the
  change was invisible. Fog costs nothing here — same 396 calls, 41.7 ms.
- **Capture pose is now deterministic.** `__pose` with a fixed stroke collapses
  run-to-run diffs from tens of thousands of pixels to 0–24, so the old pose
  noise floor no longer applies to new captures. `04` still swaps between two
  world-load states (a few tree tips, ~728 px >24); keep treating it
  separately.
- **Pass 67's gradient is real under the pose lock.** Removing it from the
  accepted build changes 7,264 / 4,757 / 16,265 / 728 px >24, reproducing the
  accepted row with the wing stroke frozen. The live fan gradient stands.
- **Sun geometry is fixed and low** (`SUN_DIR` in `main.js` is
  `(-0.78, 0.30, 0.42)`, ~19°; the palette copy is ~14°). A water sun path
  cannot be captured with a downward camera; ocean shots need a horizon
  framing or a style cheat.
- **Capture framing drifts ~25 px** vertically between runs (`04` reports
  60 fps in both), so full-frame alignment is unreliable and crops are the
  honest comparison.
- **Stochastic re-rolls confound diffs.** Any placement change re-rolls
  every downstream random draw (tints, scales), so the pixel diff mixes
  structure with reshuffling.
- **Post chain** is only `RenderPass → grade → OutputPass`: no AO, DOF, bloom.
  Rocks already carry CC0 diffuse/normal/ARM maps; terrain, trees and props
  are vertex-colour (terrain smooth-normal, foliage/rocks flat-shaded).
  `environmentIntensity` is 0.18.
- **The look server only serves the files it is told to.** The override list
  carried `src/world/ocean.js` but not `src/world/clouds.js`, so every cloud
  shader edit was served from worktree B: the first capture diffed at exactly
  zero. A zero diff against an edit that should render is a stale-source
  signal, not a result — add the file to `tools/look-server.mjs` and recapture.
- **The cloud layer was below the noise floor, not missing.** Deepening the
  shade alone moved 45k / 15k / 56k px > 8 but 0 px > 24: the puffs sat a few
  levels from the sky. Clouds need a value change (the base AO floor), not a
  stronger tint.
- **A 900–2000-unit billboard is a wall.** Those quads spanned 60–135° of the
  frame in the horizon bands and merged into one mauve sheet. Cutting the
  horizon band to 650–1350 and the mid band to 320–720, and pushing the mid
  band past 900 m, produced discrete puffs and visible open sky between them.
- **Keep the dep cache warm through a pass.** Restoring `.look-cache/deps`
  between runs forces Vite to re-optimize and reload the page, which detaches
  Puppeteer mid-capture; restore it only when the pass is over, at commit time.
- **The white cloud cap is the lit mix, not the crown.** Moving the crown term
  onto the sun-facing normal still read the same in the crops:
  `mix(col, uLit, smoothstep(0.54, 1.02, lit))` already takes sun-facing lobes
  to `uLit`, so the extra crown only adds a few levels. The cap is correct
  lamping; shape problems need silhouette or coverage, not another highlight.
- **`instanceCount`, not the band, decides what sky you see.** The layer builds
  all 260 puffs, sorts them far→near, then sets `instanceCount = count` (118):
  only the farthest 118 draw. The close band at 260–600 m and the near half of
  the mid band are past the cap. Folding the close band into the mid band is a
  no-op — 0 px against HEAD — because those instances never reach the screen.
  Read `instanceCount` and the sort before tuning a band.
- **`p72e` is not a valid baseline.** A fresh HEAD capture differs from it by
  7,208 / 4,738 / 16,273 / 619 px > 24 — the pass-67 wing-gradient signature —
  so that capture lost the display-clone material hook. Pass 73's 16k was this
  drift, not the crown. Recapture HEAD when the harness may have served a stale
  display module; compare only captures from the same source session.

- **Swell was in the colour, not the surface.** The body already mixed a
  slow `fbm` swell, but the normal and `chop` only sampled 6–18 m noise, so
  the near sea read as one tiled carpet. Feeding 55–90 m noise into the
  normal (slope 0.72 / 0.62) and `chop` is what widens the sun path and
  breaks the repeat; a colour-only swell cannot do it.

- **The instance cap hid a one-shell sky.** Building 260 candidates and
  drawing the farthest N meant every visible puff sat at 2.2–3.8 km: no mid
  layer, no near layer, one distant wall. Generate exactly `count` and spend
  it 52/36/12 across horizon, mid and low-near. The near band must stay low
  (y 90–250 at 520–1040 m); overhead close billboards are the dark ceiling.

- **The smoke was the alpha ramp, not the octaves.** The three fbm fields
  average toward 0.5, so `smoothstep(0.40, 0.62, density)` turned every
  billow boundary into a gradient. Expanding the composite 1.35x around its
  mid value, steepening the lobe field symmetrically and sampling detail at
  q*9.2 gave distinct cauliflower cells at the same coverage; tightening the
  rim feather to 0.80 did not expose the billboard ellipse in the rim crops.

- **The straight cloud base was the sea, not the shader.** A horizon billboard
  is 250–900 tall against a 90–250 m center, so its lower half sank below y=0
  and the opaque, depth-tested ocean sliced it on the horizon line. A
  noise-shifted rim fade moved 129 px > 24: those pixels were never alpha.
  Keep the sprite top and clamp `sy` to `top - 40` so the base sits above
  water and the alpha fade, not the sea, ends the cloud.

- **The shade side is one value because nothing varies it.** Density and the
  billow normal already carried the cell field, but colour only read `lit`,
  so every shaded lobe sat on the same `uMid`. Reusing `micro`/`lobes` as a
  shadow mask darkened cells on the anti-sun side with no new noise and no
  change to the lit cap.

- **The cream under the puffs is not the puffs.** Two tint attempts (a p.y
  ramp and a lit-weighted mask) moved at most 15 levels: the cream sits
  behind the sprite and shows through the alpha fade, so no colour inside
  the shader can reach it. Thickening the condensation base is what makes
  the underside read as cloud: 5.2k-7.6k sky px > 24, max 52.
- **Global diff counts were animation, not look.** The recurring
  7,230 / 4,736 / 16,287 px > 24 sat at y 250-650 on the dragon and its
  wake, and `04-woodland-wide` moved 618 px on every capture. Sky-row
  counts (y < 300) are the honest signal and `04` reads 0 when the change
  is sky-only; use them from now on.

- **A cloud shadow has to start dark to survive the aerial mix.** At
  strength 0.42 the patches peaked at 12 levels and vanished; at 0.9 they
  read as soft teal shadow on the water. The ocean mixes 55-95% haze by
  1900 m, so a shadow that must read at 1 km starts well above its target.
- **Pose phase can shift between capture runs.** Some pairs repeat the
  7,230 / 4,736 / 16,287 / 618 pattern (dragon and wake, y 250-650);
  others diff to 0 in `04`. Judge water changes on dragon-free crops, not
  the full-frame total.

- **Water-space dapple cannot survive a kilometre of aerial mix.** A
  thresholded cell mask (7.5 cells per km) and a 2.2x boundary warp only
  moved the patch by at most 25 levels over a broad area; no lobe edge
  survives to 1:1. If the shadow should dapple, the shape has to come from
  the cloud's own density mask, not from noise sampled on the sea.

- **A flat cream ribbon reads as untextured sand, but big damp blotches read
  as mould.** The mid/fine fields at 50% and 32% looked like stains; the
  broad/mid sheets at 30% read as wet sand. The mask also has to reach the
  whole visible beach (1.2-10 m here) - the first pass stopped at 6.2 m and
  moved only 975 px along the waterline.
- **`04`'s forest region is not a clean control.** It contains the dragon
  silhouette, so judge this material on the beach and water ROIs.

- **The "foam ribbon" in `04` is a one-pixel edge, not a foam band.** A
  column across the waterline reads sand (201,188,153), one pale pixel
  (200,206,198), then water. There was nothing to break: the first attempt
  (reach +/-1.7 m, intensity +/-25%) moved 3 px > 24. Widening `washW` to
  3-22 m is what creates a surf band at all.
- **Widening the band beats modulating a hairline.** 816 px > 24 and 3,157
  px > 8 along the two shore ROIs, with 0 offshore; the edge reads as surf
  at 2x but stays conservative at 1:1.

- **A 1-6 px band has no room for along-shore structure.** At `04` the pale
  surf is 1-6 px wide (0.4 m per pixel at 300 m), so a wider/narrower
  stretch is a couple of pixels. The 0.72-1.34x width gate moved 0 px > 24;
  the 0.48-1.03x gate reached 366 px > 24 only by making the east band
  thinner than pass 84. Variation needs a wider band - a lower camera or a
  shallower beach - not a modulation of a hairline.
- **A narrow bright lip reads softer than a broad pale apron.** Cutting the
  foam to a 1.3-3.5 m lip at 0.62-0.92 mix dropped a sampled waterline
  column from (203,212,209) to (155,189,181): under a pixel of coverage the
  lip blends into sand, while the accepted 22 m apron at 0.6 mix still reads.
  The band's presence, not its peak brightness, is what survives the range.

- **The near cloud bank casts onto land, not onto the water the shots
  frame.** The seven shadow centres are the near sprites themselves
  (-569,267 / 703,395 / -813,492 / ...), which sit over the beach and
  shallows at z 250-500. Raising strength 0.9 to 2.4 and the footprint
  0.95x to 1.5x only produced a broad 10-17 level tint over 86,711 px of
  `02` water, 0 px > 24: the ocean sees the skirt, never the core.
- **A baked mask is easy; a visible shadow is not.** The canvas bake worked
  on the first run (three clusters, 14 lobes per puff, mean 25/255, bound and
  sampled in the page), but modulating a 10-17 level effect cannot cross a
  24 level bar. Place and strengthen the shadow before giving it structure.

- **The cloud body is the shade term, not the mid.** Most cloud fragments
  resolve with low `lit`, so `mix(uShade * baseAO, uMid, ...)` leaves the
  shade dominant: moving `mid` by 20 levels changed the sky 0 px > 24, while
  the same amount of work on `shade` moved 62k-131k. Tune the shade.
- **Tone mapping compresses the sky about 2:1.** #b08caa with AO 0.50 peaked
  at 16 levels, #a5829d/0.44 at 27, #997691/0.40 at 35, #8d6a84/0.36 at 44.
  The last crosses the bar hardest but turns pastel cumulus into storm mass,
  so the accepted point is the one that keeps the key, not the biggest delta.

- **Sky edits were never reaching the renderer.** `tools/look-server.mjs`
  overrode `main.js`, the dragon, `map.js`, ocean and clouds from this tree,
  but not `sky.js`, which was served from B. Pass 88's rim was byte-identical
  across two tunings because the file was never loaded. `src/world/sky.js` is
  in the override set now, and the rim moved 21,007 px in `01` the moment it
  was.
- **The cream band splits at y 250: sky above, water below.** Per-row means
  in `01` (x 0-440) show the dome ending at y 246 and the water shader's
  saturated `uHaze` fill taking over to y 285. Both halves are the same
  colour, which is why the seam has no line.
- **A horizon rim reads as a bar, not depth.** Served, the rim grades rows
  186-246 by 13-22 levels and is decisive at 1:1, but pairing it with a cream
  sea inverts the seam; cooling the far water to meet it merges both into one
  flat blue-grey slab from the cloud base to the water. At ~2.5:1 compression
  every gradient tried in this zone flattens.
- **The wing is made of emissive and sheen, not albedo.** A 26% albedo
  gradient across the membrane moved 49 px by >16 and none by >24. Its value
  comes from `emissive #fff1dc * 0.18`, `sheen 0.46`, `clearcoat 0.22` and a
  fresnel add; any wing work has to move those, not `diffuseColor`.
- **The wing sits in the tone-map shoulder, so half-measures read as
  nothing.** Cutting the glow 0.18 -> 0.10 moved 1,019 px by >16; cutting it
  to 0.02 moved 15,270 px by >24. The first step only walked the sheet down
  the shoulder, the second dropped it out of clipping and the span/vessel
  ramp appeared.
- **The membrane's ripple existed but was never wired for the webs.**
  `parts.js` grew that term precisely because one sag dome lit every panel as
  a flat plane, but `_memOpts` passed only `sag: 0.46` - the arm sheet had
  `ripple: 0.13` all along. At 0.16 on the webs it still moved 51 px; at 0.40
  it moves 6,421 px and the panels bow. The fold has to be comparable to the
  sag, not a detail on top of it.
- **The membrane's albedo is not what you see.** A 34% occlusion band
  multiplied into `diffuseColor` moved exactly 0 px, and the shader was
  verifiably in the compiled material (`ribDist` present in the fragment
  source, cache key `dragon-cg-membrane-v4-false-5`). The same band scaled
  into `outgoingLight` - which carries sheen and clearcoat - moved 6,278 px.
  Tone work on the wing has to touch the outgoing light, not the albedo.
- **Display clones do keep the shader.** `Material.clone()` drops
  `onBeforeCompile`, which looked like the reason shader edits vanished, but
  `display.js` re-attaches the hook and the cache key. The capture path is
  sound; the dead term was the albedo.
- **A capture can silently serve the previous module.** A pass-94 run rendered
  the pass-93 tree with no rib AO and produced a diff indistinguishable from a
  real one (16,992 px, same bbox as the 16,969 px change it should have
  contained); an unchanged re-capture came back byte-identical to `p93b`
  (0 px). Fetch the served module and grep for the marker before trusting a
  diff.
- **The vein tree was only ever an albedo wash.** Moving its wide halo
  (`vVeinHalo`) into `outgoingLight` at x0.80 is the first time the vascular
  pattern shows at all: 11,950 px in the hero wing. Same lever as the rib AO.
- **The membrane has two working levers, not four.** Emissive and
  `outgoingLight` move thousands of pixels; albedo (pass 93) and now sheen /
  clearcoat move none. Pushing a knob to both extremes in one paused scene
  (0 vs 1) costs a minute and proves a lever dead before a capture is spent.
- **A stale capture now identifies itself.** The shot tool records the
  membrane's program cache key and a hash of its compiled fragment shader, so
  a report that ran the previous module is visible in its own output instead
  of only in a diff that looks like a real change (pass 94).
- **Cross-run captures carry a ~7,000 px noise floor; an in-scene A/B is exact.**
  Two captures of identical source (p95, p96) differ by 7,148 px in the hero
  wing, because the animal's state at `__setTime(8)` depends on how many
  real-time frames ran before the tool took control. Swapping the shader
  literal inside one paused scene instead: the same value twice is 0 px, so a
  diff then measures the change and nothing else.
- **The membrane's normal is another dead lever.** At 2.5x relief the vessel
  walls move 16 px; at 5x, 110 px. A sub-millimetre height cannot bend a normal
  enough at this tessellation, and the sheet's light is emissive plus
  `outgoingLight`. Four of the six surface knobs on this material do nothing.
- **The ground is compressed, not under-detailed.** Multiplying the terrain
  shader's albedo by anything from 0.40 to 1.60 inside one paused scene moves
  the rendered ground by at most 28 levels, and a 26% global darkening never
  crosses 24. Ground passes have been modulating a channel the tone map has
  already crushed, which is why they need 30k+ px to register and why fine
  detail disappears at 96 m. To move terrain off 3.0, change what lights it,
  not its albedo.
- **Measure at the camera that will judge the shot.** The floor test ran on
  shot `04`'s exact camera, so a change that only read in a crop would have
  shown there; it did not.
- **The pastel wash was the tone-map shoulder, not the palette.** A 10% exposure
  cut moved 0 px > 24; 1.12 -> 0.80 moved 812,592 at the same camera, and mean
  R/G/B fell from 104/136/111 to 83/115/92. Terrain looked compressed because it
  was: every ground pass was fighting a curve that had already flattened the top
  of the range.
- **Lighting multipliers compress with it.** Sun x0.6 moved 1,477 px > 24
  (max 29) and hemisphere x0.6 moved 80, so neither substitutes for correcting
  exposure.
- **Workers rejects any asset over 25 MiB.** Two dev artifacts in `public/`
  blocked the deploy: `courtyard35/source.zip` at 76 MB (provenance only) and
  `asset-trial-env1/coast_rocks_02.bin` at 35 MB. The archive now lives in
  `archive/`, and `tools/prune-deploy-assets.mjs` drops anything over the cap
  before `cf deploy --prebuilt`, printing what it removed.
- **The landform field needed landform scale and real amplitude.** At ~550 m
  wavelength, +/-10-18% moved at most 9 levels even at 0.80; at ~200 m and
  +/-45% it moved 10,874 px > 24. A smooth field's rendered contrast scales with
  amplitude times gradient, so "subtle" ground structure is invisible at this
  framing.
- **The exposure fix did not resurrect the rejected passes by itself.** The same
  field still moved 0 px at 0.80 until its frequency and amplitude changed, so
  the compression finding holds for smooth low-amplitude fields rather than for
  all albedo work.
- **Albedo was hidden by the old curve, not dead.** At 0.80 the membrane's
  albedo at x0.5 moves 59,431 px in the hero wing, where pass 93 measured 0 on
  the 1.12 curve. Sheen (0 -> 1) still moves 0 px and clearcoat 0 -> 1 moves
  270, so those two stay dead, and the earlier "four of six knobs do nothing"
  count is superseded.
- **The transmission gain does nothing at this framing.** 0.24 -> 0.38 -> 0.52
  moved at most 1 px > 24 in the wing: shot `03` does not look through the sheet
  at the sun, so `trans` is near zero. That lever belongs to backlit framings.
- **A shader A/B can fail silently.** A malformed replacement emitted a
  four-argument `mix()`, the program failed to compile, Three kept the old one,
  and the diff was exactly 0 px while the probe counted 16 applications. Print
  the replaced line and watch console errors in the probe.
- **The wing's structure lives in `outgoingLight`.** Deepening rib AO moved
  14,571 px; the same order of change to albedo or vein tint moved hundreds.
  Shade the bays, not the sheet.
- **`vMemUv.x` is the span; `vMemUv.y` is the chord.** Step probes at 0.5 (0.30 on one
  side, 1.0 on the other) put the uv.x boundary along the span and the uv.y boundary
  along the chord. So the emissive "span" lift has always ramped leading edge ->
  trailing edge, not root -> tip, which is why the wing stayed flat along its length
  through a 5x lift ramp.
- **0.58 is the ceiling for the root shadow.** Root values 0.74 / 0.58 / 0.44 moved
  0 / 11,511 / 20,953 px > 24. 0.44 wins on pixels and loses the look: the inner bay
  goes dull brown and the translucent read dies.
- **The shore texture had a free channel.** The ocean reads only `.rg` of the
  heightfield, so alpha carries the waterline field and the terrain samples it
  per fragment. That keeps a 12 m band crisp even though the beach mesh is far
  coarser than the band.
- **Height-keyed wet bands cannot survive this beach.** The old tide strip keys
  off world Y 0.3-2.1 m, which is a two-pixel sliver at the waterline. Alpha
  thresholds measured 1,484 px; re-packing alpha as linear metres and sizing the
  band in metres took the same change to 14,962.
- **Full-frame diffs cannot measure terrain.** Shot 01 moved 13,189 px between
  two builds that never touch the water, because the ocean's chop advances on
  real time. Only the in-scene A/B, contact on versus off in one paused scene,
  was exact.
- **`vShoreContact` saturates across the whole coast.** Painting red wherever
  it exceeds 0.5 covers 162,042 px of the `04` coast box: this landmass is a
  strip within about 40 m of water, so the mask cannot separate beach from
  forest. Any band keyed on it is either everywhere or nowhere.
- **The beach has no room for a second band.** Waterline alpha puts the
  visible sand within about 10 m of the water, which the pass-102 wet band
  already owns. A canopy band at 10-18 m lands on forest floor under canopy and
  moved 0 px > 24; at 18-28 m it is off the land entirely.
- **A shader A/B needs an unconditional canary.** Two probes this session
  reported `hit` while the screen still ran the old program: one injected a
  literal backslash-n and the shader failed to compile, the other reused a
  program cache key across variants. Three zero readings looked exactly like a
  dead lever until an unconditional paint proved the recompile reached the
  screen. Put the canary, a unique key per variant and the swapped line in the
  same probe.










- **Captures since pass 89 render a different environment.** Serving
  `sky.js` from A also brought A's palette into `attachEnvironmentToSky`, so
  `p87e` -> `p90base` shifts 7,258 px in `01` and 5,968 px in the hero wing
  with no look change at all. The shipped game always used A's palette, so
  the new capture is the honest one: `p90base` replaces `p87e` as the
  reference for later passes.
- **The horizon sits in the tone-map shoulder.** A 42-level palette move
  (#f9ecd2 to #bcd5cc) renders as 24 levels, so this zone cannot be pushed
  past the bar by colour alone. It needs a distance ramp or a bright rim line
  inside the water shader.

- **The sea's colour is set by the fresnel haze, not the palette.** `vCrest`
  sits near 5, which pins
  `mix(uDeep, uMid, smoothstep(-2.10, 0.55, crestMod))` at 1, so `uDeep` never
  reaches the screen: x0.66 moved 63 px > 24. `uMid` x0.82 peaked at 25 levels.
  Cutting the haze from 0.34 to 0.12 moved 113,114 px: the pale veil, not the
  water colour, was flattening the sea.
- **Water needs the in-scene A/B too, for the same reason as terrain.** The
  chop scrolls on `uTime`, so two captures of one build differ wherever the sea
  is in frame. Its four-shot frames are for the journal, never the measurement.

- **The membrane's emissive lift is weak per unit.** Moving the ramp to the
  span axis at its old 0.30-1.60 range moved 53 px; at 0.14-2.80 it moved
  2,783 (specks along the ribs); only at 0.06-4.00 did it reach 42,487. `lift`
  is 0.085-0.130 linear under `sheetGlow * trans * 0.24`, so tone mapping keeps
  swallowing small changes.
- **A wrong-axis ramp can ship invisible.** The comment said span, the code
  read the chord, and the render looked fine; only the A/B exposed it. Change
  the axis and the strength together, then measure.

- **Cloud shadows never reach the shipped frames.** `uCloudShadows` carries seven live discs at strength 0.9, their centres over the island at z=250, while every look pose frames water beyond z=700; replacing the final output with `shade` painted 0.0 across the whole sea in `01` and `03`. A top-down capture at a disc centre saturates to 1.0, so the shader works and the journal's previous "pale flat blobs" note was a misattribution.
- **The pale sea is not a shading constant.** Shallow-crest wash, the 450 m aerial ramp, the broad specular sheen, chop brightness and a halved fresnel veil all move under 24 levels (max 29). The next water work needs a new term or geometry, not a retune of the existing ones.
- **The visible clouds are their lit crowns.** Desaturating the HDRI veil moved 2 levels; the cloud `uShade` uniform, baseAO depth and self-shadow cells moved 12-16. At these poses the mauve base is barely on screen, so cloud colour work must target the lit branch.
- **The frozen-frame noise floor is 53 px.** Two captures of one unchanged pose differ by 53 px > 24 (max 175) from the HUD's FPS text; any A/B under ~100 px is noise, not signal.

- **Swell height is the sea's strongest shading signal.** A wind-row noise term at +/-27% peaked at 21 levels because fbm clusters near 0.5, while the same nominal amplitude on `vCrest` reached 43 at x0.16 and 84 at x0.26. The sea's palette is narrow, so only terms coherent with the displaced geometry clear the bar.

- **The look never frames the sun.** In the hero pose the camera sits at
  (31.4, 99.7, 683.4) looking along (-0.32, -0.25, 0.91) with a 35.2 deg lens,
  while the measured sun is (-0.834, 0.321, 0.449): 42 deg off-axis, with the
  flat-sea mirror point at NDC (1.51, -0.49). Shots `01` and `03` face the
  sun's side but never its azimuth; `02` looks +x and `04` looks -z, both away.
  Any sun-anchored water cue lives off the right edge, so the next water work
  needs a cue that does not require the sun in frame, or a look reframed toward
  it.

- **An int literal silently kills the ocean program.** Inserting
  `float spread = 12 + dist * 0.08;` into the fragment shader is a GLSL ES 1.00
  type error; three then draws nothing for that material, so the sea disappears
  and every variant shot is identical to the background - the first ladder
  showed 920,728 "changed" px that were only the missing water. Patch floats
  (`12.0`), gate each variant on a runnable program and two identical frames,
  and keep the canary unconditional, or a compile failure reads as a huge win.

- **A prop hides its own ground contact at these cameras.** The contact field
  lights 5.5% of the island and 44,421 px of shot 04's ground box, yet the
  visible part of each disc is a crescent at the trunk or boulder base: the
  crown and the rock occlude the ground they stand on at a 35 deg overhead
  view. Only 101 px crossed 24 levels at 0.75. Contact AO under trees and
  rocks is not in frame at ground level, so that item retires for the terrain
  channel.
- **Ground contact also fights the tone map.** At 0.75 the field halves the
  floor colour at each core, and the rendered ground still moves at most 31
  levels; the same compression that defeated pass 97 leaves a soft multiply
  on the terrain under the bar unless it covers a landform-scale area.
- **7.6 m terrain vertices cannot carry contact.** The mesh is 232 segments
  over 1,760 x 1,840 m, so pass 52's baked aprons can only move whole
  vertices. The per-fragment field in pass 109 is the right resolution but the
  wrong place; a retry belongs on the prop's own lower surface.

- **Contact AO is closed at the four look cameras, on both channels.** The
  ground field covers 44k px of shot 04, but the props occlude their own
  footprint, so only a cuff at each base survives (max 31 levels, pass 109);
  the prop-side term is bounded by the 507 px the saturated canary moves,
  which is every crag foot in frame (pass 110). Contact needs a camera low
  enough to see the ground where things meet it, not another strength or
  another channel.
- **Both rock families had already spent the foot.** Outcrops bake `darkCol`
  0.62 into their lower vertices and the spires bake `(1 - hN) * 0.35` plus a
  waterline `wet` lerp, so AO on top lands on the darkest pixels in the frame.
  Read a prop material's own ramps before adding contact to it.
- **The grade needs a shader-sized ladder.** A 6% gamma moved 155k px > 8 and 329 > 24; 12% moved 1.37M > 8 and still
  337 > 24; only 20% crossed the bar (419k > 24). ACES flattens small mid-tone moves, so grade steps have to jump in ~8%
  increments, and the first sub-bar step is indistinguishable from the HUD floor.
- **A gamma uniform is the cheapest frame-wide lever left.** One `pow` per pixel, same 396 calls and 6,317,580 tris, and the
  in-scene A/B restores to exactly 0 - which neither the ground channel nor the prop foot could offer at these cameras.

- **Terrain detail normals are hidden by the canopy, not the tone map.** A CC0 normal sample perturbing the ground normal in shot 04
  moved 0 / 49 / 315 / 897 px > 24 at strength 0.30 / 0.60 / 1.00 / 1.50 (max 24 / 62 / 84 / 131), while the canary covers
  7,155 px of the same box. The visible ground between crowns is a few percent of the frame, so normal-led ground work needs the
  beach or a lower camera - the same area problem as passes 109-110. Also: anchored on a line inside `if (bank > 0.001)`, the same
  patch moved exactly 0, so anchor a terrain patch after the bank block's closing brace.

- **Cloud shadows are off-camera on every look surface.** The eight near discs sit at x -813..844, z -797..492
  (radii 163-269 m) while shot 04 looks south from z=800 at the coast around z=400-600: their centres project to NDC
  y 1.15-1.86 or x 2.7-4.4, all outside the view. Pass 106 measured the same field at 0 px on the sea, so this closes
  cloud-shadow work at the four looks for both land and water - the bank is north of the island and the cameras face
  south. A negative-strength canary that paints the whole land moved 250,925 px > 24, so the land patch itself was
  live; do not rebuild it, and do not expect a strength ladder to help.

- **Scene fog is land-only and washes rather than separates.** A 100/1300 range crosses the bar (393,217 px > 24
  in `04`) but the cream mix lifts the mid-ground canopy into a flat veil; the canary at 0/60 moved 817,901 px, so the
  fog object is live. The ocean carries its own haze uniforms, which is why `01`-`03` measured exactly 0 px at every
  setting: one atmospheric lever can never move the sea and the land together at these cameras. Do not retune the
  scene fog; the far band already sits at its authored aerial and the only ranges that cross the bar read as fog.
- **The hero casts no shadow at the look altitude.** `dragonShadow.visible` is false in all three dragon shots: the
  animal sits at y 94.6 with ~121 m of air under it, past the 85 m cutoff that fades the contact shadow out, and
  `uOpacity` stays at its 0.35 fallback. The soft dark patch under the animal in `01`-`03` is the sea's own swell
  tone, not a cast shadow, so there is nothing to sharpen there and no wing silhouette to recover at this altitude.

- **The shadow box already follows the animal, and `shadowMap.enabled` is not a usable toggle.** The sun's rig sits
  at target (26, 55, 698) with +/-170 m, a 2048 map and 20-900 depth; turning `renderer.shadowMap.enabled` off moved
  exactly 0 px because the programs were compiled with the shadow defines, so that probe is a false negative. The
  honest gate is collapsing the shadow camera to +/-1 m, which moved 108,379 px > 24 in `04` - shadows are present
  and doing real work. Widening the box to +/-380 m moved only 9,347 px > 24 and halves texel density, so the far-band
  gain is not worth the near softening: do not retune the shadow box for coverage.

- **Foliage transmission has no leaf to transmit.** The conifer (1,667) and broadleaf (380) instanced meshes are merged
  solid boughs carrying vertex colour, with no alpha cards and no leaf-scale geometry, so a facing term can only lift a
  whole tree silhouette. At 0.8 that lift saturates the species tints to milk (126,874 px > 8) before it reads as
  backlight, and at 0.5 it stays under the bar (52 px > 24). Keep the canopy matte; the missing vegetation points are
  geometry (leaf cards, per-leaf normals), not shading. The canary paid for itself: with `dot(normalize(vViewPosition),
  sunDir)` the term is identically zero because that vector points at the camera, so every variant was byte-identical
  and only the unconditional canary exposed it.

- **A constant emissive term is a rig-independent fill.** Pass 116's membrane lift reached 4.0 at the tip and sat *after* the
  transmission term, so it flattened the sheet at every sun angle; removing it moved 67,790 px > 24 in the hero crop while the
  transmission (0.24) and rib AO underneath were already correct. Before adding another scattering term to a thin surface, check
  whether a constant fill is masking it: the wing's flat cream read was never missing transmission, and the 0.25 rung that still
  crossed the bar was the least visible of the ladder at 1:1.

- **An isotropic detail field reads as cloth, not water.** The sea's chop was sampled at one scale on both world axes, so from 121 m at 700 m
  range the surface resolved into round soft blobs. Stretching only the across-wind axis to 2.0 turned them into streaks and moved 32,142 px > 24
  in shot 02's sea box; 3.5 and 6.0 keep moving pixels but read as brushed silk, so the ladder does not reward more. Check the anisotropy of any
  detail field before adding another octave: direction was the missing cue, not amplitude.

- **1k CC0 normals are mip-flat at the look range.** At 150 m the woodland floor resolves about 3.6 px/m, so a 0.87 m tile is
  three pixels and the GPU picks a mip where the normal map averages to flat; a 3x canary produced almost no pixel change. Even 4.5 m
  tiles at full strength moved only 252 px > 24. Ground micro-relief is the wrong lever for these frames: if the floor needs 1:1 texture
  it must come from albedo (colour survives mips better than normals) or from props/geometry, not another normal sample.

- **Albedo survives the mip; normals do not.** Pass 118's normal grain died at 150 m because a 1k map mips to flat, and pass 119's albedo
  grain at the same 4.5 m tiles lived - but only at ±52%, because diffuse colour is multiplied before lighting and tone mapping, so ±21% linear
  shifted the final pixel by at most 11 levels. Match the amplitude to the linear-to-display curve, not to the texture contrast you expect to see.

- **The backlit key hides the sky's real state.** All four looks point away from the sun, which is why the set never shows the blank sky, the
  disc-less `sky.js`, or the pancake clouds. A sun-facing frame is only worth adding once the sky has a disc and the cloud layer has volume; framing
  alone makes those three problems the subject of the shot. Also: an NDC in-frame test must include the projected depth sign, or it happily selects
  cameras pointing away from the thing being framed.

- **The cloud shadows are authored in the wrong place to matter.** The sea has carried soft ellipse shadows since long before this loop, and the
  looks never showed one: all seven ellipses sit around the map origin, 1.2-1.4 km from the z 620-800 look area. So the fix is not to extend the field
  to the land (pass 121's 0-px result) but to make the shadow field follow the cloud bank the camera is actually under, or the looks will keep their
  flat, uniformly lit water no matter how many shading terms the shader gains.

- **Cloud shade is capped by bank placement, not by selection.** All seven shadow-casting puffs sit 740-1520 m from the look camera and their
  34% multiply lands on water that is already 55% haze, so the ceiling is single-digit levels even at a 1.6x canary. The looks cannot get cloud shading
  without putting clouds nearer the camera, and `clouds.js` deliberately keeps near puffs above the horizon rather than overhead. That is an art-direction
  choice, not a shader miss, so the cloud-shadow thread is closed. Fixed-length uniform arrays also need padding: an undefined slot throws on write.

- **Height-keyed terms are gated by where they were authored.** Pass 123's foam had existed for a long time and was invisible in every look because its
  threshold was set against open-ocean swell (2.35 m) and the island water never gets there. Any term keyed to `vCrest`, wave height or slope needs its
  actual range measured at the look cameras, not assumed from the shader's home sea. A uniform gain is the cheapest way to find out whether a dormant term
  is dormant or merely wrong.

- **Breakup multiplies a broad mask, so it can only make mottling.** The foam's coverage comes from `vCrest`, a smooth sum of six swells, so any lace
  inside it inherits that breadth: at 2 m the fields alias below a pixel at 700 m, at 5 m they read as lace over one continuous sheet. Separated caps need
  per-crest localization - the ridge itself (slope across the wind crossing zero at height), not another noise field. Carry `grad` out of the vertex shader
  as a varying and gate foam on the ridge, rather than lacing the height mask again.

- **Capture order can fake a restore failure.** The first screenshot of a session differs from every later one by the HUD fps line (62-556 px, fixed after
  the first frame). Pass 123's restore read 0 only because the baseline was not the first capture; mask the HUD box in diffs or recapture the baseline last.

- **A crest is a zero of the wave gradient.** Foam localization did not need a new field: `length(vGrad)` is bimodal - near zero on a crest top, above 0.06
  through every wave face - so one smoothstep width selects crest lines for all six swells at once. Because it narrows an existing mask instead of adding texture,
  it cannot alias at distance, which is exactly what pass 124's added lace did. Gate masks shrink; they do not decorate.

- **Depth-keyed seabed cues live in a strip.** The ocean's coast tint spans 1.5-17 m, but the look cameras see that whole range compressed into a narrow band
  at the shoreline: a term keyed to the first 3.4 m owns a few pixels even at 3x gain. Caustics, seabed texture and shallow scatter need a camera low over the
  beach (a look change), not another shader lever inside the same four frames.

- **The swash is already as deep as its pixels.** Coast work keeps landing on the same spit: at the four looks the shoreline is a small islet in `04` and a
  sliver at `02`'s right edge, so reach, width and tongue amplitude only thicken the one line that is visible. That is now three coast passes (103, 126, 127) whose
  mask was thinner than the change; the remaining coast points need a beach-level look, not another ocean term.

- **The sky dome is real but mostly behind the clouds.** Repainting `uZenith` red moves only 73 px > 24 in shot `01`: the cloud layer owns nearly all of the
  upper frame, and the gaps that do show sky are near the horizon. Any sky shader term - cirrus, sun disc, gradient, rim - has to be judged against that occlusion
  first, or it reads as a no-op. Repaint a palette uniform to test dome visibility before tuning the term.

- **A pre-ACES multiply is a weak colour lever.** The grade's split-tone acts on linear light before the ACES curve: channel factors of +/-7% at 2.5x strength
  move at most 11 display levels, and 0 px > 24 in any look. Colour separation that is supposed to read at preview scale has to happen after the tone map (or in the
  scene's albedos), not as a multiply in the linear grade. The grade's gamma pass worked because it is a power curve, not a channel gain.

- **Colour separation lives after the tone map.** The same +/-10% channel factors reached at most 11 levels before ACES and 24-186 levels after `OutputPass`.
  The grade's linear stage is for power curves (pass 111's gamma), not channel gains; display-space grade belongs in a pass after `OutputPass`. The bar also
  matters: 1.2 (max 22) was invisible, 1.8 (max 186) reads at preview scale.

- **The milk is not the foam colour.** Tinting the foam to 0.78 of its value moves at most 13 levels at its own pixels: the term is mixed at 0.55 alpha over
  water, and the bright field the eye reads around it is the shallow colour plus aerial haze, which the foam never touches. Fixing the milk means moving the
  water's shallow/haze palette or the wash alpha, not the foam tint. The canary at black is the proof the handle reaches the frame.

- **Per-tree hue is not canopy depth.** Amplifying the baked instance tint turns a flat green roof into confetti before it turns it into a canopy: the same scale
  multiplies species tint and per-tree HSL jitter, so k=2 already shows pink and navy crowns. The flatness is intra-crown shading, so the next vegetation lever needs
  per-vertex normal/occlusion variation inside each crown, not per-tree colour. Also: at the four looks only `04` has canopy in frame.

- **Canopy depth is albedo noise inside the crown, not hue between trees.** Two octaves of world-space value noise at 1.2/3.1 m, weighted 1.6x, darken crown albedo
  down to 0.36 and the roof splits into lit and shaded stands; per-instance tint (132) made confetti at the same scale. Low-frequency albedo noise survives ACES and the
  grade, so it reads as form rather than grain. At the four looks only `04` has canopy in frame.

- **The far sea is a strip, not a field.** The 850-2600 m aerial band is only a few pixels tall at the look cameras, so tinting the ocean's `uHaze` by 25% moves 0 px > 24
  (max 14) even though the black canary paints 96k - that canary is the fresnel veil over all water, not the far band. Horizon separation has to come from the sky side or
  from the veil itself, not the ocean's far-haze colour.

- **The horizon has no surface left to paint.** Ocean far haze (134) and sky horizon colour (135) both bind - their black canaries move 96k-162k px - yet neither moves 24 levels
  at a 0.75 tint. From 700 m the far sea is a strip and the dome above it is cloud, so the horizon line is not a paintable band at these cameras. Separation needs a new element
  (a drawn mist layer or a post effect), not another colour on the existing planes.

- **The horizon needed a drawn element.** After 134 and 135 both bound and moved under 24 levels, a 2.6 km camera-following cylinder at 0.6 clears the bar on three looks
  (9.5k-17.7k px > 24) and reads as haze at 1:1: the band's soft top and bottom keep it from looking like a wall. The existing planes had no visible band to paint; the new
  geometry did, and `04` confirms it is a world element (0 px there because it sits behind that frame).

- **The rim belongs on the body, not the wing.** The membrane is already self-lit cream; the missing separation was the orange body's silhouette. A Fresnel edge at 1.0 adds
  ~10k px > 24 in `03` and ~4k in `01` without touching any colour, and 1.6 is the bleach point at the dorsal ridge. The rim lives in the `dragon` chunk, not the entry chunk:
  verify both files on a deploy, not just the index bundle.

- **The hero's lit edge has to be continuous.** A 1.0 rim on the head adds ~2.2k px > 24 in `03` and closes the seam 137 left. The head's area is small, but the eye follows the
  edge across the neck, so it is decisive at 1:1 - the same test pass 110 failed because no edge was visible at all.

- **The mud on the beach is the damp-drift band, not the contact band.** Tightening `contactWet` to 7 m exposes more dry sand and cleans the waterline, but the brown smear above it
  survives because it comes from `beachMask`'s 0.30 brown drift (`vec3(0.30, 0.23, 0.09)`). Attack that tint next; the contact band is now sized correctly.

- **The beach mud is coverage, not hue (140).** Recolouring the damp drift only moves 2-7k px > 24 and the smear survives; cooling it turns sand grey-green. The next pass should cut the drift's
  coverage or strength (`damp * beachMask * 0.30`), not its colour.

- **The damp drift is not the beach mud (141).** Weakening `beachMask`'s drift to 0.06 moves 147 px > 24 and the smear survives unchanged, so 139's guess was wrong. The brown band above the
  sand is the terrain's sand-to-grass vertex-colour blend on the slope, not the shader drift. Read that colour ramp next rather than re-tuning beachMask.

- **The beach mud was the vertex-colour ramp (142).** A shader-side height band at 3.2-4.6 m, mixed toward pale sand at 0.55, resolves the smear that 139-141 chased in `beachMask`; the fix
  needed no geometry or vertex-colour change. This closes the 139-141 thread - the damp drift and contact band are now both correctly sized and the shelf defines the beach edge.

- **Terrain silhouette will not come from shading (143).** The steep-face term barely moves the four looks (0 px > 24 at 0.40; canary 170), so value separation cannot lift the 3.1. Raising it
  needs a landform feature - a ridge silhouette or aerial perspective - not another shader constant. Close this thread.

- **A baked canopy mask needs denser splats (144).** At a 7.5 m splat radius and 512 resolution the mask peaks near 0.5, so 0.75 shade still moves only 163 px > 24 and reads as mottling. The next
  attempt should splat crown-scaled radii (or both tree sets), or use a real shadow map; do not ship the current mask.

- **Mist warmth cannot reach 24 levels (145).** The warm tint shifts the low-alpha bank by under 20 levels even at canary because alpha, not hue, carries the band; stop tinting the mist. Its form
  has to come from alpha or geometry.

- **The mauve blobs are not the sky veil (146).** Dialling the HDRI veil to 0.06 changes the 03 sky by 2 levels, so the blotches come from the cloud meshes (`src/world/clouds.js`), not the dome.
  Read that cloud layer next instead of the sky shader.

- **Cloud colour is capped (148).** The shade hue can only reach 21 levels because it is mixed into `uMid`/`uLit` and `baseAO`; the mauve read is structural in the composite, not one palette value.
  The cloud-form lever that did clear the bar was the density fill (147). Colour passes on the puffs are exhausted; leave the palette as is.

- **Cloud A/B must run in one page (149).** Re-loading the page per variant reseeds the cloud field: the first 149 run had a "restore" that moved 7,350 / 5,483 / 16,397 px,
  and every later variant shared a 454 px offset in `04`. Patching the live `clouds` ShaderMaterial with a unique `customProgramCacheKey` per variant made restore exactly 0.
  Any future shader A/B that reloads must prove restore = 0 before its ladder means anything.

- **Cloud shade is capped on both axes (150).** Hue tops out at 21 levels (148) and the `baseAO` value floor at 16 (150); even a near-black base only reaches 31, because the shade is
  multiplied before the `uMid` mix and most visible puff pixels are lit side. The next cloud lever has to move the mix curve between shade and mid (the `lit` response), not either endpoint.

- **Cloud shading is closed (151).** Silhouette (149), hue (148), value (150) and the mix curve (151) are all measured. The cloud is a flat-lit composite: shade and mid meet on a
  narrow bimodal rim, so only removing the shade side entirely moves a real area, and that flattens the puff. Further cloud work has to replace the composite, not tune it.

- **The membrane's albedo came back to life (152).** Pass 93 measured a colour band at exactly 0 px while the same band in `outgoingLight` moved 6,278; after 116 removed the constant span
  lift, a chord multiply moves 5.9k/1.4k/15.7k px > 24. A dead albedo was a property of the self-lit sheet, not of the material. Re-test albedo before treating a surface as unlit.

- **The dry beach is tone-capped like the clouds (153).** A canary proves the beach mask covers 100k px, but sand grain from the
  CC0 map saturates around 27 levels even at 9 m tiles: mip averaging at look range leaves the cream ribbon one flat tone. More strength
  cannot recover contrast the source no longer carries.

- **Crown direction cannot be warmed at these cameras (154).** The woodland camera looks down on the canopy while the sun is 18.7° high, so the
  visible top faces get dot(n,sun) ~0.3 and a warm albedo tint peaks at 14 levels even at 0.65. Like the steep faces (143) and the contact AO (109-110),
  the frame offers the term almost no reach: the flat look is the light rig's doing, not a missing albedo direction.

- **The puff's rim was its quad (155).** The alpha was discarded on the quad's inscribed circle before the density field could end it,
  so no lobe, shade or alpha work could break the ellipse: the near bank was always a clean lavender disk. Warping the radius by two seeded
  angular lobes fixed the silhouette without new noise, and the rung that reads at 1:1 (0.28) is stronger than the rung the bar alone would pass.

- **A billboard's detail scale is not a camera property (156).** The lobe field was sized in sprite UVs, so the same puff showed fine cells up close and
  half-metre mush at the horizon; normalising by `iScale.x` made the bank carry the same world-scale cauliflower as the near puffs. The clamp matters: unclamped,
  near sprites would resolve into static.

- **Aerial perspective is not a uniform mix (157).** Mixing the whole cloud composite toward the horizon colour also lifts the shade side, so a far bank gains air
  by losing the lit-crown/shadowed-base split; at 0.15 the mauve body is already pale pink-beige. Any revisit must act on the shade/tint only (desaturate far puffs without
  lifting their value) or on the lit term alone, never on the composite.

- **Cloud shade has no chroma budget (158).** A full desaturation of every distant shade fragment moves at most 18 levels, so aerial perspective cannot be built from
  saturation here; 157 already showed the value route lifts the base and flattens the crown. Distance air is closed for this material unless the shade colour itself is
  re-authored, not filtered.

- **The forest floor cannot be framed through its own canopy (159).** Even a 0.90 canary of additive sunflecks paints 6,298 px > 24 in `04`; the ground visible between
  crowns is a thin minority of the frame, so floor-level material work cannot clear the bar from the four look cameras. That is the same wall as 109/110, now hit from the light
  side instead of the shadow side.

- **The hero's gap to the reference is per-surface, not chroma (160).** A uniform albedo saturation lift warms the membrane toward orange while the pale body barely moves;
  the painting wants the opposite - a rust body under a cream membrane. The body's authored albedo is already near-neutral, so matching `reference/dragon.png` needs per-surface
  re-authoring (body map/palette), not a global chroma filter.

- **Dragon materials are unnamed, and the body cannot carry the bar alone (161).** All 18 materials report an empty name, so exclusion masks by name silently tint everything;
  target the skin by its program key instead. Even a 0.90 rust canary moves only 32 px > 24 in the hero frame, so body recolour must be judged at 1:1, never by the area bar.

## Performance phase (started 2026-11-09, target 60 fps)

Measured on Apple M5, Chrome headless, ANGLE Metal, 1600x900, `?q=high`:

| condition | median frame | mean | p95 | draws | tris |
|---|---|---|---|---|---|
| paused, high | 16.7 ms (60) | 16.7 | 16.7 | 236 | 6.25M |
| live flight, high (DPR 1) | 50.0 ms (20) | 46.4 | 66.6 | 236 | 6.32M |
| live, shadows off | 33.4 ms (30) | 41.7 | 50.1 | - | 3.39M |
| live, low quality | 16.7 ms (60) | 16.7 | 16.8 | 124 | 2.58M |

CPU is not the limit: submission 3.13 ms/frame, sim 2.67 ms/step. `?q=low` already holds a stable 60; `?q=high` live is ~3x over budget. The shadow pass is ~17 ms of the live frame (50 -> 33.4 with `sun.castShadow=false`). Resolution scaling at 0.75 did not recover time in the same run, but that run was invalid: toggling `renderer.shadowMap.needsUpdate` froze the shadow map for later variants and the machine throttled (one variant read 116 ms). Treat the 0.75 number as unmeasured, not as evidence.

Next, in order:
1. Fix the perf rig before believing more numbers: never toggle `shadowMap.needsUpdate` inside an A/B, randomise variant order, cap runs at ~60 s, and read GPU time with a timer query rather than vsync-quantised RAF intervals.
2. Shadow cost: move the sun shadow to a fixed cadence (every 2nd frame) or a smaller map, and re-measure; 17 ms is the largest single identified block.
3. Fill rate: re-test render scale in a clean run (0.85 / 0.75), then add adaptive resolution targeting 16.7 ms with a floor.
4. Static world: the 04 island is 6.3M tris; instancing/LOD on canopy batches is the next block if 2 and 3 fall short.
5. Verify on a Retina-sized buffer (DPR 2 = 4x pixels); the current `setPixelRatio(min(dpr,2))` is the worst case and is untested live.

Note: pass 162 (reference palette audit) was abandoned before it measured anything - the frame path it needed was gone - so it has no journal row. The look loop stays closed at pass 161's state.

### Perf pass 1: display certification cache + retina MSAA (accepted 2026-11-09)

The frame was never GPU-bound at 1x. A whole-frame audit (hide forest / ocean / clouds / dragon / shadows) read a flat 8.5 ms for every variant, including 1.1M tri and 6.3M tri scenes: that tool was CPU-bound, so `gl.finish()` on this ANGLE Metal build cannot time the GPU and its numbers were discarded. The live headed loop was the real signal, and a CPU profile of the fixed step named the cause.

Cause: `inspect()` in `src/dragon/display.js` walks every dragon vertex into world space to certify the display pose, and the display path called it three times per 1/120 s step (gate, commit gate, commit). Live flight ran 5 fixed steps per 41.7 ms frame - 41.7 = 5 x 8.55 - a fixed-step spiral, not fill rate.

Changes:
- `inspect()` is cached for the duration of one fixed step, keyed on all node transforms and cleared at the top of `step()`. The pose cannot change between the three calls after `dragon.update(dt)`; a recovery nudge changes a node matrix and forces a fresh walk. Admission decisions are unchanged and a fresh inspection still runs every step.
- Composer MSAA drops 4x to 2x when the pixel ratio is above 1.5. At DPR 2 the 4x half-float target was 3200x1800x4 = 23M samples and the GPU frame was 23.6 ms; 2x at retina density matches 4x at 1x.

Measured headed, live, `?q=high`, 180 frames:

| | before | after |
|---|---|---|
| DPR 1 median / p95 | 41.7 / 58.3 ms | 8.3 / 10.3 ms |
| DPR 2 median / p95 | 47.9 / 58.3 ms | 16.3 / 18.0 ms |
| sim ms/step | 8.55 | 4.92 |
| GPU sync, DPR 2 | 23.6 ms | 5.9 ms |

Frames over 25 ms: DPR 1 0/180, DPR 2 0/180. `?q=low` unchanged. This meets the 60 fps bar at native retina as well as at 1x.

Verification: re-profile put `inspectUncached` at 4.84 -> 1.2 ms/step; the rest of the step is geometry authoring (`parts.js` ~1.2 ms) and normals (~0.5 ms). Canonical look captures are deterministic within a build but not across builds: the display copy lags the pose by one tick, so a different frame rate shifts silhouette edges. `/tmp/p156src` does not reproduce even at pass-156 source (mean 0.7-1.6 levels on the dragon shots), so it is not a pixel oracle; the cache is per-step and admission-equivalent, and no shading, lighting or geometry-authoring code changed.

Remaining budget: 4.9 ms/step means 9.8 ms of the 16.7 ms frame at 60 fps, plus ~6 ms GPU. Further gains require cutting dragon geometry authoring, not shadows or fill.

Live check after deploy: the production build reports 83 fps in its own HUD at 3200x1800 (DPR 2, `?q=high`). Production does not expose the bench handles, so the HUD is the readout on the live site.

## Perf guard and retina validation (2026-11-09)

`npm run perf:check` now runs the headed live loop and exits nonzero on regression: DPR 1 median > 12 ms, DPR 2 median > 20 ms or p95 > 25 ms, or any frame over 25 ms. On the shipped build it passes: DPR 1 median 8.30 ms, DPR 2 median 15.20 ms (p95 19.00), 0/180 over 25 ms at both densities.

CPU margin: `--throttle=4` (CDP CPU throttling) gives median ~125 ms at both densities and 19.8-20.3 ms/step. 60 fps is therefore a current-hardware bar; CPUs several times slower than this Mac would need a quality step (pixel ratio or shadow budget), not more hand tuning of the same path.

Retina look: `LOOK_DPR=2 node tools/look-shots.mjs` captures 3200x1800. Parent `08509aa` (4x MSAA) and HEAD (2x) shot the same four poses; 1:1 center crops of the side and hero views show no visible stair-stepping on wing membranes, neck scales or horns, so the 2x retina MSAA is kept. Geometry shifts by the known one-tick display lag, so this is a visual edge check, not a pixel diff.

## Buffer budget and pacing (2026-11-15)

The headed loop exposed two separate problems behind "a bit laggy":

- **A large window multiplied fill.** `PIXEL_RATIO` was capped at 2 but scaled
  with CSS size, so 2560x1440 at DPR 2 is a 14.7 MP buffer: median 25.8 ms, p95
  33.1, 138/240 frames over 25 ms, 36 fps. The 1600x900@2 buffer (5.8 MP) held
  60.
- **The 120 Hz display mixed cadences on a heavy buffer.** At 1600x900@2 the
  loop alternated 8.3 and 16.6 ms callbacks: median 16.4, mean 13.9, 157/240 at
  60, HUD 75. The average hid a 120/60 mix, which reads as judder.

Policy: `MAX_BUFFER_PIXELS` 5.8M (the 1600x900@2 buffer), a `bufferDpr()` cap
recomputed on resize, 2x MSAA once DPR > 1.15, and on buffers over 3 MP the
loop draws every other 120 Hz tick. The dev-only `__drawRaf` samples rendered
frames (rAF still ticks 120), and `tools/perf-live.mjs` now uses it, so the
guard measures the paced cadence rather than the display tick.

| case | before | after |
|---|---|---|
| 1600x900 @2 | 75 fps, 120/60 mix, mean 13.9 | 60 paced, median 16.7, mean 16.9, 0/240 >25 |
| 2560x1440 @2 | 36 fps, 138/240 >25 | buffer 3211x1806, 60, 0/240 >25 |
| 2560x1440 @1.25 | 62 fps, 3/240 >25 | 60 paced, 0/240 >25 |
| 1600x900 @1 | 120 fps | 120 fps |
| `perf:check` | PASS (rAF) | PASS (draw: 8.3 / 16.7, p95 21.6, 0/180 >25) |

The one-file artifact was rebuilt after the change: 19.9 MB, 60 fps at both
1600x900@2 and 2560x1440@2 from `file://`, 0 console errors, 0 failed requests.

## Current assessment

Rubric (1–5, acceptance ~4.5): terrain silhouette 3.1, vegetation structure
3.2, ground/coast material 3.3, water 3.9, lighting/atmosphere 3.8, hero
asset 4.1 — about **4.0 overall** (pass 111 deepened the mid-tones, so the
lighting read moved; the rest is unchanged). The cloud layer now carries the horizon
instead of leaving a flat pastel sheet, the puffs hold lobe structure at 1:1 and split into a lit crown
over a shadowed base, their rims now breaking into billows instead of clean ellipses (155), their cells holding a world-consistent size instead of stretching with the sprite (156),
their bases thicken into the haze, and the sea under the near bank takes a
soft cool shadow, its chop now stretches across the wind into streaks instead of round blobs, and the dry floor carries soil/grass mottling at 1:1, the beach above the tide carries damp sheets, and the
waterline carries a soft surf band instead of a hairline cut, and the wing
membrane is now lit by the rig with a shaded root and a cream tip instead of
one self-lit sheet; the shadow
edge is still a smooth ellipse with no dapple. Within the flat-shaded vertex-colour direction the
realistic ceiling is ~3.6–3.8; the missing points are global materials and atmospheric
separation, plus a low enough camera for contact AO (measured closed at the four
look cameras, passes 109-110), not more tree parameters.

## Next

1. Sun-anchored water cues are off-camera: the forward look is 42 deg from the
   sun with a 35 deg lens, so the mirror point lands at NDC x 1.5. Either
   reframe one look toward the sun or drop the glitter road. Pass 167 confirms
   this from the other side: the in-frame above-1.0 energy is foam and the pale
   sky band, not a mirror point, so a ring glow has nothing compact to catch.
2. Terrain silhouette is set by the heightfield: the land is a narrow strip
   within 40 m of the sea, so only geometry or a crest at its own edge moves it.
3. Contact AO cannot be put in frame at the four look cameras (passes 109-110:
   the prop occludes its own ground footprint, and only ~500 px of crag foot is
   visible). Either add a low beach-level look that shows contact, or drop the
   check; do not spend another strength ladder on it.
4. Three reference frames so scoring is against a target rather than the
   previous frame.
5. Every shader A/B carries an unconditional canary, a unique program key per
   variant, a stable-frame gate, float literals in the patched GLSL, and prints
   the swapped line.
6. Re-run one ground probe under the new grade: the floor now sits lower on the
   curve, so the pass-109 multiply that moved at most 31 levels is worth one
   more A/B before committing to a camera reframe.
7. The single-knob finish is at a plateau: 164/165 took contrast and
   saturation, while 167 (scene-referred glow) and 168 (vignette) failed on
   look or the 24-level bar. The next visual move is compositional (a look that
   faces the sun) or a real bright-pass bloom chain, not another post knob.
