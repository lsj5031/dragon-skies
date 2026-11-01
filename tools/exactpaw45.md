# Exactpaw45: default-off exact limb-plane support

This is a bounded contact experiment, not production safety or CG acceptance.
The unchanged original 3.39 m root gate remains FAIL in the opt-in experiment.
Original strictoutside7max1, membrane and dense244 negatives remain OPEN.
Current twelve-phase fold 0/0 and historical 392/373 expected FAIL are distinct;
neither was rerun or reclassified here.

## Change

The existing collision module already has registered exact solid triangles,
complete animated triangle covers, accepted-pose rollback and contact-aware
advancement. There is no convex-contact dependency. A per-controller,
default-off `useExactLimbSupport` adapter derives its plane from an actual
registered upward solid triangle, below the querying root.

For leg/toe/claw meshes only, exact signed vertex distances replace padded
sphere contact against coplanar upward support triangles. The minimum signed
vertex distance is also the exact triangle-plane minimum, because distance is
affine over each triangle. Nonnegative endpoints protect linear interpolation
against the plane. Root sweeps clip against the previous exact minimum.
This does not prove nonlinear rig motion at unsimulated times.

All complete padded covers still exist with unchanged radii and padding.
Head/body/wings use them against everything. Limbs still use them against all
walls, roofs and noncoplanar solids. Terrain protection is unchanged. The plane's
extension is deliberately conservative, so this is not a finite-platform,
ledge-walking or general terrain-contact solver. Slopes have bounded safety
coverage, not a demonstrated four-foot planted slope animation.

The existing stancefeedback44 pose owner is reused unchanged. No target
constant, production anatomy, controller, camera, material, floor, asset or
threshold changes. The new owner defaults off and restores methods on disable,
context loss and disposal. Same-registry context restoration reenables the
owner. Real Sponza loss disposes its registry, so restoration instead leaves
the owner disabled with `collision registration changed`.
Arrival revisions invalidate its old support plane.
Teardown retains cover history, rather than accidentally invoking the nominal
3.4 m root fallback. Existing trial files remain byte-identical to local base
`362343cbfa3ebc268e3809d64960a4a275fed939`.

## Reproduce

Use only port 5288:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5288 --strictPort
```

Open `/src/assettrial/exactpaw45.html?q=high&contact=posed&advance=contact&exact=limb`.
Omit `exact=limb` to keep the owner disabled. The trial entry and support-owner
modules are not part of the production entry. The collision API remains
compiled but inactive in production; it is not a default-safety change.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/exactpaw45`.

- `tools/exactpaw45-natural.mjs OUT`, with `ORIGIN=http://127.0.0.1:5288`:
  independent baseline/candidate natural trusted-E landing and takeoff,
  matched entry pixels/state/lights, ordered 1600×900 originals, per-step
  full-mesh plane observations, moving flight, actual WebGL loss/restoration,
  exact takeoff/arrival/disposal geometry comparisons. The baseline uses the
  preserved stancefeedback44 owner with the original conservative contacts.
- `tools/exactpaw45-geometry.mjs OUT.json`: actual full Dragon on a registered
  flat solid plane. Four seconds settle at approximately 15.00003 mm.
- `tools/exactpaw45-head.mjs OUT`, same `ORIGIN`: pinned unchanged original
  adversary assertions, with exact support active for head-first rollback,
  fast/grazing/500 ms wall crossings, downward motion, roof underside/open
  roof and departing-floor/entering-second-wall.
- `tools/exactpaw45-regression.mjs OUT.json`: complete-mesh ±0.3 rad sloped
  floor adversaries, default-off identity, lifecycle, arrival invalidation,
  ownership checks and exact preservation of original files.
- `tools/exactpaw45-verify.mjs EVIDENCE`: source hashes, original PNG dimensions
  and hashes, all 2,536 final observations, strict contact/root outcomes and
  the first-artifact deadline.

Existing default parity (32,634 collision comparisons, 720 controller/pose
steps), body-envelope root clearance, landing-support regression and production
build pass. Build retains its existing large-chunk warning.

## Results and retained failures

Natural baseline paw minima: approximately **79.532 mm**. Candidate: **15.000 mm**
for all four feet, accepted and not recovering at the settled observation.
All **79,088** visible triangles stay above the actual authored floor plane at
each observed step. The original root gate remains explicitly FAIL, with
candidate minimum approximately **1.253 m**, not the required **3.39 m**.

`game/` retains the first failed same-root assay and its ten PNGs. Disabling
the first adapter implementation discarded cover history, so the original
support solver's dt-zero projection fell back to its nominal 3.4 m sphere,
lifting the root. That failure is not relabelled a pass. `geometry.json`
retains the one-second 38.86 mm settle failure; no target was changed.
The four-second proof is saved separately. `natural/` retains the intermediate
paired run. `natural-final/` retains the discovered real-context registry
replacement failure. `natural-lifecycle-final/` binds the final implementation
and fail-closed browser lifecycle, and is the verifier's input.

Actual image inspection: the paw-inspection views retain the complete animal,
both folded wings and all feet. The candidate is numerically closer to the
floor, but the small curled claws, procedural folded-wing fans and displaced
looking ground shadow still make the stance read as hovering. The original
simple dragon also remains visually mismatched to the detailed Sponza scene.
Departure images show real forward/upward movement. Numerical contact is not
visual-quality acceptance. Headless SwiftShader is not GPU/FPS evidence.

No asset acquisition, remote Git, publication, dependency install or background
scheduler change. The parent alone integrates/publishes. Collector-owned
result/progress/exit files and wrapper-owned exit.json are untouched.
