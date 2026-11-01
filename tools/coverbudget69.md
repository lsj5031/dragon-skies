# Cover budget69

Trusted local base `d881697da94300af64b7cb6d03ea8b8b173dfdd7`,
branch `cg/coverbudget69-20261102`. Cwd, branch and SHA were verified
before edits. No remote exists or was used. Assigned listener5342 only.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/coverbudget69`.

## Owners and initial measurement

Full retained work includes:

- `protectObject` mesh-local permanent `refitPatch`/`tightContactTriangle`
  ancestry and complete world-cover publication, including ancestor lookup
  for accepted predecessors;
- proposed endpoint hierarchy construction and bottom-up bound refit;
- terrain depth/sweeps, signed support owners, relevant nearest/containment
  and finite contact response, complete final sweep rejection;
- `projectPosedBody` accepted-root sweeps and signed response, including
  restored-pose retreat during rollback;
- `beginPose` snapshots, rejected proposal restore and recursive
  `protectObject` on the accepted presentation;
- accepted predecessor publication, full accepted cover/evidence copies
  and a separate accepted-root hierarchy;
- independent `inspectRootSweep`, frozen triangle and complete-cover checks.

Coarse actual wall-time boundaries were measured before implementation.
The first64 descent protects take2477.2ms inclusive protection:
967.8ms hierarchy construction,442.5ms mesh refit/world publication
(including282.7ms patch refit),808.6ms accepted publication including
accepted hierarchy, and97.0ms accepted-root projection outside protection.
Timers overlap and must not be summed. No per-leaf timing, coverage counters
or shadow oracle was enabled. This is not timing-neutral instrumentation.
The bounded75000ms diagnostic reaches first-settle, then intentionally closes
its owned browser and reports FAIL. It is not original route evidence.
Two initial profiling harness errors (missing browser return, then a timer
inserted into the wrong branch) were corrected before those measurements.

## Bounded implementation

The two existing hierarchy owners now retain their source/accepted-owner
identity maps and node/vector allocations. A fresh epoch resets **every**
active node's bounds, children, leaf index, range and support owner.
Both current and accepted predecessor spheres contribute their original
maximum radius and unchanged2mm skin. Bottom-up min/max refit remains exact.
Scalar endpoint accumulation removes transient per-endpoint vectors.
Permanent splits clear the former parent's leaf index and rebuild its active
children in the original order.

No geometric, transform, support or rollback decision is cached. Every such
dependency is read again on every refit. Replaced geometry/source identity
gets distinct nodes; changed transforms/radii/endpoints recompute all bounds;
support release invalidates the accepted tree as before. Rejected proposed
bounds cannot mutate the accepted hierarchy. Restored rollback refits its own
proposal tree before accepted publication. Default-OFF constructs no tree.
No leaf, triangle, sample, iteration, history, padding, timeout or route is
removed or reduced. This reduces allocation/reconstruction, not the number
of relevant leaf solves or a proven total traversal budget.

Implementation and first differential results were available under6min.
`implementation-artifact.md` retains the first bounded evidence summary.

## Focused validation

New `coverbudget69-regression.mjs` compares against the exact trusted base:
96768 comparisons, zero disagreements,34320 identical discharged leaves.
The unsafe always-disjoint mutant is killed by20558 disagreements.
The64-step persistent actor differential compares roots, responses, complete
covers, sweeps and non-timing envelopes, with actual rejected animation
rollback, support release/rebinding and default-OFF.

New `coverbudget69-refit.mjs` checks80 sequential refits with79 allocation
reuses against fresh base trees: complete exact bounds, original candidate
order, permanent parent-to-child splits, changed source/owner identity,
reordered leaves, moving/radius-changing pose endpoints, mixed support
and accepted/proposal isolation. An unsafe stale leaf-index mutant is killed.

New `coverbudget69-poses.mjs` reuses the original actual79088-triangle pose
differential against the exact trusted base, adding complete cover hashes and
non-timing proposal envelopes. Floor and ramp retained poses, registered
support reconstruction, perched states, default-OFF and the original unsafe
broadphase mutant pass. These are reconstructed subdivision histories, not
full real-route retained history or a route timing claim.

Existing complete-cover, head-cover, signed-response, finite-exit,
memo-lifetime negative, pose-transaction, collision-index and support-sequence
regressions pass. Build passes with its existing large-chunk warning.

## Original behavior and limits

Original uninstrumented floor then ramp are run with the unchanged route
tool through a wrapper that adds only assigned5342 to its port allowlist.
Original strict verification and frozen79088-triangle audits are separate.
Uninstrumented floor still fails at the unchanged180000ms second-settle
timeout. Its owned browser closes gracefully. Seven original1600x900 images
and full pose/provenance records remain. The frozen audit finds79088 triangles,
zero exact intersections and complete padded covers in every retained pose.
The original strict verifier passes image/pose and624 source-integrity checks,
then fails on the missing final observations. It is not a passing verifier.
The original5000ms boulder timeout/fallback also remains recorded, not waived.

Serial uninstrumented ramp passes all12 original checks with the original
coast asset loaded. The original strict verifier passes11 images/poses and
624 source-integrity checks. The frozen audit finds79088 triangles, zero exact
intersections and complete padded covers in all11 retained captures. Its
owned browser closes gracefully.

New `coverbudget69-retained.mjs` compares the **entire** original retained pose
JSON against trusted-base floor/ramp evidence, excluding only timing fields.
All7 floor and11 ramp presentations match, including every mesh coordinate,
index/world matrix, roots/orientations, controls, physical witnesses, paws,
complete cover proofs and non-timing envelopes. This does not manufacture
the floor's missing observations or establish full route completion.

The retained floor second-approach1600x900 image was actually inspected.
The brown fixture occludes lower torso/paws. The head, upper torso/back and
tail are visible; this does not establish paw-band visibility or aesthetic
acceptance.

The original ramp outside1600x900 image was actually inspected. The diving
actor is separated from the fixture at upper right; both pale membranes,
head and tail are visible over water. This is not aesthetic/CG acceptance
or closure of the historical strictoutside occlusion negative.

## Exact residual budget

After both original serial routes, a separate bounded190000ms floor
diagnostic uses boundary timers, not per-leaf counters or shadow oracle work.
It is explicitly incomplete/FAIL, never a shorter passing route.
At browser175011.4ms, its second-settle sample records175 proposed actors,
145 explicit recursive rollback solves and145 accepted-root retreat solves:

| Owner | Calls | Wall time (ms) |
| --- | ---: | ---: |
| Mesh refit + world-cover publication | 320 | 19098.5 |
| Patch refit, nested in preceding row | 18560 | 14024.4 |
| Proposed hierarchy construction/refit | 320 | 13446.6 |
| Posed solving, including terrain and final sweeps | 320 | 50660.7 |
| Accepted publication, including accepted hierarchy | 175 | 10387.0 |
| Accepted hierarchy, nested in preceding row | 175 | 6336.0 |
| Accepted-root projection/retreat | 145 | 24916.0 |
| Rollback presentation restore | 145 | 47.9 |
| Recursive restored-pose protection, inclusive | 145 | 29173.1 |
| Proposed protection, including recursive child/retreat | 175 | 118568.1 |

Rows overlap. In particular, do not add inclusive recursive protection to its
parent, or patch/hierarchy subrows to their publication owner. Relevant posed
solving and accepted-root retreat alone remain substantial; persistent full
refit/publication/bounds also remain substantial. This does not resolve
individual nearest versus signed-correction versus terrain wall shares.
The repeated rejected proposal/retreat/restored-pose ownership is an exact
observed residual, not evidence that discovery savings close the total budget.

For the complete first-contact-descent interval, the baseline481 protects
record9439.7ms combined hierarchies and23919.7ms inclusive protection;
the candidate481 protect sample records4397.9ms combined hierarchies and
11512.8ms inclusive protection. These are separate, unpaired instrumented
observations under shared machine load, not a controlled speedup estimate,
an uninstrumented route timing, GPU/FPS or floor completion claim.

The diagnostic terminates with the expected TargetCloseError/FAIL, seven
retained captures and a gracefully closed owned browser. Its final raw
sample at187820.8ms is inside recursive rollback (192 begun versus191 completed
proposals), so the internally consistent earlier175011.4ms snapshot above is
used for the owner table rather than summing partially completed final owners.

Only actual listener CHILD9197 (parent9181) received SIGTERM, after socket,
command/parent and assigned-worktree cwd proof was checked again immediately
before the signal. Port5342 then has no listener (lsof exit1). Proof is retained
in listener-socket.txt, listener-child.txt, listener-cwd.txt and
listener-closure.txt. All owned launched jobs have ended. The floor budget
remains OPEN; no gate has been weakened or waived.

Current exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL.
Original strictoutside7max1, membrane and dense244 occlusion negatives remain
OPEN. No CG award, headless GPU/FPS claim or outsidePASS without original12/12.
Primary/annotated1.0, original assets/art/camera/controls and ports5175/5178
remain untouched. Parent is sole integrator/publisher. Collector-owned
result.md/progress.jsonl/exit and wrapper-owned exit.json are not written here.
