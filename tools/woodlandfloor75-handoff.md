# Woodland floor75

Opt-in/default-OFF.74 remains the exact200-native-tree comparison; no further forest conversion. Parent is sole integrator.

Acquired assets inspected first: Grass001 (ambientCG CC0), Forest Floor (eye-candy.xyz/Poly Haven CC0), Grass Path2 (Rob Tuytel/Poly Haven CC0), and Fern02 (Rico Cilliers/Rob Tuytel, Poly Haven CC0). Original files, license/provenance and source hashes are unchanged. No download/install/purchase.

75 removes the old isolated orange litter assignment from the existing local terrain material. Its replacement is bounded X[-7,57], Z[546,603]: two ordinary MeshStandardMaterial soil/litter layers on copied original terrain triangles/normals, native physical-scale UVs plus a separate bounded alpha-map UV channel. No displacement or new custom shader system. The existing terrain hook only disables the old litter coefficient for75.

The first128-fern implementation produced a broad bare soil strip. The only correction reduced soil alpha.92→.62, enabled local texture anisotropy, sampled75contacts from actual original rock triangle crossings against the existing heightAt function, and placed96of192native ferns near those contacts. The other96link root beds. Four fern batches share unchanged acquired geometry/PBR with inherited48ferns. Rock geometry/materials/transforms and passable physics stay untouched. Contact sampling uses heightAt; the floor itself copies exact rendered terrain triangles.

Final measured cost versus74:

|Metric|74|75|
|---|---:|---:|
|Trial triangles|12,087,896|12,387,480|
|Whole calls/submitted triangles|394 /15,552,827|400 /15,852,411|
|Ground calls/submitted triangles|381 /15,399,372|387 /15,698,956|
|Whole geometries/textures|255 /38|257 /43|

Additional299,584triangles =299,136native fern triangles +448terrain-layer triangles.192fern instance matrices12,288bytes; two256²RGBA masks524,288bytes; two nonindexed floor geometries53,760attribute bytes. Three existing1K soil maps are newly loaded (source JPEGs1,749,946bytes total). Texture counts are measured, not GPU-memory/FPS claims.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1338/B`

- `matched/captures.json`: initial whole/ground74vs75, four original1600x900 game-canvas PNGs.
- `corrected-matched/captures.json`: single-correction final pairs, exact camera/time/hero/body/light/collision/terrain. Both74PNGs equal prior completed74evidence.
- `travel/travel.json`: actual75trusted turn, real M/Scarlet atlas travel and resumed movement, compared with unchanged completed74ordered states referenced in the receipt.
- `placement/placement.json`: original200tree transforms/assignments,48ferns and eight near trees; exact floor triangle/normal correspondence; actual native fern root minima; rock state/collision/restoration/load gates.
- `lifecycle/candidate.json`: actual default-OFF/load/hide/reshow/dispose-once/context/cancel checks, including nine acquired ground PBR maps and two new alpha maps.
- `soil-failures/native-failures.json`: actual new soil HTTP/decode/original5s timeout fallback and exact original scene restore.
- `unit.log`: three new CPU tests for bounded connected coverage, exact terrain copies and actual rock contact sampling.
- `integrity.json`, `browser-done.json`, `browser-processes.jsonl`, `build.log`, `listener-shutdown.json`, `result.md`, `completion.json`.

Exact browser checks, run sequentially with the owned5349Vite listener:

```sh
cd /Users/liu/Code/wingsoffire-cg-woodlanddepth71-20261102
OUT=/absolute/new/attempt/output
node --test tools/woodlandfloor75-unit.mjs
node tools/woodlandfloor75-capture.mjs "$OUT/matched"
node tools/woodlandfloor75-capture.mjs "$OUT/corrected-matched"
node tools/woodlandfloor75-travel.mjs "$OUT/travel"
node tools/woodlandfloor75-lifecycle.mjs "$OUT/lifecycle"
node tools/woodlandfloor75-placement.mjs "$OUT/placement"
node tools/woodlandfloor75-failures.mjs "$OUT/soil-failures"
```

Initial and corrected capture receipts preserve two different source iterations, not two identical commands' current output. Integrity additionally consumes attempt timing and explicitly reused prior receipts. One `npm run build` only after all owned browsers close. See result/completion for executed validation, commit and cleanup status.

Visual limits remain OPEN: orange circles are gone and root/rock detail is linked, but a broad patterned soil strip, substantial open grass, some hard rock seams and uneven hero finish remain. No further appearance correction. No parent aesthetic/CG/native GPU/FPS acceptance. No mutator tool was available.
