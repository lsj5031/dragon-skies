# Woodland slice 66: default-off local ground/understory candidate

## Scope and outcome

Verified trusted cwd `/Users/liu/Code/wingsoffire-cg-woodlandslice66-20261102`,
branch `cg/woodlandslice66-20261102`, starting SHA
`900649b666773339faed9329a829da9a4f4cd256` before edits.
Only `src/assettrial/canopysource64*` and new `tools/woodlandslice66-*`
files are changed. No production-world, collision, original asset or
dependency changes. No remote Git exists or was used.

The new **Load woodland slice 66** button loads OFF. Explicit Show enables
the same three intact author fir B LOD1 trees, 85 actual acquired native-scale
Fern 02 plants in five uneven overlapping pockets and five sparse outliers,
and the existing acquired Poly Haven Forest Floor PBR. Baseline Load retains
exactly 51 placements / 460176 foliage triangles and its original assertions.
No tree addition, tint adjustment, needle slider or replacement foliage.

The owned ground overlay copies selected actual rendered terrain triangles
and normals, avoiding a bilinear-height plane crossing the triangulated ground.
Polygon offset separates coplanar depth; a roughly 22 x 20m irregular feather
blends back to the original terrain. It does not displace terrain or change
collision. Plant/tree roots still use unchanged heightAt, with the existing
2cm burial. White material color, original 2.1m source tile size, diffuse sRGB,
linear GL normal and packed ARM use normal Three MeshStandardMaterial.
The analytic boundary mask is not a generated replacement ground texture.

Play game resumes the original cinematic camera and flight, transfers focus
to the game iframe, and uses existing controls. Pause, changing an inspection
view, Show/Hide or loading another assembly returns to paused inspection.
No camera/controller implementation is changed.

## Asset-first research and provenance

Read existing acquisition reports first, including the earlier ground trial's
rejection for a hard triangle-aligned edge. Reused its unchanged CC0 maps:
`public/ground-trial/forest_floor/provenance.json`, **eye-candy.xyz**,
https://polyhaven.com/a/forest_floor .
`tools/woodlandslice66-provenance.json` records exact official URLs, SHA256,
package references, authors/license and assembly changes. Fern and tree
packages retain their original provenance. No acquisition was necessary.

Public read-only Tinyfish `fetch content get` independently returned the
official asset author and https://polyhaven.com/license, which explicitly
permits CC0 redistribution. It also warned that CLI0.34.0 is outdated.
No upgrade/install, account, gated agreement, spend, agent/browser command,
private upload or configuration change occurred.

Raw18PNG, original Blend, official MD5/size/SHA256, unchanged full LOD1 GLB
and retained exact position/corner-UV/source-alpha correspondence were
reverified using the existing source verifier. The 900649b source-alpha
`depthWrite=true` fix is preserved on all three twig materials.

## Original evidence and actual inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/woodlandslice66`.

- Wrapper start: environment UTC **2026-11-01 13:14:35**.
  First genuine candidate game PNG: `candidate/first-candidate-whole.png`,
  **13:16:56.180Z**, about **2m21s**, well inside eight minutes.
  The task label is 20261102; environment UTC reads 20261101.
- `final/{whole,ground,crown}-{baseline,after}.png`: six original
  **1600x900** images, individually inspected, no crops or annotations.
  `final/candidate.json` records original SHA256, dimensions, camera,
  frozen time, warm hero/body hash, lights and exact world collision count.
  Every corresponding game-state snapshot matches.
- Whole: the warm dragon, camera, light, rocks and trees stay fixed. A visible
  litter patch now anchors the authored trees instead of unchanged flat green.
- Ground: the old single small fern clump becomes several overlapping pockets,
  separated by irregular open ground, with sparse edge plants. The feather
  removes the previous hard triangle boundary. The orange/brown material is
  still an obvious local patch against the flat green world.
- Crown: retained source-alpha depth fix, no pale cloud band. The measured
  crown game region is **pixel-identical** between baseline and candidate.
  The dark, detailed canopy still clashes with mint procedural trees.
- `final/pixel-change.json`: in fixed game-only analysis box
  `(0,0,1200,740)`, excluding study controls/HUD, differences above3/255 affect
  **51922** whole-view pixels and **84074** ground-view pixels (**9.47%**).
  Crown: **0**. Counts describe visible output, not a quality/CG score.
  Originals remain untouched.

