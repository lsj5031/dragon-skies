# Shorematerial56: acquired sand PBR trial, visually rejected

## Outcome and boundary

Actual Poly Haven **Sand 01**, Rob Tuytel, **CC0-1.0**, is downloaded,
hash-verified and rendered on the original terrain. This is a default-off,
production-excluded developer trial, **not visual/CG acceptance**.
The existing coastfamily55 arrangement remains exact. No native scan
geometry, source arrays, placement, collision index, forest, dragon,
flight, camera, lighting or core code changed.

Verified before edits: cwd
`/Users/liu/Code/wingsoffire-cg-shorematerial56-20261101`,
branch `cg/shorematerial56-20261101`, SHA
`83d929aeec168c02f8fbf090f7839fa237c11479`.
Authorized local continuation replaced remote Git. One local writer.
The coastfamily55 handoff and parent fresh2108 critique/originals were read.

## Acquisition and provenance

Existing acquired forest_floor, grass_path_2 and grass001 diffuse originals
were opened. They depict leaf litter, path debris and grass, not bare sand.
Tinyfish **search query** found official Poly Haven sources, then
**fetch content get** read the asset page, license and exact API metadata:

- https://polyhaven.com/a/sand_01
- https://polyhaven.com/license
- https://api.polyhaven.com/info/sand_01
- https://api.polyhaven.com/files/sand_01

The license explicitly permits redistribution. No gated agreement, login,
purchase, agent/browser command, install or upload was used.
Tinyfish returned successful research but warned its existing CLI was below
the required minimum. It was not upgraded or configured.
Binary downloads used Python urllib from the three exact official URLs in
`public/shorematerial56/sand_01/PROVENANCE.json`; these were downloads,
not an alternate research route.

All three native 1024-square JPGs retain official MD5 and byte counts,
plus local SHA-256s. Total texture payload: **1,494,184 bytes**.
The set contains sRGB diffuse, linear OpenGL normal and linear packed
R=AO/G=roughness/B=metalness. No displacement or edited/synthesized map.
`LICENSE.md` accompanies the assets. First local acquisition:
**2026-11-01T08:18:23.119738Z**, about 77 seconds after the first verification
command, inside the eight-minute artifact budget.

## Actual material binding

The terrain lacks UVs. The existing `ground-material-blend.js` facility is
hardcoded to three other assets and four unrelated forest locations.
A bounded DEV adapter in `src/assettrial/shorematerial56.js` follows that
facility's existing material-clone and world-projection approach, invoking
the original terrain hook and reusing its `vWPos` and derivative `bankFrame`.
No world/facility file needed editing.

One **1.5 m** author tile scale drives every native channel. The official
metadata dimensions are [1500,1500]. The terrain's original positions,
normals, colors, index, UV absence and groups stay intact.
There is no overlay mesh, new ground, displacement, procedural texture,
recoloring, seam prop or anti-tiling shader. A fixed local blend radius
(55 m full coverage, 90 m outer limit, center -395/455) bounds the study.
No shader/scale/color polish iteration was performed after visual rejection.

The wrapper owns a coastfamily55 instance and the sand adapter. Turning
the sand off restores the exact previous terrain material while retaining
coastfamily55 rendering and collision. Disposal restores the previous binding,
aborts pending fetches and releases only the three owned textures/material.
The inherited release five-second asset gate and sand five-second fallback
remain unchanged. All source files remain local, no hotlinks at runtime.

## Reproduction and evidence

