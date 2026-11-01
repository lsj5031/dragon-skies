# Geometric padded head clearance, bounded continuation

Trusted local worktree `/Users/liu/Code/wingsoffire-cg-headcover61-20261101`,
branch `cg/headcover61-20261101`, verified starting SHA
`e20b16065203a0a5fc5799322a32a906dd6a2004`. No remote Git.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/headcover61`.
Parent is sole integrator/publisher. Collector-owned outputs and wrapper
`exit.json` are untouched. No other listener, asset, user work, scheduler,
configuration, installation, remote publication or native GUI was touched.

## Removed premise

Read parent-20261101-2338 fresh-floor causal evidence and original pose.
Actually inspected the original 1600x900 departure image. Handpicking mouth
mesh names did not provide complete head clearance. The first blocker is
horns indices2304–2688, radius0.9972925110865675, fraction0.596012664782086;
later blockers include already-single-triangle chin patches.

There remain exactly four motion owners: controller intent, root collision,
pending animated-pose acceptance and exact support. This change adds no motion
owner, lift, reverse, pose, camera or controller response.

`createCollision({geometricCoverRefinement:true})` is explicit and default-OFF.
It replaces name-based accuracy selection in this path with proximity to actual
registered finite geometry. Existing fixed-range splitting, triangle midpoint
subdivision and parent-history mapping are reused. A0.25m discovery margin
uses the existing displacement budget to discover prospective cover overhang;
it changes partitioning, not any movement or safety threshold.

Every child radius is independently fitted to all three actual subtriangle
vertices, then receives the original0.03 local padding. The existing0.04 local
triangle-cover stopping bound is reused. No substituted radius, shrunken padding
or omitted triangle. Midpoint splits partition the entire original triangle.
Splits persist across pose rejection. Unchanged fully tight local geometry
reuses its leaves; observational triangle coordinates are transformed only when
requested, not eagerly copied into every cover at every simulation step.
The old default and jaw-only paths remain available unchanged.

Exact limb support retains its existing ownership and geometric exemption.
Diagnostic raw padded foot vertices near the support plane are not head
obstructions and are not used to justify abandoning the task.

## Focused certificates and tests

`headcover61-evidence.mjs` independently sweeps all79088 original actor
triangles against all four exact finite fixture triangles:316352 pairs,
zero intersections. It independently bisects closest-point distance for the
original horns cover and certifies every original blocker vertex plus original
scaled padding. Lowered-floor/wall/ceiling complete-mesh negatives detect
721/1986/264 intersections. Its sampled constructive padded-point search is
only a witness search, not a proof that no interior padded intersection exists.

`headcover61-regression.mjs` proves the exact original horns, chin and jaw
steps clear with the new complete padded covers. Renaming those meshes does
not change construction. Every triangle of all70 meshes is accounted for;
subtriangle area partitions and all covering vertices plus scaled padding are
checked. Maximum measured containment excess is below1e-9m. The complete
original actor's identical direct translation, with unchanged registered exact
support, clears16470 covers with zero blockers.

New wall/ceiling/lowered/corner,1x/12x displacement, full-coordinate animated
rollback, retained safe root, persistent child-history and subsequent accepted
pose checks pass. The exact trusted local base is a killed removal negative.
Thirty default-off steps match that base exactly in root and cover output.

Existing contact-controller, collision-index, body-envelope, terrain-envelope,
posetransaction41, rootslide59, departurecover58, departureintent57, lipmotion56,
seamdeparture55, seamrepair54, boundsrepair51, slopecontact52 and
supportsequence53 regressions pass. Existing jawrefine60 regression passes.
Production build passes with its existing large-chunk warning.

These prove bounded frozen translation and construction, not nonlinear
animated CCD, global clearance, GPU performance or CG acceptance.

## Real-route evidence and retained failures

The unchanged route harness opts into this collision construction and guards
only assigned port5324. Original inputs, timing, speed, turning/outside
thresholds, camera, finite fixtures, all assets and complete original world
remain unchanged. Captures retain original1600x900 PNGs, full mesh/matrix
states, trusted key input and source/asset hashes.

The first exploratory original-floor run completed but failed finite safety
and second settle; source construction changed during that run, so it is not
final acceptance evidence. It remains intact.
The uncached final-floor/final-ramp attempts retain genuine protocol timeouts;
the incomplete ramp verifier fails because observations were never finalized.
Neither is relabeled a pass. The serial cached replays are recorded separately.

Actual inspection includes parent departure, candidate floor departure and
candidate ramp sustained stance. The floor actor remains heavily obscured by
the orange fixture in projection. No visual acceptance claim.

Exact12-phase fold0/0 remains distinct from historical392/373 expectedFAIL.
Original strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.
None was weakened or relabeled. Headless SwiftShader only; no GPU/FPS claim.

## Reproduction

```sh
cd /Users/liu/Code/wingsoffire-cg-headcover61-20261101
node tools/headcover61-evidence.mjs /absolute/parent2338/fresh-floor /absolute/proof.json
node tools/headcover61-regression.mjs /absolute/parent2338/fresh-floor /absolute/regression.json
./node_modules/.bin/vite --host 127.0.0.1 --port 5324 --strictPort
# Separate process; choose a fresh absolute output directory:
ORIGIN=http://127.0.0.1:5324 node tools/slopecontact52-game.mjs /absolute/floor translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/floor
# Omit only floor-edge for the original ramp route.
```
