# Woodland native LOD 69, bounded default-OFF trial

Verified before edits: trusted cwd
`/Users/liu/Code/wingsoffire-cg-woodlandlod69-20261102`, branch
`cg/woodlandlod69-20261102`, local base
`a5013cb3b6cbdbb192d0703ce25df81fb3856154`. No canonical remote, Git fetch,
push or publication. Parent remains sole integrator/publisher.

## Source-first decision

Read woodlanddepth68 handoff and its existing exporter, original acquisition
provenance and author Blend inventory. The acquired Blend contains complete
native A/B/C LOD0, LOD1 and LOD2 objects, with no modifiers on B LOD2.
Inspected installed maintained Three.js 0.180 `LOD` and `InstancedMesh`
source: LOD supports distance switching/hysteresis; InstancedMesh shares
geometry/material and owns bounded instance attributes. Fixed background
LOD2 avoids adding a camera-switching system or changing gameplay.

Public read-only research used only Tinyfish `fetch content get` on the
official Poly Haven source/license and Three.js docs. Poly Haven confirms
Rico Cilliers / Rob Tuytel, CC0, redistribution including raw assets.
The Three.js fragment URLs resolved to a generic documentation index, so
capability decisions rely on the actual installed source, not that fetch.
No install/upgrade, agent/browser research, login, agreement gate, spend,
upload, scheduler, native GUI or recursive agent was used.

Existing original Blend and 18 acquired PNGs were reused. This is a new
faithful export of an existing author-native asset, not a newly downloaded
asset. Native B LOD2 was passed through the preserved source64 exporter,
changing only the selected source object/output name and skipping its
expensive redundant reference render. No decimation, regenerated foliage,
UV edits, global recolor or alpha threshold reduction.

Original Blend SHA256:
`153d20aae6d7c63a4c52689d91e8bead78f6d17a70e11ef4d03d19953383de00`

New native GLB SHA256:
`1df7c43e3bb13cc08e11807cef2c52051f0459b2480a3928425916a08ceaeafb`

`public/woodlandlod69/PROVENANCE.json` records official exact URLs, all
original dependency hashes, named per-material counts, native UV hash,
separate correspondence and unchanged portable-PBR omissions.

## Implementation and measured resources

New **Load woodland native LOD 69** stays OFF after load. Woodland68 remains
selectable and unchanged. Eight near full B LOD1 trees and 48 native ferns,
their placements, source geometry, PBR, alpha/depth handling, and original
ground/lighting/camera/collision remain unchanged.

Keep the same 40 coarse source68 indices, x/z, yaw and native-height bottom
alignment. Four InstancedMesh batches now share complete native B LOD2
geometry/materials at those middle/far placements. No scenery-wide hiding.
All near footprint and actual replacement masks restore exactly.

| Resource | Woodland68 | Native69 |
|---|---:|---:|
| Background trees | 40 | 40 |
| Background batches | 4 | 4 |
| Triangles per background tree | 128,464 | 54,927 |
| Background triangles | 5,138,560 | 2,197,080 |
| Total trial assembly triangles | 6,241,056 | 3,299,576 |
| Instance matrices | 10,240 bytes | 10,240 bytes |

Save **2,941,480 background triangles, 57.24%**, or **47.13%** of the total
trial assembly. This is measured geometry accounting, not GPU/FPS evidence.
The separate native GLB adds **29,160,868 transfer bytes**,
**3,465,530 geometry buffer bytes**, and separately decoded embedded maps
while foreground LOD1 is retained. No memory-saving claim.

New explicit native source gate verifies every original per-material
triangle position/corner UV through the same required float32 V-convention
round trip at 1e-6 precision. Native continuous-alpha maximum error
0.0020599365234375, within original 8-bit quantization bound. Embedded
diffuse/alpha, normal and roughness image hashes and PBR actors exactly match
LOD1 per material. Original LOD1/source68 source gate is run unchanged.

## Original rendered evidence and actual inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/woodlandlod69`

All originals are uncropped **1600x900** PNGs with SHA256 and captured state.
Matched camera, hero/body, time, lights, terrain and collision are asserted.
First rendered artifact was saved **126.263 seconds** after wrapper start,
verified in `integrity.json`, below eight minutes.
Suite watchdogs retain the eight-minute stale limit. Recorded UTC is the
environment's actual date, not inferred from the task label.

Pairs in `candidate/`:

- `whole-before68.png` / `whole-after.png`
- `ground-before68.png` / `ground-after.png`
- `crown-before68.png` / `crown-after.png`
- `boundary-before68.png` / `boundary-after.png`

Supplementary actual ground edge in `boundary/`:
`ground-boundary-before68.png` / `ground-boundary-after69.png`.
The primary boundary is honestly rock-obstructed, not substituted or cropped.

