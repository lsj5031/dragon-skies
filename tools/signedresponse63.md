# Signed response63, bounded collision continuation

Trusted worktree: `/Users/liu/Code/wingsoffire-cg-signedresponse63-20261102`.
Branch: `cg/signedresponse63-20261102`.
Verified start: `ea338be76437425f88978ad8c035bc755b7dfcd4`.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/signedresponse63`.
Assigned local listener: 5330. Parent replay5326 and reserved5175/5178 untouched.
Collector result/progress and wrapper exit files are not worker-owned.

## First bounded artifact and response ownership

`first-retained-signed-block.json` replays the actual retained cover sweeps from
the original floor's second-settle and outside phases. Both enter the bounded
raised ramp's side plane, not its zero-thickness skin:

- Second-settle: body, fraction0.9713803619173436.
- Outside: leg0, fraction0.9990611422220448.
- Inward plane normal: `[0,-0.2873472151409396,0.9578264863485174]`.
- Outward contact normal: `[0,0.2873472151409396,-0.9578264863485174]`.
- On the owned horizontal support, the feasible separating tangent is backward
  along Z. All actual prism planes, gaps, rates and desired moves are retained.

Four existing owners remain: controller intent, root collision, pending-pose
transaction, and exact limb support. No new response owner is registered.
The duplicate geometric-mode nearest-skin stance direction and fixed0.25m
support-normal fallback lift are disabled. The bounded signed entry plane
instead supplies the geometric separation at the existing root/pose owners.
Correction projects into the owned support tangent and uses the actual plane
gap, full cover radius and unchanged response skin. Each solver increment
retains the existing0.25m bound and iteration budget.
All covers in a transaction share the first finite-side geometric tangent. A cover can
enter through the roof while another enters a side; independently projecting
those normals caused opposing corrections. The shared tangent separates each
actual prism at both its hit time and endpoint, not just at its endpoint.

Raised upward skin no longer independently pushes against its signed-volume
response. This is response ownership only: the complete skin sweep still gates
every accepted root/pose, along with the unchanged signed sweep, limb plane,
complete-pose rollback and full cover geometry. Other solids keep their
ordinary response. No lift, controller/input/clock/speed/turn/pose changes,
anatomical exceptions, radius reduction, extra subdivision or infinite barrier.
Default-OFF behavior retains its original response path.

## Focused checks

New `signedresponse63-regression.mjs` uses anonymous actual fixture geometry.
It proves signed-only pose separation and acceptance, preserves requested root
descent, records the active plane and contact normal, and kills acceptance when
the new response is removed in favor of trusted start ea338be.
New `signedresponse63-actual.mjs` reconstructs the complete original accepted
second-approach actor, all70 meshes/79088 triangles. Its uncorrected0.1m descent
has457 blockers. The final solver retains that full requested descent with
0.050635054376414246m backward geometric separation and zero blockers. Earlier
endpoint-only/shared-direction attempts failed this new assertion, retaining
only0.04802414551878087m descent. They were not called passes.

Existing ownership tests pass: all28 original limb meshes/22638 covers retain
construction parity; one exact support owner; default-OFF30-step root/cover
parity on all70 meshes; signed-negative removal; independent zero-intersection
counterexample;1x/12x time steps; complete signed-unsafe pose rollback.
Existing complete-cover tests pass for all70 meshes/79088 triangles, complete
area partitions, unchanged0.03 scaled padding, and wall/ceiling/lowered/corner
negatives. Existing pose-transaction, root-slide, contact-controller, slope and
support-sequence checks pass. Production build passes with its existing chunk
size warning.

## Original-route evidence

Parent0038 was read only. Its fresh prior-source floor still fails the original
second-settle paw band; its independent ramp full verifier passes11 poses,
11 original images and624 source/asset checks. This confirms prior evidence,
not acceptance of this change.

`floor-v1` is exploratory pose-response-only source. It retains seven original
1600x900 captures and source snapshots, then times out in the second-settle
browser evaluation. It also retains an actual boulder-load fallback, so cannot
satisfy the original-world gate. Its unchanged full verifier fails; the frozen
capture audit is observational, not route acceptance.

`floor-final` is the intermediate root/pose response before removing the
competing raised-skin response. Its source snapshot and provenance distinguish
it from the final unified source. It is not final acceptance evidence.
`floor-unified` is the intermediate first-entry-plane response before the
whole-actor hit-time/shared-tangent repair. It also times out; it is not final
acceptance evidence.

**Route acceptance remains OPEN.** `floor-complete-response` records the
hit-time/shared-tangent intermediate source, before the final finite-side
selection. Its retained second-approach candidate still selects the opposing
roof tangent and exhausts12 solver passes; rollback retains a safe pose, but
this is not a settle pass. The final response selects the nearest actual
bounded side instead of that roof tangent. Final focused checks pass, including
the complete70-mesh direct descent and all inherited physical negatives.
The bounded session does not establish a complete final-source original floor
or ramp route. Neither secondNaturalSettle nor outsideNoContact is accepted.
Parent0038's prior-source ramp pass must not be relabeled as a final-source pass.

Full verifiers were invoked on the exploratory/intermediate captures and
fail their unchanged source-integrity check after subsequent source edits.
Their archived executed collision source is retained independently. Frozen
capture audits cover every retained image and do not substitute for a complete
route/full-verifier pass. No acceptance gate was weakened to turn these red
results green.

Actual original second-approach images from both intermediate runs were
inspected. The fixture dominates the view and the lower body is obscured.
No visual acceptance, CG self-award, native GPU or FPS claim.

Exact12-phase current fold0/0 remains distinct from historical392/373
expectedFAIL. No pose or fold source changed. Original
strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.

## Reproduction

```sh
node tools/signedresponse63-diagnose.mjs /absolute/contactsafe62/floor-signed /absolute/diagnosis.json
node tools/signedresponse63-regression.mjs /absolute/parent-20261101-2338/fresh-floor /absolute/response.json
node tools/signedresponse63-actual.mjs /absolute/contactsafe62/floor-signed /absolute/actual70.json
node tools/contactsafe62-regression.mjs /absolute/parent-20261101-2338/fresh-floor /absolute/ownership.json
node tools/headcover61-regression.mjs /absolute/parent-20261101-2338/fresh-floor /absolute/complete.json
ORIGIN=http://127.0.0.1:5330 node tools/slopecontact52-game.mjs /absolute/floor translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/floor
node tools/headcover61-audit.mjs /absolute/floor
# Ramp uses a fresh output directory and omits only floor-edge, run serially.
```
