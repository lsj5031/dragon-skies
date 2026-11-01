# Woodland coherence 67, opt-in playable art proof

Trusted local continuation verified before edits:
`/Users/liu/Code/wingsoffire-cg-woodlandcoherence67-20261102`,
branch `cg/woodlandcoherence67-20261102`,
base `2597a2ec6395479ecca169a971fbe300098039a9`. No remote Git.

Only `src/assettrial/canopysource64*` and new scoped tools are changed.
Default game, primary/annotated1.0, production, controller, collision,
camera, lighting, time and original asset bytes are preserved.

## Asset dispositions

- **No new asset acquired.** Existing maintained packages proved sufficient.
- **Grass001, ambientCG CC0:** inspected actual original diffuse. Trialed its
  unchanged diffuse/OpenGL normal and existing validated packed ARM at native
  1.4m scale. Broad grassy foreground and approach, no recolor or generated map.
- **Forest Floor, eye-candy.xyz / Poly Haven CC0:** inspected actual original
  diffuse. Trialed unchanged original diffuse/GL normal/ARM at native 2.1m
  scale in linked tree-root beds, continuing into the background. Grass crosses
  the front opening rather than surrounding one circular brown overlay.
- **Grass Path 2, Rob Tuytel / Poly Haven CC0:** inspected actual diffuse;
  not trialed in 67. Predominantly pale gravel and sparse grass, not the desired
  grassy clearing coverage. Preserved unchanged.
- **Fir B author LOD1:** trialed complete existing source geometry, exact
  source-alpha UV correspondence, alphaHash/depthWrite ownership and PBR.
  No simplification, authored-canopy replacement, new UVs or texture edit.
- **Fern02, Rico Cilliers / Rob Tuytel, CC0:** trialed 48 native plants in six
  separated root-bed pockets. Fewer than 66's 85 plants, not another density pass.
- Existing rocks/hero remain unchanged. Other acquired packages are preserved,
  not represented as newly inspected or newly trialed.

Exact official URLs, original SHA256 and conversion details remain in
`public/ground-trial/{grass001,forest_floor,grass_path_2}/provenance.json`,
`public/forestasset63/fern_02/PROVENANCE.json` and
`public/canopysource64/PROVENANCE.json`. The integrity tool verifies ground
bytes and saves their complete provenance alongside exact dispositions.

Public read-only research used only Tinyfish `fetch content get` for
https://docs.ambientcg.com/license/ and https://polyhaven.com/a/forest_floor .
ambientCG explicitly permits redistribution including raw game files under
CC0. Poly Haven returned the Forest Floor author. The CLI emitted an outdated
version notice; no upgrade/install, login, agreement, spend or upload occurred.

## Implementation

The inspection entry exposes **Load woodland clearing 67**, loading OFF.
Show temporarily borrows the original terrain material organization:
clone its material, invoke its maintained shader first, then world-project
the acquired grass/litter diffuse, GL normals, AO, roughness and metalness.
The exact original terrain geometry, topology and collision stay unchanged.
There is no coplanar overlay, custom texture, generated canopy or mass tint.

Source trees frame foreground, middle and background around the open approach.
Only explicit Show masks nearby coarse visual tree instances; the original
matrices are saved and restored on Hide, disposal, context loss or reload.
All owned maps/materials/geometry share the existing cancellable 5s deadline.
Late actual decoded maps are disposed, never attached after cancellation.
Original Play/Pause and trusted iframe input remain the sole gameplay path.
The art trees remain passable, not new collision objects.

