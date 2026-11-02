# Physical fern boundary 90

Default OFF. Direct baseline89, not79. Same208tree matrices, roots, collision,
hero, sunlight and88shadow owner. Same89terrain material/field. Fern02 is the
already acquired RicoCilliers/RobTuytel PolyHaven CC0 authored fern, not grass.

Remove the base-only assignment: translate144of192existing instanced plants into
a sparse irregular front ecotone using the unchanged89crown-support field.
Retain48instanced and48near plants. Preserve source mesh, maps, instance linear
transform and original terrain mounting offset. No geometry/texture/density
addition. Conservative rock AABBs reject candidates. Selection is a bounded art
placement heuristic, not an ecological simulation.

`node tools/woodland90-capture.mjs /absolute/output/direct90` captures original
1600x900 game PNGs for whole/ground/root/boundary, DIRECT89 versus90, with exact
camera/time/hero/body/light/collision/terrain state checks and all-pass draw costs.
`--walk` instead captures three ordered inspection-camera positions across the
boundary. This is a paused camera traversal, not flight/input or GPU timing.
`node tools/woodland90-lifecycle.mjs /absolute/output/lifecycle90` checks actual
144translations,48retained, exact tree/source linear matrices, terrain mounting,
hide/reshow/dispose/context loss and HTTP/decode/timeout/cancellation restoration.
`python3 tools/woodland90-integrity.py /absolute/output` verifies originals,
source CC0 hashes, unchanged DIRECT89 PNGs, equal costs and focused lifecycle.

Existing Kenney NatureKit grass/grass_large/grass_leafs/grass_leafsLarge were
inspected and rejected: small flat-color cyan-green stylized geometry, no source
PBR maps. No remote lookup/download, dependency, tint or bespoke grass generator.
Exact rejected source hashes are retained in public/woodland90/PROVENANCE.json.

Physical fronds are visible across the previously bare approach. Broad smooth
contours, repetitive soil/grass, sparse contact and rock/hero material mismatch
remain. No CG self-award, release approval, native-GPU or foreground FPS claim.
