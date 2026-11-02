# Fresh terrain bounds inside proposal response

Production change: `src/world/collision.js`.

## Premise and invariant

A rejected proposal is not the next frame's proposal. `beginPose` snapshots
presentation but deliberately not intent/time (collision source comment257);
Dragon `_applyPose` calls `rig.pose(current controls, flight.t)` (dragon1815).
Rollback restores accepted geometry while time and intent advance. Reusing the
last frame's failed response, or skipping restored refits, is not justified.
The previous full-refit/cache attempts already supplied counterexamples.

Concrete new counterexample from the corrected uninterrupted route:
second-settle steps33 and34 retain exactly root
`[-649.9362811999076,121.49465613697342,502.35110583233455]`.
The accepted jaw cover also stays at
`[-649.7534613271839,122.26512570664279,504.0654926892472]`.
But the proposed jaw endpoint changes from
`[-649.7529904201366,122.25299509408742,501.0662073004019]` to
`[-649.7527541698486,122.25156427100434,501.0665371146325]`.
Its signed-support sweep fraction changes `.03205279305074686`→
`.032006047063731176`. Both proposals exhaust the twelve .25 response pushes
at offset `[0,0,-3]`, retain residual .25 and fail the complete sweep against
the actual slope triangle with roof normal
`[0,-.9578264863485174,-.2873472151409395]`. Their support-limited accepted-pose
retreat does not move that root. Current neck/wing/head intent still changes.
These are different failed swept paths, not an immutable rejected answer.

Source path (line references in b868477): signed tangent response760–800,
iterative response1398–1422, full rejection sweep1437–1446,
presentation rollback1456, accepted-cover-clipped retreat1462–1467,
fresh restored protection1478. The terrain bounds correction does not authorize
these blocked jaw paths. A different response/path policy would change the
accepted trajectory and requires a separate full-geometry continuity proof.

Preserve accepted transforms, exact contact response/order, clearance,
complete covers/sweeps, recovery and rollback classification. No changed
response is introduced here.

The bounded safe correction removes repeated **disjoint terrain work inside**
the response/restoration path. `terrainDepth` used to visit every cover after
every solid push, even when all terrain in the covers' XZ buckets was far below
the entire padded actor. This is not permission to accept the blocked pose.

## Proof

The existing `floor` query starts at negative infinity and skips a triangle when
`triangleMaxY + sphereRadius < sphereCenterY` and its current top is below that
center. Build a new AABB containing **every current world-cover sphere**, during
the existing full cover construction.

For each exact proposed offset, query the terrain buckets covering the translated
AABB, expanded outward for roundoff. If every triangle maximum is below the
box minimum Y minus the unchanged .015 terrain skin, all of the original
per-sphere queries would skip every triangle. Their aggregate positive depth is
exactly zero. Otherwise execute the original full per-cover calculation.

The proof is independent of terrain slope and of floor's oriented-edge tolerance:
the original height precheck runs before either. A tiny steep-triangle test pins
both its relaxed-edge result and that precheck.

Bounds are rebuilt for each proposal **and each restored presentation**. Each
changed offset gets a new bucket-height proof. No pose/animation/support answer
is cached. Terrain sweeps, solid response/candidate order, residuals, rollback,
restored refits and accepted history publication are unchanged.

## Focused checks

```
node tools/terrainresponse75-regression.mjs /absolute/focused.json
node tools/terrainresponse75-regression.mjs /absolute/full.json /absolute/corrected-route /absolute/prior1138/route
node tools/terrain-envelope-regression.mjs
node tools/posetransaction41-regression.mjs
npm run build
```

The new focused regression differentially runs current/b868477 production
collision on repeated rejected proposals and default-OFF/embedded cases:
- Eight exact restored poses, envelopes, roots and covers.
- Floor calls386→0, all704 terrain sweeps retained. Baseline is red on this
  disjoint-work condition; corrected is green.
- 2319 positive-depth cases cannot be falsely discharged.
- Unsafe always-false `mayReach` source mutation changes embedded recovery and
  is killed. Mutator was previously unavailable; this is an explicit mutant.
- Optional real-route check compares every stored vertex/index/matrix and
  transform, complete cover proof, envelope, support and safety observations
  at all seven prior CPU checkpoints, without reconstructing their history.

Actual route command:

```
node tools/fromstart73.mjs /absolute/corrected-route --route
```

The original480-step second-settle bound remains180000ms. The runner now retains
counts and four concrete rejection examples per phase, including exact candidate
contact and current controls, to distinguish changed proposals from a reusable
answer. No browser/GPU equivalence or gate closure follows from CPU parity.
Strictoutside7max1, membrane and dense244 remain open unless actually exercised.

## Actual bounded outcome

The corrected original route still **FAILS**: second settle258/480 steps,
180281.763ms at the unchanged180000ms bound. It records225 rejected sweeps,
224 with nonzero residual. Earlier failure was234/480 at180706.226ms; this is
an observed prefix increase, not a controlled speedup or acceptance pass.
Second-settle259–480, second-sustained120, edge-departure24 and outside180 were
not executed. Totals:979 main steps,3920 flight/rig updates,3116 collision
resolves,980 begin-step calls,1226 protection calls.

All seven completed CPU checkpoints compare exactly with the prior actual
uninstrumented CPU route, including every stored actor vertex/index/matrix,
transform, envelope, cover proof, support and independent physical/other-world
observations. Each checks79088 triangles/70 meshes with zero finite crossings.
No final second-settle/outside physical witness exists after the timeout.
The runner's recorded collision SHA256 exactly matches the committed production
patch: `a0f5f6d9b7409e2e2816ae2592cee499955efd7c1713014978fe1daedf057928`.

This is a bounded production correction, **not** a claim to have solved the
response-policy/contact trap. Changing that trajectory without an independent
complete continuity proof would violate the stated preservation invariant.
