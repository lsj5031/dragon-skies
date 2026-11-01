# Sweep broadphase66

Trusted local continuation from `101bbcdabfe3f5961cc5eefc399dd9ee5d603eef`,
branch `cg/sweepbroadphase66-20261102`. No remote exists or was used.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/sweepbroadphase66`.
Only port5336 is assigned. Parent remains sole integrator/publisher.

## AttackPremise and ownership

Old premise: memoizing repeated root intents alone would close the real-game
budget. It did not.

Three owners were inspected: root resolution (`projectPosedBody`), complete
posed-cover proposal/rollback (`protectObject`), and independent final sweep
validation (`inspectRootSweep`). Existing acceleration includes coarse/fine/
dense triangle grids, static bucket bounds, immutable triangle caches and
per-support finite-prism grids. Three.js is the existing geometry dependency;
no new dependency or spatial library was added.

The first concrete profile/behavior artifact was retained about two minutes
after start. `attack-premise-profile.json` includes per-owner reconstructed
counts and streamed actual persistent-route counters. Its actual interval
reaches second-settle without CDP profiling or a blocking profile retrieval.
The actual counts exposed the direct signed tangent-correction owner:
support-sweep entries exceed contact-sweep entries substantially there.

## One conservative broadphase

One shared swept-group AABB rejection now precedes world contact narrowphase
and direct signed tangent correction. Each sphere still contains every leaf
of its original complete posed triangle group. Bounds contain both endpoint
radii, every intermediate linear centre/radius and the original response skin.
The existing world grids reject only disjoint triangle bounds. Exact original
containment-ray buckets with any closed shell always defer to winding, without
tightening its edge tolerances. Signed forbidden volumes use the original
finite-prism bounds and registration cache. Owned support filtering is exactly
the original narrowphase filtering.

No pose-dependent broadphase answer is cached. No triangles, samples, covers,
subdivisions, padding, iterations, controls, motion, routes, gates or timeouts
were removed or changed. The production/default-OFF branch bypasses rejection.
The original full solver still decides every potentially intersecting case.

## Focused evidence

`tools/sweepbroadphase66-regression.mjs` compares with the unpruned local base.
It reconstructs all70 meshes/79088 triangles from retained actual floor
second-approach and ramp second-approach/second-settle/second-sustained poses.
It compares roots, responses, blocker witnesses, cover counts, transform changes
and default-OFF results. A second mode preserves each retained perched state
and re-registers its real finite support before comparing signed response.
Reconstructed subdivision histories are not the original route's persistent
history.

924 direct near-boundary cases compare changing-radius sweeps, horizontal and
oblique signed finite supports, owned supports, upward filtering, closed
containment and both signed correction modes. An unsafe broadphase rejection
mutant is killed.

The floor reconstructed four-root exercise reduces total instrumented function
entries across setup, roots, proposals and validation, including the added
broadphase, from2255146 to1741415. These are nested function entries, not unique
physical probes or a timing/GPU claim. A trial
asserting total entries must decrease for every ramp pose failed: ramp poses
near broad floor geometry reject fewer groups and the added broadphase entries
can exceed saved narrowphase entries. That failed trial is retained. The
behavior and narrowphase-reduction assertions remain separate and explicit.

With reconstructed registered support and retained actual perched state, the
ramp pose profiles preserve exact results while reducing support-sweep entries:

| Retained actual pose | Unpruned | Broadphase |
| --- | ---: | ---: |
| second-approach | 534450 | 29861 |
| second-settle | 727923 | 191165 |
| second-sustained | 730926 | 193527 |

These totals include setup, root solves, proposals and independent validation;
they still do not recreate persistent full-route subdivision history.

## Actual route status

The first instrumentation attempt served untransformed module imports and
failed the unchanged90000ms readiness timeout. It is retained as `floor-final`;
its owned browser closed gracefully. The corrected transport instruments the
locally Vite-transformed source and streams counters during evaluation.
`floor-counted` uses an earlier conservative rejection before the final shared
signed-response refinement. Its seven original1600x900 captures have complete
padded covers and zero exact intersections in the independent frozen audit.
This is partial evidence, not full floor or outside proof.
Its full verifier fails the source-provenance gate because final collision
source differs from that earlier captured source; the gate was not relaxed.

`actual-final-profile-window.json` additionally retains final-source actual
second-settle counters within two minutes of entering that phase. The window
contains5157537 successful original narrowphase/response shadow comparisons
from actual persistent route history. It records207 root invocations,
832 posed-cover invocations (including rollback) and3 independent sweep
validation invocations cumulatively at that snapshot. It is not whole-route
baseline parity or a budget-closure claim.

Final-source `floor-shared-final` also hits the original180000ms second-settle
evaluation timeout. Its original full verifier fails on absent final
observations, not a passing partial route. All seven retained original poses
have79088 triangles, complete padded covers and zero exact intersections in
the independent frozen audit. Its owned browser closed gracefully.

The serial final-source **uninstrumented** floor rerun also hits the unchanged
second-settle evaluation timeout after seven original captures. Its original
full verifier fails on missing observations. Its frozen79088-triangle audit
passes every retained pose with zero exact intersections and complete padded
covers. Its owned browser closed gracefully. **FLOOR remains unresolved.**
The improvement is safe query rejection, not a demonstrated route-budget fix.

Serial final-source **ramp-final** completes the unchanged original12 checks:
12/12 PASS, eleven original1600x900 captures, graceful owned-browser closure.
It finishes after the18-minute new-test cutoff, so its separate full verifier
and independent frozen audit were **not started**. Do not promote that omission
to independent full proof. The original game's own12 checks, including second
settle and outside-no-contact, all pass.

The original final ramp outside image was inspected: the diving actor is
visibly separated from the brown fixture at upper right; both pale membranes
and the long back/tail are visible over water. This is not CG acceptance.

Only the proven listener CHILD58244 (parent58242), whose cwd is this assigned
worktree and whose socket is127.0.0.1:5336, received SIGTERM. A subsequent
listener query returned no listener (exit1). Ownership proof is retained as
`listener-ownership.txt`; closure is recorded in `listener-closure.json`.
All started background jobs have ended. No new tests started after18 minutes.

The actual second-approach original was inspected: the brown finite fixture
occludes the lower body and paws; head, back and tail remain visible. That
image cannot establish the paw band or aesthetic acceptance.

Current exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL;
no new fold result is claimed. Original strictoutside7max1, membrane and
dense244 occlusion negatives remain OPEN. No CG self-award, GPU or FPS claim.
Assets, primary/annotated1.0, art, camera, controls and reserved5175/5178 remain
untouched. Collector-owned outputs and wrapper-owned exit.json are untouched.

```sh
node tools/sweepbroadphase66-regression.mjs /absolute/fixture /absolute/output.json
ORIGIN=http://127.0.0.1:5336 COLLISION_COUNTS=/absolute/counts.jsonl COLLISION_SHADOW=1 node tools/slopecontact52-game.mjs /absolute/floor translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/floor
node tools/headcover61-audit.mjs /absolute/floor
# Run ramp serially, omitting floor-edge only.
```

Opt-in tool instrumentation additionally compares original narrowphase and
signed-response answers in the first observed root-index interval of
second-approach and second-settle, including proposal/rollback calls before
that index advances. It keeps persistent route subdivision history and throws
on any disagreement. This interval is not whole-route baseline parity.

Existing complete-cover, exact head-cover, signed-response, finite-exit,
root-slide, memo-lifetime negative, pose-transaction, controller-contact,
support-sequence and collision-index checks pass. Production build passes with
the existing large-chunk warning. Initial complete/head-cover invocations used
missing/null clip fixtures and failed before behavior execution; reruns use the
retained complete `contactsafe62/floor-signed` clip and pass.