```sh
cd /Users/liu/Code/wingsoffire-cg-shorematerial56-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5313 --strictPort
# http://127.0.0.1:5313/?q=high&sceneAsset=shorematerial56
node tools/shorematerial56-trial.mjs /absolute/new-evidence
node tools/shorematerial56-lifecycle.mjs /absolute/new-lifecycle
npm run build
node tools/shorematerial56-integrity.mjs /absolute/completed-evidence
node tools/contact-controller-regression.mjs
node tools/shellsupport36-regression.mjs
node tools/atriumlight37-regression.mjs
git diff --check
```

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shorematerial56/evidence`.
`first/` retains eight original, uncropped **1600x900** PNGs, full camera/
pose/control/time states, native full-array/source/PNG hashes and foot gaps.
Pairs are whole, wide coast, ground and the inherited landing negative.
Before is coastfamily55, **not** warmcoast's isolated scan or a reconstruction.
The integrity check requires all four before PNGs to be byte-identical to
parent fresh2108 coastfamily55 after PNGs.

New behavior checks require exact matched states, unchanged full terrain/
forest/source arrays and placements, identical collision descriptors, actual
three-channel loading and reversible material binding.
Lifecycle checks exercise HTTP abort, invalid JPEG, actual five-second
timeout, pending cancellation, double disposal, terrain removal and real
WebGL context loss/restoration. Composed removal/context checks distinguish
four sand-owned resources, five warm-owned resources, nine borrowed release/
terrain resources, one instance-buffer owner and one finite shadow target.
Owned resources must dispose once; borrowed resources zero times.
Integrity checks all 13 asset files, complete native glTF position/normal/
UV/index binary slices, source hashes, scope and production exclusion.

Observed validation:

- New actual-game capture checks PASS, six named checks, default exclusion,
  eight originals and zero page errors.
- New integrity PASS: all 13 files, full native source arrays, eight original
  dimensions/hashes, unchanged terrain/forest and production exclusion.
  **All four before PNGs are byte-identical** to parent fresh2108 after PNGs.
- Initial lifecycle PASS: all seven standalone modes plus composed removal.
  `lifecycle/` preserves that completed run.
- Final-source `lifecycle-final/` PASS: **all nine cases**, seven standalone
  plus composed removal and actual context loss/restoration, zero page errors.
  Both composed cases dispose four sand-owned and five warm-owned resources,
  one instance-buffer owner and one shadow target exactly once. All nine
  borrowed resources dispose zero times. Material, exact collision descriptors,
  renderer function, tone and shadow state restore exactly; GL error is zero.
- Existing contact-controller regression PASS (four cases), open-shell
  regression PASS (twelve cases), finite-light ownership PASS (three cases).
- Production build PASS, retaining the existing large-chunk warning.
  Syntax and whitespace checks PASS. Full-game and native-GPU tests were not run.

## Actual visual inspection and rejection

The parent whole/wide/ground originals were opened. New before/after whole,
wide and ground originals were also opened, not scored from pixels alone.
The native sand detail is visibly present; near-ground detail is warmer and
less empty than the flat-color baseline. However, **regular repeating rows
and a carpet-like tile pattern are obvious**, particularly in the wide view
and behind the near rocks. The authored compacted-sand patch repeats too
recognizably over this large area. Roughness/normal detail alone does not
make this a coherent accepted material family.

The hard boulder-root joins, repeated block silhouettes and low-poly distant
spires remain. The material does not repair contact geometry or blend rock
and sand roots. No custom props or color/noise loop hides these failures.
The result is **REJECT for visual integration**, preserved as an actual
asset-first experiment with reversible behavior, not a proposed shader fix.

Both landing originals were opened too. The new native sand is visible below
the dragon, but the feet remain unsupported and the folded wings overlap.
Measured gaps are **90.337487, 90.337491, 73.686795 and 73.686796 mm**.
Original landing gaps around **74–90 mm** against **0–30 mm** remain OPEN/FAIL.
The landing originals are negative evidence, never a planted-hero claim.
Current exact12phase fold0/0 remains distinct from historical392/373
expectedFAIL; neither is closed or conflated here. Original strictoutside7/
max1, membrane and dense244 occlusion negatives remain OPEN.
No CG self-award, cold-load reliability, whole-game safety or GPU/FPS claim.
Rendering uses headless Chrome/SwiftShader.

Primary/annotated1.0, ports5175/5178, all prior assets/user work and
node_modules remain intact. Only port5313 was used. Parent alone integrates/
publishes. Collector-owned result.md/progress.jsonl/exit and wrapper exit.json
were not written. No recursive agents, messages, remote Git, publication,
configuration, scheduler, install, spend or native GUI.

Shutdown: immediately re-proven listener **child49797**, parent49795, exact
Vite command, worktree cwd and sole port5313 ownership before SIGTERM.
Closure verified: no remaining listener, lsof exit1. The managed listener
wrapper exited143 from that deliberate shutdown. No other process was stopped.
`evidence/listener-proof.json` retains the proof.
