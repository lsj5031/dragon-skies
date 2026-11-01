# Bounded seam contact repair candidate

**Full floor-edge acceptance remains OPEN.** Do not substitute the ramp route,
extend the departure timing, or waive the finite-outside gate.

The retained sequence-03 route starts at `[-650,128,495]`, turns for 72 steps,
and retains the `.01` rad turn and 0–30mm paw gates. The fresh baseline
reproduces approximately 1.184208m second-settle gaps and 120/120 rejected
sustained proposals with one frozen membrane fingerprint.

## Cause and bounded response

Collision discovery previously ignored the existing 2mm response skin while
the sweep already stopped at 1mm. Separating corrections could therefore
never be discovered before rejection. For an owned exact support, discovery
now includes that existing skin. Sphere radii and padding are unchanged.

A neighbouring finite raised lip can also lift a standing root into a false
pedestal. Candidate stance responses retreat away from the finite contact
point along the owned support tangent. On rejection, only the restored old
pose may make a bounded, complete-cover-swept retreat, or lift if the accepted
pose straddles the lip. All endpoint, residual, sweep and support-identity
checks remain authoritative. The fallback itself keeps the original normal
response, not a second uncontrolled tangent solve.

FlightController still owns intent/perched; stancefeedback44 owns root-relative
paws/sole feedback; collision owns cover history and presentation acceptance;
exactpaw45 owns only the registered limb support exception. A controller
`perched` flag or restored accepted presentation is not itself contact proof.

## Reproduce

From this trusted worktree, using existing dependencies:

```
./node_modules/.bin/vite --host 127.0.0.1 --port 5308 --strictPort
ORIGIN=http://127.0.0.1:5308 node tools/slopecontact52-game.mjs /absolute/out translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/out
node tools/seamrepair54-regression.mjs
node tools/supportsequence53-regression.mjs
npm run build
```

Run the ramp regression by omitting only `floor-edge`, not by replacing the
floor-edge acceptance run. A nonzero full-route result remains a failure.
The independent verifier now saves the complete pose/negative/provenance
report before exiting nonzero for a retained outside-footprint failure.
Its original zero-footprint gate is unchanged.

Evidence is under
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/seamrepair54`.
See the evidence handoff for exact terminal runs and unresolved gates.
The new box regression tests the finite raised-edge response, not the entire
game or arbitrary geometry. Actual-game captures retain all 70 meshes and
79,088 triangles, original 1600x900 images, transforms, and source hashes.

Only collision and regression/tools were edited. No art/main/camera, anatomy,
world geometry, scale, asset, flight/input or support authorization edits.
No current/historical fold rerun: exact12-phase0/0 remains distinct from
historical392/373 expectedFAIL. Original buried coordinates and original
strictoutside7max1/membrane/dense244 negatives remain OPEN.
Headless SwiftShader only; no CG, GPU, FPS, continuous swept-mesh or release
acceptance claim. Parent alone integrates/publishes. Collector/wrapper outputs
are not owned by this writer.
