# Contact litter pockets76

Default OFF;74and75remain selectable. No forest conversion or added vegetation.

Removed the failed75continuous-strip assignment for76only. Same acquired CC0 Grass Path2 and Forest Floor maps, native1m/2.1m physical scale, four rotated ordinary-PBR UV layers. No new shader system or global shader/light/hero/physics change. Masks concentrate irregular litter at seven real local roots and75native rock/heightAt contacts within X[-7,57], Z[546,603]. Floor positions/normals still copy exact original terrain triangles.

Exactly192native ferns remain in four shared batches; varied scale/yaw and clustered placement,96at roots and96near rock contacts. The sole correction fixed a7-stride/7-root modulo mistake so all seven roots receive clusters. Initial captures/motion remain preserved; corrected captures/motion identify the final implementation.

Cost versus75: trial12,387,928triangles versus12,387,480 (+448floor triangles, no fern/tree increase); whole402calls/15,852,859submitted versus400/15,852,411;259geometries/45textures versus257/43. Four512²RGBA masks4,194,304bytes versus524,288. Same12,288fern matrix bytes and299,136fern triangles. Four floor attribute buffers107,520bytes versus53,760. Weighted summed mask-alpha area1227.68→173.66m², not unique physical coverage or GPU-memory measurement.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1408/B`

- `matched/`, `corrected-matched/`: actual full1600x900 whole/ground75vs76originals and exact camera/time/hero/body/light/collision/terrain gates.
- `travel/`, `travel-corrected/`: initial/final actual trusted24-step turn, real M/Scarlet atlas travel and12resumed movement advances. Completed75ordered states explicitly reused as baseline.
- `lifecycle/candidate.json`, `placement/placement.json`, `source-failures/native-failures.json`, `unit.log`: affected runtime and new CPU tests; exact restoration/load/dispose-once/native rooting/physical UV/area/no-vegetation-increase checks.
- `integrity.json`, `browser-processes.jsonl`, `browser-done.json`, `build.log`, `listener-shutdown.json`, `result.md`, `completion.json`.
- `ref-label-correction.json`:75protectedMain actually measured local `refs/heads/main` f1eff26e…, not parent canonical HEADc0d51f3…. Quality worktree observation and annotated1.0target matchc0d51f3…. No ref changes; old receipt and75deadline failure retained.

Exact commands, sequential owned browsers with5349Vite listener:

```sh
cd /Users/liu/Code/wingsoffire-cg-woodlanddepth71-20261102
OUT=/absolute/new/attempt/output
node --test tools/woodlandpockets76-unit.mjs
node tools/woodlandpockets76-capture.mjs "$OUT/matched"
node tools/woodlandpockets76-travel.mjs "$OUT/travel"
node tools/woodlandpockets76-lifecycle.mjs "$OUT/lifecycle"
node tools/woodlandpockets76-placement.mjs "$OUT/placement"
node tools/woodlandpockets76-failures.mjs "$OUT/source-failures"
node tools/woodlandpockets76-capture.mjs "$OUT/corrected-matched"
node tools/woodlandpockets76-travel.mjs "$OUT/travel-corrected"
```

The first and final captures preserve distinct implementation iterations, not identical current-source outputs. Integrity consumes the named timing/reused receipts. One `npm run build` only after all browsers exit. Result/completion record actual final validation and commit.

No aesthetic self-award. Broad tan strip/long directional ribbing reduced in inspected views; open grass and sharp root/rock seams remain. No parent CG/native GPU/FPS acceptance. No mutator tool available.
