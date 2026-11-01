# Woodland coherence 70, bounded native vista trial

Verified before edits: cwd
`/Users/liu/Code/wingsoffire-cg-woodlandcoherence70-20261102`, branch
`cg/woodlandcoherence70-20261102`, local base
`edaf659d825c9adc3b91d312854458e96c7a25f3`.
No canonical remote, Git fetch, push or publication. Parent is sole integrator.
Collector-owned result/progress/exit and wrapper-owned exit.json are untouched.

## Actual implementation

Read 69 handoff, source owners and parent0338 actual visual review before editing.
New **Load coherent native vista 70** is a separate default-OFF inspection opt-in.
69 and all preceding choices remain available unchanged.

Keep the exact eight near full-author B LOD1 trees and all 48 native ferns,
including their placements, geometry, UVs, alpha/depth and PBR materials.
Keep forty complete author-native B LOD2 trees in four existing shared batches.
Rearrange those forty background trees across **existing original forest sites**,
using original x/z/yaw and the existing bottom-aligned native-height placement.
Nearest-site selection spreads the existing budget over five staggered depth
bands, not another LOD optimization or a fullLOD1 background.

Only while shown, subtract conflicting procedural instances within the ellipse
centered at x24,z440, radii180/220m, clipped at z<600, plus the pre-existing
68m near footprint. Mask377 original instances versus59 in69. This is deliberately
bounded subtraction, not replacement of the entire1700-tree world.
Hide/dispose/context loss restore every original instance matrix exactly.
The extra318 masked instances are not a claimed geometry/GPU saving: the same
InstancedMesh draw still submits its original instance count with zero matrices.

No new asset bytes, recoloring, shader handtuning, light/camera/gameplay/collision
change or source material modification. Existing acquired source assembly and
all original full-source/texture/license/provenance files remain byte-identical.
No new collision is introduced; source trees remain passable art.

| Matched whole-view accounting | 69 | 70 |
|---|---:|---:|
| Near fullLOD1 trees | 8 | 8 |
| Background nativeLOD2 trees / batches | 40 / 4 | 40 / 4 |
| Native ferns | 48 | 48 |
| Trial triangles | 3,299,576 | 3,299,576 |
| Instance matrices | 10,240 bytes | 10,240 bytes |
| Render-info calls | 394 | 394 |
| Render-info submitted triangles | 6,764,507 | 6,764,507 |
| Uploaded geometry / texture counts | 255 / 38 | 255 / 38 |
| Programs | 59 | 59 |
| Group-reachable resource identities | 47 | 47 |

All54 explicitly monitored trial-owned resources dispose once, including decoded
ground maps and instance attributes. Render-info is a single matched headless
SwiftShader accounting sample, **not GPU timing, FPS or sustained performance**.
Original collision stays340,933 triangles and original terrain geometry is
unchanged. Source correspondence remains the independently accepted69 source
proof; this run checks byte preservation, not a repeated Blender re-export.

