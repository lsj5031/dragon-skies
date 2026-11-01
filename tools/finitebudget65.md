# Finite budget65

Trusted local continuation: branch `cg/finitebudget65-20261102`, start
`74a1643e579f5e62dbb9175e8fa287f378f365f6` (see exact provenance for
the full verified revision). No remote exists or was used. Port5334 only.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/finitebudget65`.

## Ownership and change

Before editing, inspected the root solver `projectPosedBody`, adaptive complete
posed-cover construction `protectObject`, signed finite-prism sweep
`supportSweepFraction`, direct `contactFraction`, and rollback/re-protect path.
Parent0138's fresh-floor and finiteexit64's handoff retain the final-source
second-settle timeout, independently of the passing original ramp.

The minimal change memoizes **whole boolean direct sweeps** by exact
`Vector3.equals` translation, inside one synchronous root solve. Accepted
cover centres/radii, support owners and baked world triangles cannot change
inside that call. Each answer is discarded on return. Nothing is cached across
pose, geometry, transform, world instance, arrival or controller transactions.
Failed boolean results never replace the final fractional scan. No samples,
triangles, padding, iteration counts, routes, speeds, gates or timeouts change.

## Measured evidence

- First artifact `profile-regression.json` was created 4m12s after wrapper start.
  It records a rejected broader cache: equal roots but slower execution.
- `sweep-regression.json` retains the smaller implementation's first deterministic
  profile: 70 meshes,79088 triangles, three bounded root solves reconstructed
  from Parent0138's actual second-approach pose. Query entries fall
  **1056125 → 857219**, identical roots, responses and blocker witnesses.
- Final `final-regression.json` adds a fourth solve and presentation-transform
  change: **1526575 → 1221466**, exact safe-result/default-OFF parity. A deliberately
  cross-call cache mutant changes the result and is killed. The first attempted
  lifetime fixture did not discriminate; a second fixture accidentally kept
  nominal-root recovery. Both failures remain in logs. The corrected fixture
  explicitly establishes posed history and detects unsafe lifetime reuse.
- These are deterministic query counts, not a full-route timing or GPU claim.
  Reconstructed covers do not inherit the route's persistent subdivision history.
  Counts include nested function entries, not unique physical probes. Actual
  `contactFraction` entries alone fall347347→245644 across the four solves.

## Actual routes and limitations

`floor-profile` runs the unchanged full floor route with optional CDP CPU and
precise-call profiling around the actual480-step second settle. It remains
**incomplete** after seven original1600x900 captures. The unchanged browser
timeout is followed by a blocked profiler retrieval; the original360s owned
browser timer closes the target. No usable profile is recovered. This is a
failed instrumentation attempt, not successful actual-call profiling or floor
closure. The independent full verifier fails on absent observations; all seven
frozen79088-triangle audits have zero exact intersections.

Serial `ramp-final` completes **12/12 PASS**. The unchanged independent full
verifier passes, checks all624 source/asset hashes and eleven original1600x900
images. The independent frozen79088-triangle audit finds zero intersections
in all eleven poses; complete padded-cover proofs remain intact.

The final ramp outside original was actually inspected. The entire diving
actor is visibly separated from the fixture at upper right, with its broad
pale membrane and back visible against water. This is not CG acceptance.

The floor second-approach original was actually inspected. The visible brown
finite fixture hides the lower body and paws. The actor's head, back and tail
remain visible. Images do not establish the paw band or aesthetic acceptance.

## Checks

Existing finite-exit, root-slide, contact-controller, signed-response,
complete-cover, exact head-cover, slope-contact, support-sequence and
pose-transaction checks pass. Production build passes with the existing
large-chunk warning. An initial invocation omitted required test fixture
arguments and failed before execution; correctly parameterized runs pass.

Current exact12-phase fold0/0 is not historical392/373 expectedFAIL.
No fold result is newly claimed. Original strictoutside7max1, membrane and
dense244 occlusion negatives remain OPEN. No CG self-award or headless GPU/FPS
claim. Assets, primary/annotated1.0, controls, art, cameras and reserved5175/5178
are untouched. Collector-owned outputs and wrapper-owned exit.json are untouched.
Parent remains sole integrator/publisher.

```sh
node tools/finitebudget65-regression.mjs /absolute/parent0138/fresh-floor /absolute/output.json
ORIGIN=http://127.0.0.1:5334 node tools/slopecontact52-game.mjs /absolute/floor translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/floor
node tools/headcover61-audit.mjs /absolute/floor
# Run ramp serially, omitting floor-edge only.
```
