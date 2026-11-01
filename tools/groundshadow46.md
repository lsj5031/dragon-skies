# Groundshadow46

Default-off, dev-only bias ablation. **Not a grounded-read or CG acceptance.**
Verified worktree `cg/groundshadow46-20261101`, HEAD
`5994019f405f9b9540ca4783b9fda095c30fd065`. No remotes exist or were used.

## Diagnosis and bounded change

The ordinary exactpaw45 entry does not enable real renderer shadows. Its
existing optional `atriumLight=trial` facility does. This experiment explicitly
uses that already-existing pass on **both** sides; it does not claim lighting
parity with the parent's no-atrium-light captures. The pre-existing pass raises
the sun to 75 degrees, changes fill/tone mapping, enables real caster/receiver
flags and hides the legacy blob. None of those operations is new here.

Real loaded receiver: authored `sponza_117`, upward triangle 3, floor
Y=22.42067745784938. It is a front-sided MeshStandardMaterial, cast/receive true.
The actual leg/toe/claw meshes also cast/receive, with existing physical/standard
materials. No fake blob, floor overlay, ground disc or alternate anatomy added.

Existing pass: PCFSoftShadowMap, 2048², orthographic XY ±115 m, near/far 1/550 m.
That is **112.305 mm per shadow texel**. Bias -0.00008 corresponds to -43.92 mm
across its depth span; normalBias is 35 mm. Both are large next to the unchanged
15 mm gap. The new owner changes only bias to `-.001 / (far - near)` and
normalBias to `.001`: one millimetre each, one fixed ablation, no sweeps.
No resolution, camera, light, material, caster/receiver or geometry edits.

The entry reuses the unchanged exactpaw45 pose owner after verifying scene load,
rather than importing the old eager exactpaw45 entry. The shadow owner installs only against
the successfully loaded scene and active existing shadow pass. It defaults
off, rejects duplicate ownership, restores both values exactly on disable,
dispose, courtyard removal and context loss. Actual context restoration does
not reactivate the disposed owner. Separate instances remain untouched.

## Reproduce

Only assigned strict IPv4 port **5291**, from this worktree:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5291 --strictPort
ORIGIN=http://127.0.0.1:5291 node tools/groundshadow46-trial.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/groundshadow46/pair-final
node tools/groundshadow46-verify.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/groundshadow46/pair-final /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/groundshadow46/lifecycle-final
node tools/groundshadow46-lifecycle.mjs
ORIGIN=http://127.0.0.1:5291 node tools/groundshadow46-browser-lifecycle.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/groundshadow46/lifecycle-final
npm run build
git diff --check
```

Interactive baseline:
`/src/assettrial/groundshadow46.html?q=high&contact=posed&advance=contact&exact=limb&atriumLight=trial`.
Add `&groundshadow=trial` for the bias change. Without `atriumLight=trial`,
the shadow owner is unavailable and changes nothing.

The capture reuses the maintained Chrome/SwiftShader launch and exactpaw45
warm-real-coast/await-before-compile transport sequencing. It saves that exact
transport source. Neither original production source nor loading timeouts
change. This is not cold-load reliability evidence.

Trusted keyboard E initiates natural landing. The existing fixed-step clock
advances 1200 steps; only rendering is suppressed during advancement. The
existing camera-only perch inspection is then fixed for before/after/restore.
No teleport to a planted pose, target change or pose tuning.

## Actual images and limits

`pair-final/before.png`, `after.png`, `restored.png` are original 1600×900 PNGs with
hashes, executed source snapshots and state. Disable restores **byte-identical**
before pixels. Identical full geometry hash, light state, camera, time, root,
controls, floor triangle and contact values are asserted.

All 79,088 visible dragon triangles remain nonnegative against the actual
floor at the captured pose. All four minima are 15.00000000004 mm, unchanged.
This is a final-pose shadow assay, not a repeat of the parent's 2536-step
collision proof. Root clearance remains **1.2530040832 m**, so the unchanged
**3.39 m gate remains FAIL**.

Inspection of both original images and explicitly labelled native paw crops:
the complete animal and four feet remain in frame. The candidate changes
shadow pixels but makes little perceptible improvement. Small upcurled dark
claws, rounded unsupported-looking legs, coarse soft contact edges and the
rib-led folded wings still read as hovering/stylized. Feet do not gain a
convincing broad support patch. No large new acne outbreak is visible in this
view; subtle underside/ground darkening is not evidence of acne-free motion.
The 112 mm sampling remains coarse. Lower bias reduces an offset mechanism
but cannot resolve sub-texel foot contact or establish absence of peter-panning
at other positions. No resolution/bias sweep, anatomy change or hiding camera
was attempted after this weak result.

Only 30,890/1,440,000 full-frame pixels change, maximum channel delta 18.
The paw crop has 11,024/62,700 changed pixels, max delta 15; only 207 exceed 8.
These statistics describe image differences, not a perceptual acceptance gate.
Derived crops are not substitutes for the originals.

Both frames: **359 draw calls, 3,343,936 rendered triangles**, 637 geometries,
35 textures, 65 programs. These renderer counters include real shadow-pass
work, not only the 79,088-triangle dragon. The correction adds no pass, texture,
geometry or program. Existing 2048² RGBA8 shadow color storage is 16 MiB,
plus driver-dependent depth/renderbuffer storage; no total GPU-memory
measurement is claimed. No map-size increase. Headless SwiftShader is **not
GPU/FPS evidence**.

## Validation and preservation

New focused lifecycle tests cover default-off identity, repeated operations,
exact restoration, two-instance isolation, exclusive ownership, context-loss
fail-closed behavior, removal and five unavailable prerequisites.
The browser check additionally exercises real WebGL loss/restoration and real
missing-pass/failed-Sponza-load fallbacks. Detailed terminal outcomes are in
the root handoff and lifecycle JSON.

Final browser lifecycle **PASS**: both values restored on actual WebGL loss,
disposed across restoration; missing-pass case has a genuinely loaded scene;
aborted Sponza case reports fallback and never enables either floor override
or shadow correction. Final integrity and lifecycle-unit checks pass.
All three final originals are byte-identical to their first-pair counterparts.
First original arrived 158.164 seconds after the first verification tool log
(not a measurement from wrapper launch). The owned actual IPv4 listener
PID15955 was identified by lsof, terminated, and port5291 rechecked empty.

`pair/` preserves the first exercised pair and exact source snapshots.
`lifecycle/` preserves the failed initial lifecycle attempt: without the known
coast-before-compile sequencing, scene support was unavailable and the inherited
eager exactpaw45 entry threw `Registered upward solid support triangle required`
before exposing groundshadow readiness. No timeout/assertion was relaxed.
The new entry gates exact support on actual scene load; lifecycle-final uses
the same maintained warm/coast transport sequencing as the original pair.

Production build passes with the existing >500 kB chunk warning. Compiled
production contains no groundshadow46/exactpaw45/atriumlight37 module names.
All tracked src/public/old tools remain byte-identical to the exact base;
only new groundshadow46 files and documentation are added. No broad collision,
head, wing or regression suite is rerun: those sources and assertions are
unchanged, and parent replay results are not relabelled as new local runs.
Historical strictoutside7max1/membrane/dense244 and 392/373 failures remain OPEN.
No changes to primary1.0/public, acquired assets, old evidence, collector,
credentials, dependencies, scheduler, desktop or publication.

Changes remain uncommitted for the parent. Only the proven owned port5291
listener is stopped at handoff; no other listener is touched.
