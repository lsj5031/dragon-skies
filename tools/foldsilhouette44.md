# Fold silhouette 44, default-off developer pose trial

Trusted local continuation: `cg/foldsilhouette44-20261101`, base
`8b0116b066f272283d0c337bdcdfd3482426ebd8`. No remote Git operation.

## Implementation

Dedicated entry:
`/src/assettrial/foldsilhouette44.html?q=high&look=trial&fold=layered`.
Omit `fold=layered` for the unchanged resting pose. The existing combined
contact experiment remains an independent opt-in:
`&contact=posed&advance=contact`.

`createFoldSilhouetteTrial(dragon)` owns only that instance's `_poseWing`.
It first evaluates the original rig, then smoothly reposes the existing five
digit chains and resamples their existing membrane ribs. The wrist, elbow,
shoulder, wrist-to-hip hinge, two complete sheets and topology are inherited.
Curved, staggered tip placement and outward knuckle bends give the resting
hand a broader folded membrane envelope rather than five nearly parallel rods.
The existing smooth fold interval controls rest/takeoff/unfold continuity.
At an unfolded pose the original output is exact.

Enable/disable/dispose are idempotent. Disabling restores the inherited method
without a residual own property; disposal does not overwrite another owner.
No prototype, controller, collision, stance, material, face/body source,
asset, dependency, subdivision, production entry or production default changes.
The existing warm material trial and licensed Sponza are reused, not replaced.

## Evidence and checks

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/foldsilhouette44`.

- Existing exact 12-phase gate, **default and candidate independently 0/0**.
  The exact mid-takeoff fold remains `0.8394292560660658`.
- Existing **237/237 wing gate**, zero fan/arm cuts; its unchanged sheet-domain,
  area, topology, actual billow and lag assertions pass.
- Existing actual-head continuity adversary **8 cases pass** with the trial
  installed. This remains independent of the wing gates.
- New lifecycle check passes: default identity, two-instance isolation,
  unchanged controls, exact restoration, exact unfolded identity, both blend
  boundaries and head identity. The largest boundary delta across a
  `2e-7` fold interval is approximately `1.43e-6`.
- Matched original **1600×900** side/rear/three-quarter rest views and ordered
  trusted-key E takeoff views. Source/PNG hashes and full root, camera, time,
  controls, head and topology records accompany originals. The final combined
  capture additionally checks actual lights and non-wing mesh positions,
  topology, transforms and visibility.
- Production build passes with its existing large-chunk warning. Integrity
  verifies protected paths unchanged and no trial/test globals in production.

`tools/foldsilhouette44-gates.mjs` runs the original gates without changing
their phase lists, intersection calculations, tolerances, assertions or
screenshots. It pins RAF, uses local port 5287 and SwiftShader, installs the
optional instance trial, and skips redundant offscreen draws. Every original
screenshot still renders the real scene. Executed gate sources and original
hashes are retained for inspection.

Capture prewarming waits for the real release coast before shader compilation,
as in the previous combined harness. Existing asset deadlines are unchanged;
this does not prove cold-load reliability.

## Inspection and limits

Actual original PNG inspection finds more exposed warm membrane, a rounded
staggered trailing contour and distinct knuckle depth. The leading Z elbow
and wrist remain readable. Three-quarter improvement is smaller than the rear
view, and visible digit struts remain; this is a bounded art trial, not an
accepted finished character. The rear reads partly open, not like a finished
tightly layered folded cloak. Parent art review remains necessary. Unfolded
images match the baseline.

Rejected lower-tip evidence is preserved: it changed the natural root height.
An early rounded-contact reapplication also failed the new blend-onset check
and was corrected, not excused with a wider tolerance. Early screenshot
timeouts and scene-load sequencing failures remain in their original folders;
they are not counted as passes. `final-originals-v4` is a matched coast fallback,
not proof of loaded Sponza. `accepted-fixture-v4` verifies both actual scene
loads; “accepted” in that folder name refers only to fixture readiness.

Historical **392/373 remains expected FAIL**, distinct from current exact
12-phase 0/0. It was not rerun or reclassified. Original
**strictoutside7max1 / membrane / dense244 occlusion negatives remain OPEN**.
No CG self-award, zero-gap/global collision guarantee, GPU or FPS claim.
Headless Chrome uses SwiftShader.

## Reproduction

Use only the assigned trusted worktree and port **5287**:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5287 --strictPort
ORIGIN=http://127.0.0.1:5287 node tools/foldsilhouette44-trial.mjs /absolute/output --combined
node tools/foldsilhouette44-gates.mjs /absolute/exact12 exact12 --candidate
node tools/foldsilhouette44-gates.mjs /absolute/sweep237 sweep237 --candidate
ORIGIN=http://127.0.0.1:5287 node tools/foldsilhouette44-lifecycle.mjs /absolute/lifecycle
ORIGIN=http://127.0.0.1:5287 node tools/foldsilhouette44-head.mjs /absolute/head
npm run build
```

Parent alone integrates or publishes. Collector-owned result/progress/exit
outputs and wrapper-owned `exit.json` are untouched. Existing primary/annotated
1.0 work, assets, user work and ports 5175/5178 are untouched.