## Evidence and limitations

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/woodlandcoherence67`.

`candidate/first-candidate-whole.png` is the first genuine 1600x900 artifact.
Wrapper start was **2026-11-01 13:43:39.099Z**; the first PNG was saved at
**13:46:33.443Z**, **2m54s** after start, within the eight-minute requirement.
The task label is 20261102; environment UTC reads 20261101.
`candidate/candidate.json` records its UTC, SHA256 and full state, and the six
matched before66/after originals. `final/` records final implementation views.
No original is cropped, annotated or substituted. Inspection views retain the
same warm hero, light, time, camera, terrain UUID and collision triangle count.

Actual candidate/final image inspection:
- Whole: near mint coarse trees disappear within the proof footprint; native
  trees bracket the clearing, and textured grass extends beneath the hero.
  The warm dragon, large rocks and camera remain identical.
- Ground: acquired grass is visibly textured across the previously empty
  foreground, with linked litter beneath roots rather than a brown island
  floating on flat green. Fern density is lower. Litter remains very orange.
- Crown: central author crown retains its needle/source-alpha silhouette and
  dark appearance. Side author trees add depth. Distant mint coarse trees
  still clash, so broader coherence is not established by this trial.

**No CG self-award or production/release acceptance.** Headless Chrome uses
SwiftShader, not native GUI/GPU/FPS proof. Smooth hero versus scanned foliage,
near-black needles, warm autumn litter, finite coverage and distant world
style mismatch remain visual limitations. Original strictoutside7max1,
membrane and dense244 occlusion negatives remain OPEN. Current exact12phase
fold0/0 is distinct from historical392/373 expectedFAIL; no gate is weakened
or reclassified here.

## Reproduction

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5339 --strictPort
node tools/woodlandcoherence67-trial.mjs "$OUT/final"
node tools/woodlandcoherence67-existing.mjs "$OUT/baseline-checks" checks
node tools/woodlandcoherence67-existing.mjs "$OUT/baseline-detail" detail
node tools/woodlandcoherence67-existing.mjs "$OUT/baseline-late" late-decode
node tools/woodlandcoherence67-existing.mjs "$OUT/failures" failures
node tools/woodlandcoherence67-existing.mjs "$OUT/play" play
node tools/canopycoherence65-source.mjs "$OUT"
npm run build
python3 tools/woodlandcoherence67-pixels.py "$OUT/final"
node tools/woodlandcoherence67-integrity.mjs "$OUT"
git diff --check
```

Open `/src/assettrial/canopysource64.html`. Baseline Load and slice66 retain
their original behavior; clearing67 is separate. No runtime hotlinks.
Parent remains sole integrator/publisher. Collector result.md/progress.jsonl/
exit and wrapper exit.json are not written. Port5337 replay is untouched.
Only owned port5339 listener child may be stopped after PID/cwd proof.

## Validation

- Existing suites retained unchanged assertions: behavior/lifecycle **18/18**,
  detail/overlap **5/5**, actual held-decode cancellation/5s timeout **2/2**.
- New candidate suite **18/18**; strengthened final suite **19/19**, including
  once-only disposal of all six actual decoded grass/litter PBR maps plus alpha.
  All **33** tracked owned resources dispose exactly once. Hide, disposal,
  context loss, cancellation and reload restore original terrain and matrices.
- New assembly failures **5/5**, including actual decoded-map late cancellation,
  timeout observed **5003.7ms**, partial HTTP404, corrupt image and held fetch.
- Trusted input **3/3**: actual Load/Show/Play clicks and A key turn/move the
  hero for two seconds through unchanged simulation; Pause freezes time and
  switching inspection views pauses play. Collision stays **340933** triangles.
- Production build passes, existing >500kB chunk warning remains. Syntax and
  diff whitespace checks pass. Raw18PNG/Blend/fullLOD1/source UV-alpha proof passes.
- Individually inspected all six final whole/ground/crown 1600x900 originals.
  Game-only region `(0,0,1200,900)` is exactly pixel-identical across repeated
  capture sets. One overstrict initial full-page repeat-hash assertion failed:
  only 1–3 pixels of browser-rendered controls differed, bounds x1310–1436,
  y68–219, maximum channel difference9. That failed attempt remains in logs.
  Final integrity records full-page hash matches as diagnostics and separately
  requires exact game pixels, original-file hashes and individual inspection.
  No original image or established predecessor/visual gate was modified.
- Fixed game analysis region `(0,0,1200,740)`, threshold >3/255: whole531034,
  ground640257, crown153477 changed pixels. These are output differences,
  not a quality score. The central author crown is retained; surrounding
  coarse visibility and side author-tree composition change the crown view.

Eight complete native trees total **1,102,496** assembly triangles with ferns.
Only **19** coarse visual instances within68m are masked while showing.
Grass/litter coverage is approximately136x156m with an outer transition to
unchanged terrain. This remains bounded art proof, not world-wide coherence.

Final integrity passes for all14 original captures, all52 final/existing
focused checks, exact original ground hashes, protected tracked files,
source correspondence and production exclusion. The unrelated initial
full-page repeat-hash failure is retained and explained above.

Port5339 listener CHILD **85264**, parent shell85262, was re-proven by TCP,
exact command and cwd immediately before SIGTERM. Only the child was signaled.
Subsequent lsof returned1 with no listener. `listener-shutdown.json` retains
all proof and closure. Existing unrelated Time Machine SMB stat warnings
were preserved. No other listener or parent replay was touched.