**Only local ground/understory readability changes. Do not accept this as
whole-forest coherence, CG, release, sustained performance or GPU/FPS proof.**
The acquired ground remains warm/orange, ferns are native small groundcover,
the finite boundary remains perceptible, and the surrounding forest remains
incoherent. No global recoloring was attempted.

## Checks and reproduction

Start only assigned port5337:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5337 --strictPort
```

Open `/src/assettrial/canopysource64.html`, Load woodland slice66, Show forest.
Default game and production never request this assembly.
From the trusted worktree, with absolute evidence `OUT`:

```sh
node tools/woodlandslice66-existing.mjs "$OUT/baseline-checks" checks
node tools/woodlandslice66-existing.mjs "$OUT/baseline-detail" detail
node tools/woodlandslice66-existing.mjs "$OUT/baseline-late" late-decode
node tools/woodlandslice66-trial.mjs "$OUT/candidate"
node tools/woodlandslice66-trial.mjs "$OUT/final"
node tools/woodlandslice66-failures.mjs "$OUT/failures"
node tools/woodlandslice66-play.mjs "$OUT/play-efficient"
node tools/canopycoherence65-source.mjs "$OUT"
python3 tools/woodlandslice66-pixels.py "$OUT/final"
npm run build
node tools/woodlandslice66-integrity.mjs "$OUT"
git diff --check
```

Existing assertions are unchanged: **18/18** behavior/lifecycle/failure,
**5/5** detail/overlap, **2/2** held-real-decode cancel/5s timeout.
The adapter changes only port, browser-helper resolution and the already
established exact GLTFLoader identity, not expected values or negatives.

New candidate suite: **16/16**, including default OFF/no requests, exact
terrain surface, all roots heightAt-grounded, unchanged three source-alpha
materials, matched whole/ground/crown state, once-only owned resource disposal,
reload/context loss/cancellation and exact collision count.

New ground failures: **5/5**, real decoded floor diffuse held after cancel
and after the unchanged five-second deadline (observed **5005.2ms**), plus
partial-map HTTP404, corrupt-image decode and held-fetch timeout. Late ground
textures dispose exactly once, never attach/show, and preserve collision.

New playable-input checks: **3/3** on both `play-repeat` and `play-efficient`: real Load/Show/Play
clicks transfer iframe focus, trusted A input changes heading and position
over two seconds of unchanged fixed-step simulation, Pause freezes time,
and inspection view changes pause/synchronize the play button.
Exact collision triangle count remains **340933** before/after play.
The final harness repeats the same240 fixed steps with24 software draws
rather than120; states and original PNG hashes are identical. Neither path
measures display FPS.

Production build passes with the existing >500kB chunk warning. Syntax and
diff whitespace pass. Final integrity **PASS** for **1087** protected base
files, all three ground-map SHA256, both seven-original capture sets, source
hashes, completed suites, raw18PNG source proof and production exclusion.

Failed harness attempts are retained, not product failures reclassified:
`play/play.json` used default RAF polling despite deliberately disabled RAF.
The repeated harness uses explicit100ms polling; no asset deadline changed.
The integrity harness initially buffered a >128MiB Git blob, then accidentally
matched the worktree name in an absolute dist path. It now compares original
Git object hashes without buffering blobs and tests paths relative to dist.
No production exclusion assertion was removed.

Port5337 actual listener CHILD **57230**, parent shell57228, was re-proven
by lsof TCP/cwd and exact ps command immediately before SIGTERM. Only the
child received the signal. Subsequent lsof returned1 with no listener,
confirming closure; `listener-shutdown.json` retains proof. The unrelated
existing Time Machine SMB stat warning does not hide the local TCP result.
All test/build processes completed before handoff.

Headless Chrome/SwiftShader only. No native GUI, agents, messages, remote Git,
publication, config, scheduler, installation or spend. Primary/annotated1.0,
ports5175/5178, parent5335 and collision5334 remain untouched.
Original strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.
Current exact12phase fold0/0 remains distinct from historical392/373 expectedFAIL;
these unrelated gates were not rerun or reclassified.

Parent remains sole integrator/publisher. Collector-owned result.md,
progress.jsonl and exit, and wrapper-owned exit.json, were not written.
