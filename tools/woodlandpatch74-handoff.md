# Bounded native woodland74

Inspection-only, default OFF. Candidate72 comparison and rejected73 are retained.

The failed premise was that local coarse-tree masking could fix the style imbalance across forest depths.74 instead replaces actual original coarse assignments one-for-one. Final world parcel: X[-170,100], Z[390,650],200 of1665 original actors. The first151-actor Z430 parcel and all original matched evidence remain in the attempt output; extending to Z390 was the only appearance correction.

Four existing shared author B LOD2 batches each contain200 instances. Each preserves its original actor's XZ and complete linear transform/scales. Exact transformed source vertices determine its terrain root. No camera mask, whole-map conversion, new asset, custom LOD system, collision/control/hero/light/global shader change. The inherited eight nearLOD1 trees and48ferns remain identical to72.

Cost:12,087,896 trial triangles versus3,299,576 for72;51,200 instance-matrix bytes versus10,240. Whole394draw calls/15,552,827 submitted triangles versus394/6,764,507. Whole255geometries/38textures on both sides. Instancing bounds resource duplication, not triangle work. No native GPU/FPS claim.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1308/B`

- `matched/captures.json`: initial three actual1600x90072/74 pairs; first pair175.23s after wrapper start.
- `corrected-matched/captures.json`: final whole/crown/ground pairs with exact camera/time/hero/body/light/collision/terrain gates.
- `occupancy/occupancy.json`: complete200actor IDs, original/native matrices, actual source-vertex root minima, per-source geometry/UV/PBR accounting. Final200coarse actors replaced with200native trees; all1465outside actors exact.72 had179coarse parcel actors visible and21masked.
- `travel/travel.json`:16 ordered real-game PNGs,24trusted-turn advances and actual M/Scarlet atlas travel followed by12movement advances per candidate. All eight ordered states match; initial PNGs are byte-identical to final matched whole views.
- `lifecycle/candidate.json`:14gates, exact OFF/hide/dispose/cancel/context restoration, source alpha/depth, actual resources disposed once.
- `native-failures/native-failures.json`: default-OFF, HTTP/decode/original5s timeout fallback gates.
- `unit.log`:3new CPU selection/cap/full-transform/root tests.
- `integrity.json`:13gates,1160baseline files outside four owners byte-identical;9unaffected late/ground gates reused from1138/B.
- `browser-done.json`, `browser-processes.jsonl`: six owned browsers, sequential, clean exits before the single production build. `build.log` passes with existing large-chunk warning.
- `listener-shutdown.json`: exact owned5349listener/cwd proof and scoped shutdown.

Reproduce from this checkout, with only the owned5349Vite listener running:

```sh
cd /Users/liu/Code/wingsoffire-cg-woodlanddepth71-20261102
OUT=/absolute/new/attempt/output
node --test tools/woodlandpatch74-unit.mjs
node tools/woodlandpatch74-capture.mjs "$OUT/corrected-matched"
node tools/woodlandpatch74-travel.mjs "$OUT/travel"
node tools/woodlandpatch74-lifecycle.mjs "$OUT/lifecycle"
node tools/woodlandpatch74-occupancy.mjs "$OUT/occupancy"
node tools/woodlandpatch74-failures.mjs "$OUT/native-failures"
```

Do not overlap browsers. The integrity tool additionally consumes this attempt's original timing, initial matched, reused receipts and browser-done metadata. The exact production command was `npm run build`, after browser exit proof.

Technical checks pass; aesthetic acceptance remains OPEN. Final images still show pale coarse trees outside the parcel, sparse lawn-like ground, orange near root beds, rock/root transitions and uneven dragon finish. No CG acceptance, no GPU/FPS acceptance, and no claim that every visible distant crown is converted. No further appearance correction this run. Mutator tool was unavailable; no mutation-tool run.