## Original evidence and visual limits

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/woodlandcoherence70`

First real changed1600x900 render:
`candidate/first-candidate-whole.png`,129.948 seconds after wrapper start by
the final file-mtime integrity calculation (below eight minutes).
Actual environment UTC is2026-11-01; task labels are20261102.
`integrity.json` computes timing from the wrapper's actual start and PNG mtime.

Matched baseline69 / after70 originals, camera/time/hero/body/lights/collision/
terrain state and SHA256:

- `candidate/whole-before69.png`, `whole-after.png`
- `candidate/ground-before69.png`, `ground-after.png`
- `candidate/crown-before69.png`, `crown-after.png`
- `candidate/boundary-before69.png`, `boundary-after.png`

Actual inspection: mint geometric trees no longer dominate the central
background. The near dark firs, warm orange hero, peach membranes, acquired
rocks, litter pockets and grass remain intact. The principal boundary view is
still rock-obstructed. **Subtraction exposes a sparse, somewhat regularly spaced
forest on flat/repeating ground.** Mint trees remain beyond the bounded mask,
particularly near the left/upper boundary. Dark noisy needle clumps, weak
root/rock contact and photoreal assets versus smooth hero mismatch persist.
This does not resolve the blank-ground band. No CG/release acceptance.

`play/` retains ordered trusted-A turn frames at0,.5,1,1.5,2 simulated seconds,
plus paused ground inspection. All24 actual game render advances drain before
the next, without skipping draws. Heading3.1415946→3.4700778 and position
`[38,19.8442,603.8269]`→`[35.4080,30.5330,580.1871]`.
Pause and inspection freeze simulation. Ordered images show the camera following
the real turn and reveal the sparse hillside and remaining mint edge.
Discrete frames are not continuous temporal-quality proof: **no no-shimmer or
no-popping claim**.

`travel-final/` is the paired69/70 actual-game trusted-turn/atlas-travel sequence.
It uses the real Scarlet destination button, not a travel hook or new camera.
Its report records completion, matched states, original captures and hashes.
Final paired travel passes3/3: baseline69 and candidate70 both turn, open the
actual atlas, travel to Scarlet and resume movement. All eight ordered states
per variant match exactly, including camera, time, hero position/heading and
collision. The actual arrival/movement originals were inspected: the hero stays
warm orange/peach; the existing distant sea/stacks view is unchanged.
The first `travel/` attempt hit a180s Chrome screenshot protocol timeout after
two baseline frames. That failure and its partial originals remain. The rerun
isolates Vite HMR using the established baseline harness interception; the
screenshot timeout's root cause is not proven. Movement assertions and all24
render advances per turn remain unchanged.
The isolated run then exposed an input-harness error: the parent inspector
overlays the game's top-right atlas opener, so a coordinate click did not open
the atlas. The final harness focuses the unobstructed game canvas and uses the
actual M key, then clicks the real Scarlet destination button. No game code,
travel assertion, timing gate or render step was changed to bypass this.

## Focused verification and reproduction

Existing baseline behavior18, detail/overlap5 and original-model late-decode2
assertions run unchanged. Adapted matched native suite21, placement/mask/resource4,
actual ground-decode cancellation/deadline/partial404/corrupt/held-fetch5,
native404/corrupt/held-fetch/default-OFF4, actual native late-decode2, and
trusted turn/pause3 are retained. Travel adds paired real-input movement checks.
Final aggregate **67/67 focused checks pass**, plus14 integrity assertions.
All57 originals, including retained failed-attempt frames, are1600x900 with
SHA256 manifest. An early integrity preflight correctly failed while travel
was incomplete; the final invocation passes. No full unrelated suite or fold
reclassification.

Production build passes with its existing >500kB chunk warning. Production trial
and asset exclusion, source/asset preservation, all original PNG dimensions/hashes,
syntax and whitespace are checked separately in integrity.
Initial nested adapter attempts failed URL/quoting resolution **before browser
execution**. Only the new adapters were fixed; failed logs are preserved.
No production gate or inherited test assertion was weakened.

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5345 --strictPort
node tools/woodlandcoherence70-trial.mjs "$OUT/candidate"
node tools/woodlandcoherence70-placement.mjs "$OUT/placement"
node tools/woodlandcoherence70-existing.mjs "$OUT/baseline-checks" checks
node tools/woodlandcoherence70-existing.mjs "$OUT/baseline-detail" detail
node tools/woodlandcoherence70-existing.mjs "$OUT/baseline-late" late-decode
node tools/woodlandcoherence70-existing.mjs "$OUT/failures" failures
node tools/woodlandcoherence70-existing.mjs "$OUT/play" play
node tools/woodlandcoherence70-native.mjs "$OUT/native-failures" failures
node tools/woodlandcoherence70-native.mjs "$OUT/native-late" late
node tools/woodlandcoherence70-travel.mjs "$OUT/travel-final"
npm run build
node tools/woodlandcoherence70-integrity.mjs "$OUT"
git diff --check
```

Tinyfish **fetch content get** alone reconfirmed the official Poly Haven asset
authors Rico Cilliers / Rob Tuytel and CC0 raw-asset redistribution permission.
The CLI emitted an upgrade notice but successfully returned source/license
content; no upgrade or installation was performed. No gated agreement, login,
spend, private upload, agent/browser research, native GUI, recursive agent,
message, scheduler, config change or outside write.

Only5345 is used. Primary/annotated1.0,5175/5178 and all user work/assets are
preserved. Listener termination must use the proven actual listener child only;
`listener-shutdown.json` records final PID/cwd/command and closure.
Only actual listener child17228 (parent17226) received SIGTERM, after exact
trusted cwd, command and port proof. No other listener or parent was signaled.

Exact12phase fold0/0 remains distinct from historical392/373 expectedFAIL.
Original strictoutside7max1, membrane and dense244 occlusion negatives remain
**OPEN**. No CG self-award or publication.
