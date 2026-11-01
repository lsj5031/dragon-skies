# Authoredmotion51: continuous acquired-wing study

Trusted local continuation, no remote:
`cg/authoredmotion51-20261101` at
`fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b`.
Cwd, branch and SHA were verified before edits. Source remains uncommitted.

DEV-only, default OFF: `http://127.0.0.1:5303/?q=high&wingAsset=cethiel-motion`.
The previous `wingAsset=cethiel` discrete rest trial is unchanged.
Production excludes both trial code and acquired public assets.

## One mapping, no visual fitting loop

`authoredmotion51-extract.py` retains the prior genuine CC0 Cethiel/Drummyfish
wing lobes byte-for-value, including source face/vertex IDs, UVs, normals,
weights and the two previously identified shoulder caps. It adds all 32
genuine source joint IDs, parents, inverse bind matrices and bind shape.
Source/provenance/license files remain unchanged.

Asset SHA-256:
`c7ab5753fb51c5701c40d79a69e3ad7def04160e73f66d39c14809f314621e2c`.
Source mesh:
`46c2f8f1092efd71c945d12873ca8eee905ae619c5bf27339e3c1b0289e73096`.
Texture:
`f0489ade499eff7bf08c02b919ec45e28960a045a79d386d4aa1b28a2d802b13`.

The module uses Three.js `Bone`, `Skeleton` and `SkinnedMesh`, not a CPU
replacement membrane. Author rest is the inverse of the source inverse bind,
not the source visual-scene posed matrices. COLLADA matrices are row-major.
The same uniform 12x Z-up conversion maps `(x,y,z)` to `(x,z,-y)`,
with each extracted seam root translated to its original live shoulder.
Rest inverses are transformed with that same coordinate contract.

For each side, author `wing_lower` sits at the live shoulder and aims bind +Y
along shoulder-to-elbow. Author `wing_upper` sits at the live elbow and aims
bind +Y along elbow-to-wrist. Shortest-arc swing retains author bind roll;
this does not reproduce original wrist twist. Desired frames are converted
back to parent-local matrices, retaining the source hierarchy.
All original weights, including opposite-wing and neck/back influences,
remain. Non-wing bind frames translate with the lobe shoulder.

This is a partial two-joint chain mapping, not a five-digit anatomical
retarget or an authored flight clip. The source has only two wing joints per
side and no separate original-rig digit counterparts. Its folded topology
does not gain genuine digit articulation by following these segments.
No finger-angle, pleat, color or opacity fitting was attempted.

The acquired mesh stays selected at every fold. There is no .96 threshold,
whole-player hiding or original-flight-geometry handoff. Explicit diagnostic
`setPose('rest')` shows the real bind rest; normal operation is `live`.

## Safety and appearance remain rejected

Original warm body, materials, controls, dragon/collision source and all
original collision-visible geometry stay unchanged. Only original wing
material rendering is suppressed. Added scene-sibling surfaces have no
complete collision adapter: **EXPERIMENTAL / NO SAFETY ACCEPTANCE**.
No CG, GPU or FPS acceptance. Strictoutside7max1, membrane and dense244
occlusion negatives remain OPEN.

Actual images show dark angular crushed sheets at rest/landing and coarse
pointed sails during takeoff. Shoulder integration remains crude; by 1.2s
the back view exposes apparent gaps between warm torso and wing lobes.
Author bind rest still shows the previous raised triangular sails.
Continuous deformation is demonstrated, finished anatomy is not.

## Focused checks and originals

Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/authoredmotion51`.

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5303 --strictPort
python3 tools/authoredmotion51-extract.py
npm run build
node tools/authoredmotion51-integrity.mjs /absolute/evidence/checks
ORIGIN=http://127.0.0.1:5303 node tools/authoredmotion51-trial.mjs /absolute/evidence/paired
ORIGIN=http://127.0.0.1:5303 node tools/authoredmotion51-skin.mjs /absolute/evidence/skin
ORIGIN=http://127.0.0.1:5303 node tools/authoredmotion51-lifecycle.mjs /absolute/evidence/lifecycle
ORIGIN=http://127.0.0.1:5303 node tools/authoredmotion51-gates.mjs /absolute/evidence/exact12
```

New checks pass: source/bind/production integrity, actual skin attribute IDs
and weights, rest identity, live pivots/axes, shrinking .96 perturbations,
101 finite fold samples retaining both imported wings, exact-once skeleton
texture disposal, seven lifecycle cases and 26 original 1600x900 captures.
The coarse numerical fold sweep's maximum adjacent vertex displacement is
2.9883 world units per .01 fold. This is not a motion-quality/speed gate.
No global deformation-quality acceptance is inferred from the .96 probe.

The real-game harness retains existing matched-state assertions. Three real
trusted E presses reach rest, takeoff and landing. Side/back captures at rest,
14/120 (~.12), .35, .7, 1.2s and landing have matching camera, lights, time,
controls, body materials and full original triangle coverage. Twelve matched
candidate/original pairs differ; two additional images show author bind rest.
All 26 original PNG hashes/dimensions and 11 source snapshots were rechecked.
The originals were opened and inspected, not accepted from assertions alone.

Existing build and contact-controller regression (4/4) pass. Existing
exact12 passes 12/12, current original-domain cuts 0/0, mid fold
.8394292560660658. This is not imported-surface proof. Historical392/373
expectedFAIL remains separate and unchanged, not rerun or relabeled.
Existing unchanged `contact9-bounds-regression.mjs` still FAILS at line63
calling line28 (`false !== true`). No gate or collision code was weakened.
The first gate adapter launch failed with a local file-URL ENOENT; only
transport code was corrected before the unchanged gate completed.

First reusable asset: 05:15:21.456Z, 83.18s after verified invocation.
First candidate original: 05:17:06.255Z, 187.98s after verified invocation.
Harnesses retain eight-minute stale and 20-minute bounds (the reused exact12
facility retains its existing eight-minute stale watchdog). All finished.
Only the proven actual listener child76638, parent76636, exact trusted cwd,
was signaled. Port5303 and PID closure checks both returned no record.
Ports5175/5178 and primary/annotated1.0 were not touched.
Collector-owned result/progress/exit and wrapper exit.json were not written.
No agent recursion, remote Git, publication, config, scheduler, install,
spend, new research/download or native GUI action occurred.