Actual inspection: the warm hero, foreground fullLOD1 firs, rocks and acquired
grass/root beds remain visually stable. Changed pixels stay in background
trees, aside from the inspection UI. Native LOD2 has somewhat thinner
middle/far needles/branches. The foreground crown remains the same dense,
dark fullLOD1 source. Far mint coarse trees and sparse/dark portable fir
shading still differ strongly; no CG acceptance or stylistic completion.
The fixed game-region pixel differences (threshold >3/255) are 23,370 whole,
11,347 ground, 11,329 crown, 17,893 rock boundary and 37,770 ground boundary,
not quality scores.

## Validation

- Existing baseline behavior/lifecycle 18/18, detail/overlap 5/5 and original
  model late-decode controls 2/2 pass with original assertions unchanged.
- New matched native render/lifecycle suite 21/21 passes. All 54 owned
  resources, including instance attributes and separately loaded native
  source assets, dispose once. All seven explicit decoded alpha/ground maps
  dispose once. Eight near twig meshes and native instanced twig keep
  source-alpha/depth ownership.
- Candidate decoded-ground cancellation/deadline/partial404/corrupt/held-fetch
  controls 5/5 pass, with the original five-second deadline.
- Native model HTTP404/corrupt/held-fetch/default-OFF controls 4/4 pass.
  Native actual second-model decoded-late cancellation/deadline controls 2/2
  pass, all 17 native resources dispose once without attachment.
- Matched ground-boundary/masking controls 2/2 and exact foreground/background
  placement/resource accounting controls 2/2 pass. Collision stays 340,933
  triangles; actual terrain geometry and collision are never edited.
- Production build passes with the existing >500kB chunk warning. Trial and
  native assets remain excluded from production. Syntax/whitespace and
  original Blend/raw18PNG/LOD1 plus new LOD2 correspondence/hash checks pass.
- First correspondence invocation exposed only a new diagnostic-tool source
  path mistake after geometry/UV equality had already passed. Corrected the
  separate native tool and reran with `--python-exit-code 1`; full geometry,
  UV, alpha and hash proof passes. Failed log retained. First baseline wrapper
  invocation failed URL resolution before browser execution; corrected only
  wrapper path resolution and reran the unchanged suite. Failed log retained.

Trusted movement checks **3/3** pass. Individually inspected the original
`play/01-before-turn.png`, `02-after-turn-movement.png` and paused ground
capture. All 24 actual rendered advances complete, draining each software
render before the next without skipping draws. Trusted A input advances the
unchanged simulation exactly two seconds; heading changes 3.1415946 to
3.4700778, position `[38,19.8442,603.8269]` to
`[35.4080,30.5330,580.1871]`. Original cinematic camera follows the real turn.
Pause and inspection freeze simulation. Two endpoint images do not establish
absence of popping/shimmer; no such claim is made.

Final aggregate integrity passes **64 focused checks** plus the unchanged
original source gate and separate native source gate. All **14** new original
captures were individually inspected, dimensions/hashes verified, and matched
state assertions pass. Source/ground bytes remain intact and protected tracked
files unchanged. The first aggregate invocation ran before the movement report
existed and correctly failed; rerunning after that real suite completed passes.
Listener shutdown proof is retained separately in `listener-shutdown.json`.
Immediately before shutdown, TCP listener child **8847**, parent **8838**,
was re-proven by exact command and trusted cwd. Only child8847 received
SIGTERM; subsequent lsof returned1 with no listener on5343. The expected
server-shell exit143 is shutdown, not a failed validation. Existing unrelated
Time Machine SMB stat warnings are preserved in the proof. No other port or
process was signaled.

No production acceptance, no CG self-award, no native GPU/FPS result and no
popping/shimmer claim. Fixed background detail does not prove movement
quality. Exact12phase fold0/0 remains distinct from historical392/373
expectedFAIL. Original strictoutside7max1, membrane and dense244 occlusion
negatives remain **OPEN**, with no weakened or reclassified gate.

## Reproduce

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5343 --strictPort
node tools/woodlandlod69-trial.mjs "$OUT/candidate"
node tools/woodlandlod69-boundary.mjs "$OUT/boundary"
node tools/woodlandlod69-placement.mjs "$OUT/placement"
node tools/woodlandlod69-existing.mjs "$OUT/baseline-checks" checks
node tools/woodlandlod69-existing.mjs "$OUT/baseline-detail" detail
node tools/woodlandlod69-existing.mjs "$OUT/baseline-late" late-decode
node tools/woodlandlod69-existing.mjs "$OUT/failures" failures
node tools/woodlandlod69-native-failures.mjs "$OUT/native-failures"
node tools/woodlandlod69-native-late.mjs "$OUT/native-late"
node tools/woodlandlod69-existing.mjs "$OUT/play" play
node tools/woodlandlod69-source.mjs "$OUT"
npm run build
python3 tools/woodlandlod69-pixels.py "$OUT"
node tools/woodlandlod69-integrity.mjs "$OUT"
git diff --check
```

Only scoped `src/assettrial/canopysource64*`, new `tools/woodlandlod69-*`
and new `public/woodlandlod69/` assets change. Primary, annotated1.0,
user assets/work and ports5175/5178 remain untouched. Collector-owned
result.md/progress.jsonl/exit and wrapper-owned exit.json are never written.
Only the proven owned actual listener child may be stopped.
