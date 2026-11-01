# Canopycoherence65: source-alpha depth correctness, not CG acceptance

## Bounded change

Trusted cwd `/Users/liu/Code/wingsoffire-cg-canopycoherence65-20261102`,
branch `cg/canopycoherence65-20261102`, authorized local start
`232ccb28b7806c71b7b372c404ab11444a018034` verified before edits.
Only `src/assettrial/canopysource64*` and new tools are changed.
No acquisition was needed: the existing licensed full author B LOD1 and all
18 raw PNG dependencies were reverified before visual comparison.

The pale crown streak is **transparent cloud overdraw**, not a replacement
texture, bad canopy UV, or a reason to add triangles. The source author's
`fir_tree_01_twig` uses DITHERED coverage; the portable GLB exports BLEND.
GLTFLoader consequently imports `transparent=true, depthWrite=false`.
The existing adaptation changed to `transparent=false, alphaHash=true` but
left depth writing disabled. Later transparent cloud billboards therefore
painted over surviving needle fragments. Set `depthWrite=true` on that
exact named material. No geometry, UV, source-alpha, normal/roughness/diffuse,
color, cutoff, placement, lighting, camera or collision change.

The DEV-only game bridge also exports the **actual GLTFLoader constructor
used by the factory**. Delayed-real-decode tests now patch that identity,
not a guessed `/.vite/deps/` resource URL. A missing identity still fails;
resource-count, cancellation, five-second timeout, once-only late cleanup,
no-attachment and no-show assertions remain unchanged.

## Actual original image inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/canopycoherence65`.

- First original actual-game PNG: `diagnosis/baseline.png`,
  environment UTC `2026-11-01T12:53:23.133Z`, within eight minutes of work
  starting. Task label is 20261102; the environment UTC clock reads 20261101.
- Inspected original `diagnosis/baseline`, `depth-write`, `no-twig`,
  `no-cloud` PNGs. All 1600x900, identical camera/time/hero/lights/collision.
  Restoring only twig depth writes removes the horizontal pale streak.
  Removing only cloud billboards also removes it; removing twig geometry
  leaves bare branches and no falsely overdrawn needle band.
  `diagnosis/probe.json` records original runtime material flags and hashes.
- Inspected all six original `pairs/whole-{baseline,after}.png`,
  `ground-{baseline,after}.png`, `crown-{baseline,after}.png`.
  Baseline is the real predecessor depth-write setting, not a fabricated
  before image; each pair uses the same loaded geometry/textures and game
  camera/light/time/hero/body/collision/forest state. Only depth writes toggle.
  Crown after removes the pale band and fills the affected crown naturally.
  Whole view retains the orange hero and has little visible difference.
  Ground is effectively unchanged, still flat with a small localized fern
  patch. This fix does **not** solve natural overlapping woodland understory.
- Near-black high-frequency needles still clash with mint procedural trees.
  Do not promote this assembly as coherent woodland. Triangle count remains
  460176 (three intact B LOD1 trees and 48 native Fern 02 plants).
  More triangles are not evidence of coherence.

All assets, licenses and provenance remain untouched. Fir Tree 01 is
Rico Cilliers / Rob Tuytel, Poly Haven, CC0-1.0. The original Blend and 18
PNG SHA256/official MD5/size checks, unchanged GLB hash and prior exact
position/corner-UV/source-alpha roundtrip are recorded in
`source-verified.json`. Source-alpha packing retains the prior at-most-8-bit
quantization. The Blender procedural hue/noise, translucency and mixed-bark
graph are still not reproduced; this fix makes no source-shader-fidelity claim.

## Reproduction and validation

Start only assigned port 5335:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5335 --strictPort
```

Open `/src/assettrial/canopysource64.html`, Load, then Show forest.
Normal game and production remain default OFF / excluded.
Use absolute evidence paths below as `OUT`:

```sh
node tools/canopycoherence65-source.mjs "$OUT"
node tools/canopycoherence65-probe.mjs "$OUT/diagnosis-repeat"
node tools/canopycoherence65-pairs.mjs "$OUT/pairs"
node tools/canopycoherence65-existing.mjs "$OUT/checks" checks
node tools/canopycoherence65-existing.mjs "$OUT/detail" detail
node tools/canopycoherence65-existing.mjs "$OUT/late" late-decode
npm run build
node tools/canopycoherence65-integrity.mjs "$OUT"
```

The existing-suite adapter retains predecessor assertions verbatim, changing
only port, browser-helper import resolution and the late-decode constructor
lookup. It does not relax the five-second deadline or any negative test.
The new probe/pairs harnesses include eight-minute stale watchdogs and bounded
browser teardown. Raw captures, partial failures and logs are preserved.

Completed checks:

- Existing forest behavior/lifecycle/failure suite: **18/18 PASS**.
- Existing source-material detail/overlap suite: **5/5 PASS**.
- Existing held-real-decode negatives with exact loader identity: **2/2 PASS**,
  17 real resources disposed once in both cancel and timeout cases.
- New matched source-material pairs: **5 checks PASS**, six original PNGs.
- New isolated diagnosis: **2 checks PASS**, four original PNGs. The final
  reproducible probe also directly decodes the raw GLB and confirms its
  original BLEND material disables depth writes, `diagnosis-repeat/probe.json`.
- New integrity: **6/6 PASS**, including all **624** protected base files,
  raw18PNG/source correspondence, original capture hashes and production
  exclusion. No source asset/provenance/license changes.
- Existing production build PASS, existing >500 kB chunk warning retained.
  New harness syntax and `git diff --check` PASS. No unrelated gates rerun.

Port5335 listener was actual node CHILD **49816**, parent shell49814.
Immediately before stopping it, `lsof` proved TCP127.0.0.1:5335 LISTEN and
its cwd matched this trusted worktree; `ps` proved the exact Vite command.
Only child49816 received SIGTERM. Subsequent `lsof` returned1 with no listener,
confirming closure. Listener shutdown evidence is `listener-shutdown.json`.

Headless Chrome / SwiftShader only. No native GUI, GPU/FPS, release acceptance
or CG self-award. Original strictoutside7max1, membrane and dense244 occlusion
negatives remain OPEN. Current exact12phase fold0/0 is distinct from historical
392/373 expectedFAIL; these gates were not rerun or reclassified.
Primary/annotated1.0, ports5175/5178 and all user assets/work are untouched.
No agents, messages, remote Git, publication, configuration, scheduler,
installation or spend. Parent remains sole integrator/publisher.
Collector result/progress/exit and wrapper exit.json were not written.
