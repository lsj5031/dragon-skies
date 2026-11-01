# Contact safety62, bounded local continuation

Trusted local worktree: `/Users/liu/Code/wingsoffire-cg-contactsafe62-20261102`.
Branch: `cg/contactsafe62-20261102`.
Verified start: `a6da1b0b755d3e6877d5c735c61b560c2c610936`.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/contactsafe62`.
No remote Git, external publication, installation, configuration, scheduler,
native GUI, new asset or spending. Parent remains sole integrator/publisher.
Collector-owned result/progress and wrapper-owned exit files are untouched.

## First signed failure and removed assignment

`first-signed-diagnosis.json` independently reproduces parent0008 floor's first
failure: `04-turn`, `leg0`, triangle618, signed ramp clearance
**-0.3487555609248573m**. The independent complete79088-triangle/316352-pair
oracle has **zero intersections** there. That does not satisfy the signed gate.
The original1600x900 image was actually inspected: the fixture obscures the
lower body. Neither oracle nor image is used to waive the original failure.

Four existing motion owners remain: controller intent, root collision,
pending-pose acceptance, and exact limb support. Geometry mode no longer
reassigns limb construction. The original leg/toe0.08 limit and complete
four-way padded claw covers remain. Their actual centers/radii exactly match
the trusted base on all28 original limb meshes (22638 covers). The original
body0.12 construction limit is also retained.

Nonlimb geometric subdivision bisects the longest edge instead of splitting
all four quadrants of a thin triangle. Edge identity persists through refits.
Both children partition the complete original triangle; every child is fitted
to all three vertices plus the unchanged0.03 local padding. No radius
substitution, omitted geometry, new exemption, pose or controller changes.
A1m thin triangle needs1458 covers rather than16384. Actual full-route counts
remain large; this is not a runtime-budget, GPU or FPS acceptance claim.

## Signed support repair

Subdivision alone still reproduced the floor safety regression. The collision
sweep now enforces the existing signed support contract when geometric mode,
finite-support landing and an owned exact support are all active.

For each other upward finite triangle, its actual footprint is extruded along
its normal down to the already-owned support plane. These bounded convex
prisms, indexed once per support plane, reject entry below a neighbouring
finite support even if its zero-thickness triangle is not intersected.
Sphere/plane interval clipping includes each complete cover's full radius,
linear radius growth and the existing1mm response skin. It clips existing root
intent and rejects pending unsafe animation. It authors no lift, reverse,
speed, turning, control, pose or clock change and creates no support owner.
The same signed predicate is used for observational sweeps. Default-OFF
behavior remains exact against the trusted base over30 steps.

## Focused checks

- New `contactsafe62-regression.mjs`: limb construction parity, single exact
  support owner, trusted-start30-step default-OFF roots/covers on all70 meshes, thin-triangle
  cover reduction, actual zero-intersection signed negative, killed trusted-base
  removal,1x/12x time steps, and complete signed-unsafe pose rollback pass.
- Existing `headcover61-regression.mjs`: all70 meshes/all79088 triangles,
  complete area partitions, every covering vertex plus original scaled padding,
  original horns/chin/jaw direct steps, wall/ceiling/lowered/corner negatives,
  high-dt rollback/history and default-OFF differential pass.
- Existing contact-controller, collision-index, body-envelope, terrain-envelope,
  posetransaction41, rootslide59, departurecover58, departureintent57,
  lipmotion56, seamdeparture55, seamrepair54, boundsrepair51, slopecontact52,
  supportsequence53 and jawrefine60 regressions pass.
- Production build passes, with the existing large-chunk warning.

Early harness/construction failures and genuine failed floor replays remain
under their own evidence names. `floor-v1` predates the final construction;
`floor-binary` proves subdivision alone did not repair signed safety.
Neither is final acceptance evidence. `floor-signed` uses the final collision
source, original input sequence, timing and thresholds, retaining all original
1600x900 PNGs,70-mesh states, source/asset hashes and trusted input.

## Original floor result, not route acceptance

`floor-signed`: **10/12**, compared with parent0008's9/12.
Complete signed finite safety now passes across all11 original captures.
The repaired turn minimum is **+0.4560680916481645m**. All original finite
meshes remain present. Independent complete capture audit finds zero
intersections and complete padded cover proofs in every capture.

**Second natural settle and outsideNoContact remain FAIL.**
The unchanged full verifier fails its original0–30mm paw-band assertion at
`06-second-settle`; it is not weakened or relabeled. At the outside capture,
the actor still overlaps the finite footprint. The current original route is
therefore not accepted. Actual inspection of the repaired turn shows the body
above the fixture but does not establish visual quality.

Exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL.
Both original12-phase facilities were rerun: current passes with0/0 in every
phase; the historical source reproduces392/373 at the pinned mid phase and
fails the unchanged nonintersection assertion as expected. Their original
1600x900 captures, transport/source hashes and executed adapter are retained.
Original strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.
Those unrelated visual acceptance gates were not rerun or relabeled.
Headless SwiftShader only. No CG self-award or GPU/FPS claim.

The first serial ramp completed all11 original captures safely, including
both0–30mm natural settles and a zero-footprint outside capture, but retained
the reported harness bug: no root clip meant `firstClip` was undefined and
`writeFileSync(JSON.stringify(undefined))` threw before route finalization.
The harness now records explicitJSON null when no clip occurred. It changes
no gate, step, input or observation. The failed run remains `ramp-signed`;
the corrected serial rerun is `ramp-final`. Floor evidence retains the earlier
harness source snapshot; its collision source is identical to the final one.
**Corrected ramp:12/12 PASS.** The unchanged full finite verifier passes
all11 poses,11 original images and624 source/asset checks. Its independent
complete79088-triangle capture audit also passes every image's containment
proof with zero intersections. The final ramp sustained image was actually
inspected: small actor, fixture-dominated framing, no visual acceptance claim.

Remaining floor work is not solved by this safety repair. The new constraint
clips/rejects signed entry, while the existing stance retreat still derives its
direction from nearest zero-thickness skin contacts. A signed-only obstruction
can therefore lack a useful tangent retreat direction. That is a follow-up
response investigation, not permission for added lift, altered inputs, reduced
padding or a relaxed paw/outside gate.

## Reproduction

```sh
cd /Users/liu/Code/wingsoffire-cg-contactsafe62-20261102
node tools/contactsafe62-diagnose.mjs /absolute/parent0008/fresh-floor /absolute/diagnosis.json
node tools/contactsafe62-regression.mjs /absolute/parent2338/fresh-floor /absolute/regression.json
node tools/headcover61-regression.mjs /absolute/parent2338/fresh-floor /absolute/complete.json
./node_modules/.bin/vite --host 127.0.0.1 --port 5326 --strictPort
ORIGIN=http://127.0.0.1:5326 node tools/slopecontact52-game.mjs /absolute/floor translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/floor
node tools/headcover61-audit.mjs /absolute/floor
# Original ramp: omit only floor-edge, use a fresh output directory, run serially.
```
