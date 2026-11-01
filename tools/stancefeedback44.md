# Stancefeedback44: retain the strict contact failure

Default-off experiment only. Production dragon, controller, collision, camera,
materials, body geometry, acquired assets and the seven prior stance43 files
remain unchanged from trusted local base
`ce17dadec9e26908f75ccf979a830fcb02a13c63`.

Run only on the assigned port:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5286 --strictPort
```

Open `/src/assettrial/stancefeedback44.html?q=high&contact=posed&advance=contact&stance=feedback`.
Omit `stance=feedback` for exact default-off method identity.

## Root cause

The original support solver moves root from short forelimb reach and projects
against the prior posed body. The prior stance then puts paws back at fixed
world-space targets. Complete rendered-limb collision covers push root upward,
and the next pose extends downward again. This circular assignment causes
forechain infeasibility, not a missing lower paw-target constant.

The new reversible per-instance support owner uses raw authored socket/reach
for nominal root height. It measures actual full rendered leg/toe/claw sole
depths, aligns toes with the horizontal support and makes support paw targets
root-relative. All four chains commit together within the prior explicit
extension bounds. Existing collision still owns every final collision response
and accepted pose. No collision flag/radius/cover/padding is removed or shrunk.
The horizontal authored atrium is the scope, not arbitrary sloped terrain.

The owner delegates airborne/takeoff and arrival to the original method and
restores exact method/own-property identity on disable, context loss and
idempotent disposal. Its `applied` flag means a candidate was generated, not
that collision accepted it. `accepted` deliberately stays false.

## Why the contact gate must remain red

The unchanged complete-triangle sphere covers include 30 mm isotropic padding.
For any contained vertex, distance from vertex to support plane exceeds the
cover's signed bottom clearance by at least 30 mm, with extra overhang unless
the vertex lies exactly on the downward radius. Curved finite paw triangles
have strict additional overhang. A nonpenetrating padded cover therefore cannot
produce a visible curved paw minimum in the original strict 0–30 mm band.
The collision response also retains its original 2 mm separation.

`stancefeedback44-geometry.mjs` instruments only names and copies of returned
centers/radii in the actual unchanged collision source. It retains the exact
source hash and observation strings. Its actual full-mesh fore/hind minimum
visible-gap bounds are approximately 64.5/77.0 mm on the exact triangle plane.
These bounds are a geometric diagnostic, not a redefined contact threshold.

Natural trusted-E browser evidence retains FAIL. The one-owner chains solve,
but the accepted-pose transaction rejects repeated candidate steps rather than
letting them intersect. A safe retained presentation is not a settled accepted
stance. The same-root pair has approximately 79.8 mm visible paw minima.
Measured full-mesh sole depths are approximately 44.0 mm fore and 64.6 mm hind.
No contact, visual-quality or CG acceptance is claimed.

## Reproduction and checks

Evidence directory:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/stancefeedback44`.
Every browser tool uses pinned port 5286. Adapters retain original assertions
and expose their transport-only port/module-origin changes.

- `node tools/stancefeedback44-regression.mjs OUT.json`: new 237-phase actual
  full-mesh preservation/execution, default-off/arrival/context/disposal checks.
- `node tools/stancefeedback44-geometry.mjs OUT.json`: geometric incompatibility
  witness using unchanged full cover generation, expects retained failure.
- `ORIGIN=http://127.0.0.1:5286 node tools/stancefeedback44-trial.mjs OUT`:
  original 1600×900 captures, trusted natural E transitions, matched before/after
  pair, every-vertex authored-floor observations and strict contact failure.
  Collision instrumentation only observes names and cover bounds. Original
  asset deadlines and all contact/orientation/lifecycle assertions remain.
- `ORIGIN=http://127.0.0.1:5286 node tools/stancefeedback44-head.mjs OUT`:
  pinned original genuine head-transform, root adversaries and second-wall
  gates, with this owner installed on each actual full Dragon.
- `node tools/stancefeedback44-fold.mjs --expanded OUT URL`: exact current
  twelve-phase fixture, using `http://127.0.0.1:5286/?q=high` as its original
  product entry. All twelve phases pass at 0/0 with unchanged sheet/billow/lag
  gates. A separately retained combined-contact-scene attempt timed out and is
  not called a pass. Historical 392/373 is not rerun or reclassified.
- Existing `node tools/contactadvance42-parity.mjs` and `npm run build`.
- `node tools/stancefeedback44-verify.mjs EVIDENCE`: verify dimensions, hashes,
  captured-source identity, geometry/lifecycle/safety and retained contact FAIL.

Original strictoutside7max1, membrane and dense244 occlusion negatives remain
OPEN. Current twelve-phase 0/0 is distinct from historical 392/373 expected
FAIL. Headless SwiftShader is not GPU/FPS proof. Authored-floor triangle-plane
clearance and bounded wall adversaries are not universal swept-scene safety.
No publication or acceptance award. Parent alone integrates.
