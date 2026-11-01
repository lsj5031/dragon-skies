# Finite flight-intent correction, original floor departure still OPEN

Trusted local continuation: `cg/departureintent57-20261101` at
`bc0c0f54383ece15eeed57941323a8663a4517a8`. Cwd, branch and SHA were
verified before edits. Start recorded at 2026-11-01T08:47:51Z.
No remote Git operation, delegation, installation or publication.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/departureintent57`.
Collector-owned result/progress/exit and wrapper exit.json were not written.
First concrete actual-game reproduction and source snapshots were saved
within the first two minutes; no eight-minute stale interval occurred.

## Reproduction before production edits

Read lipmotion56's report, earliest sweep and premise, and parent
20261101-2138's fresh-seam game and independent verification.
The fresh `before-floor` reproduces **11/12**, solely outside, with all
11 original 1600x900 PNGs byte-equal to that parent's fresh sequence.

At the first original trusted W step:

* root `[-650.0967076457182,121.51151079188342,501.00613283290625]`;
* actual pitch +0.1165067479, input pitch -1, speed 12.582657;
* finite top under root 120m, terrain here and ahead -26m;
* `_floor()` returns 129m, so the unchanged extra 8m safety condition forces
  climb despite dive intent.

The final baseline pitch is +0.404711403, speed 8.5m/s. The accepted root
sweep already preserves ascent. The remaining controller conflict combines
the finite top's terrain-altitude margin with SWOOP thrust/posture during
actual forced ascent. Existing finite triangle queries, terrain envelope,
accepted-cover ownership and contact advancement provide the needed
distinction; no new library is needed.

## Retained bounded change

Only explicitly opted-in, manually commanded negative pitch with an owned
accepted complete-cover history uses finite flight clearance.
Automatic/neutral flight, unowned callers and production defaults retain
the historical combined support query. Landing queries are unchanged.

Terrain retains its original altitude margins. Registered finite solid tops
instead request the existing near-contact ascent response when the next
actual horizontal complete-cover sweep is blocked by an upward support face.
This query reuses the original triangle advancement, radii, skin and support
exemption. It does not grant permission for a root move. Every root and pose
still goes through the unchanged complete direct sweep, including ceilings,
walls, rollback and exact support constraints.

Finite safety ascent selects CLIMB before altitude, thrust and posture
shaping, and retains that coherent mode while actual pitch remains positive.
The original pitch damping, speed/thrust/gravity/lift constants are unchanged.
No root solver response, actor geometry, camera, asset or main change.

## Trials retained, not awarded

* `terrain-owner-floor`: blanket finite-top bypass loses near-contact
  recovery. Game safety FAIL; independent complete geometry rejects it.
  Final minimum approximately -1.943m. Not retained.
* `finite-sweep-floor`: geometric recovery stays clear but outside fails.
* `coherent-intent-floor`: recovery also selects climb thrust; outside fails.
  Its ramp game is 12/12, but the independent verifier rejects its missing
  exercised-rejection observation. That verifier gate was not weakened.
* `manual-contract-floor`: neutral/automatic parity restored; outside fails.
* `final-floor`: coherent mode now precedes all flight shaping.
  Game **FAIL, 11/12**, independent verifier **FAIL solely outside**.

Every trial's original captures, actual mesh arrays/matrices, state,
observations, source snapshots and provenance remain in evidence.

## Retained source validation

Thirteen focused regression tools pass:
seamdeparture55, seamrepair54, supportsequence53, contact-controller,
collision-index, body-envelope, terrain-envelope, posetransaction41,
contactadvance42, boundsrepair51, slopecontact52, lipmotion56 and the new
departureintent57 regression. Existing minimal ascent, ceiling, rollback and
default-off checks remain unchanged.

The new regression uses actual Dragon geometry and controller updates,
checks terrain versus finite support, explicit manual permission, unowned
and revoked ownership, geometric lip recovery and coherent ascent mode.
Twelve default Dragon perch/takeoff/held-dive steps match the authorized
local base exactly in roots, controls, envelopes and mesh hashes.
Its ownership-removal mutant restores actual climb against held dive intent.
Early test-setup failures are retained; the final fixture correctly poses
the Dragon before registering accepted cover history.

`npm run build` and whitespace checks pass. The existing large-chunk
warning remains. Historical contact9-bounds/trunk-collision/compoundcontact47
failures documented by lipmotion56 were not rerun or relabeled as passes.

## Original acceptance remains unresolved

Final floor uses the original start, natural landings, timings, trusted W,
turn .01 threshold, 0–30mm paw band and zero-outside gate.
The release asset loaded within the unchanged 5s gate. All ten captures
before W are byte-equal to the baseline. Both stances retain four roughly
15mm minima; second sustain has 120 distinct presentations and zero rejected
proposals. Outside has 180 distinct presentations, zero rejected proposals
and 83 clipped root moves.

Final root:
`[-648.321555677537,124.23491507963072,512.8306717366752]`.
Actual pitch is now -0.158313267 and speed 12.768065m/s. Original final
footprint is still nonzero: independent complete 79,088-triangle clipping
counts 24,457 covered actor/support-triangle pairs. This count is not an
area or a count of unique actor triangles. Its minimum is +0.813556m.
The lowered actual-actor negative remains red at approximately -0.485m.
Corrected intent does not remove the early finite-cover root obstruction
within the unchanged route timing. No floor-route acceptance.

Final ramp is **game PASS, 12/12; independent verifier PASS** in `final-ramp`.
All 11 original1600x900 PNGs, complete79,088-triangle geometry, exercised
rejection observations and lowered-actor negative (approximately -0.462m)
pass. The original world loaded within the unchanged gate. This does not
replace the floor failure.

Final floor second stance, edge transition and outside originals were
actually opened and inspected. The final actor still visibly overlaps the
orange fixture in projection. Earlier coherent ramp departure was inspected
over water, but its independent exercised-rejection gate remained failed.
Final ramp departure was also actually opened and inspected over water.
No hiding or visual acceptance award.

## Reproduce

```sh
cd /Users/liu/Code/wingsoffire-cg-departureintent57-20261101
node tools/departureintent57-regression.mjs
node tools/seamdeparture55-regression.mjs
./node_modules/.bin/vite --host 127.0.0.1 --port 5314 --strictPort
# Separately, with a fresh absolute output directory:
ORIGIN=http://127.0.0.1:5314 node tools/slopecontact52-game.mjs /absolute/out translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/out
# Omit only floor-edge for the separate original ramp route.
```

The harness's explicit assigned-port/provenance guard changes only to5314;
its added intent records are observational. No route or gate changes.
Ports5175/5178, primary/annotated1.0 and all existing assets/user work remain
untouched. Listener child59288, parent59286, was proven to be this worktree's
Vite on5314 before TERM. A subsequent listener query confirms5314 closed.

Exact12-phase fold0/0 was not rerun or conflated with historical392/373
expectedFAIL. Original strictoutside7max1/membrane/dense244 negatives remain
OPEN. No global CCD, CG, release, GPU or FPS award. Parent alone integrates
and publishes.
