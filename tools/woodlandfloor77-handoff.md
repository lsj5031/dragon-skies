# Woodland77

Default-OFF inspection choice `#variation` / `{woodland77:true}`.74/75/76 remain available. Original game camera, lights, hero, collision, terrain and source tree/fern assets are unchanged.

76's four zero-between-contact masks leave the uniform Grass001 assignment exposed as lawn.77 replaces all four assignments before rendering: a98×90m near-ground field with coarse/medium olive-brown variation, finer irregular contact modulation and faint broken nearest-root links. It copies608actual original terrain triangles/normals per layer. No new shader, displacement, dark contact ring or vegetation.

One correction replaced the first attempt's duplicated Grass001 floor layer with the licensed Forest Floor at2.1m and made contact interiors less regular. Initial originals remain. Final four PBR layers use Forest Floor2.1m and Grass Path2 1m, rotated UVs, ordinary bounded material grading and0.4normal scale. The existing underlying Grass0011.4m map is unchanged. All licensed maps/provenance byte-identical. Exact76positions/yaws/scales for192native ferns,200native background actors, eight nearLOD1trees and inherited48ferns remain.

Cost76→77: four layers224→608triangles each, total+1536triangles. Trial12,387,928→12,389,464. Whole402calls /15,852,859→15,854,395submitted triangles; ground389calls /15,699,404→15,700,940. Geometries259/textures45unchanged. Same four512²RGBA masks (4,194,304bytes),192ferns299,136triangles and12,288matrix bytes. Source-attribute buffers107,520→291,840bytes. Browser renderer explicitly ANGLE SwiftShader, not native GPU/FPS.

Evidence root is `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1438/B`.

- `matched/`: six original1600x900PNGs75/76/initial77whole/ground plus state/hash manifest.
- `corrected-matched/`: four original76/final77PNGs; both76images equal historical76,75images equal historical75.
- `travel/`: actual trusted24step turn, real M/Scarlet atlas and12resumed advances, eight original canvas PNGs; reuse completed76ordered route states as baseline.
- `lifecycle/`, `placement/`, `source-failures/`: affected real defaultOFF/load/show/hide/dispose/context/cancel, physical source geometry/UV/roots/restoration, HTTP/decode/original5s timeout proof.
- `unit.log`: initial new fixture failure, an analytic zero-Y assumption after a floating-point plane rotation. Preserved. `unit-final.log`: exact source-vertex comparison instead, plus bounded/continuous field and faint bridge tests.
- `release.json` and evidence-local `transport-browser.mjs`: A marker contract required before any browser; A failed its route but released browser/server/port.
- `timing-initial.json`: progress383.69s, partial result383.69s. First three-way whole pair469.45s. `completion.json` records final timing, reviewed local commit and cleanup.
- `integrity.json`, `build.log`, `browser-processes.jsonl`, `browser-done.json`, `listener-shutdown.json`: preservation/build/resource ownership.

From the authorized checkout, set `OUT` to that fresh root. Commands actually used:

```sh
node tools/woodlandfloor77-wait.mjs "$OUT"
node --test tools/woodlandfloor77-unit.mjs
node tools/woodlandfloor77-capture.mjs "$OUT/matched"
CORRECTED77=1 node tools/woodlandfloor77-capture.mjs "$OUT/corrected-matched"
node tools/woodlandfloor77-lifecycle.mjs "$OUT/lifecycle"
node tools/woodlandfloor77-placement.mjs "$OUT/placement"
node tools/woodlandfloor77-failures.mjs "$OUT/source-failures"
node tools/woodlandfloor77-travel.mjs "$OUT/travel"
npm run build
node tools/woodlandfloor77-integrity.mjs "$OUT"
```

Browser runs are sequential on verified unused loopback5349, after A release. No old evidence rewritten. Unaffected native74HTTP/decode/timeout, late native decode and ground/late failure receipts reused explicitly, not rerun. Prior75/76missed-result failures retained. Local `refs/heads/main` f1eff26e is distinct from parent-supplied canonical/observed quality HEAD c0d51f3 and annotated1.0peeled target; no refs changed.

Visual/CG acceptance OPEN. Inspected final originals show a continuous ochre/olive leaf carpet, not isolated soil islands, but native tile repetition, subtle broad mottling, terrain transition and abrupt root/rock seams remain. No second correction or cosmetic iteration loop. Mutator tool unavailable.
