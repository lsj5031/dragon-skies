# Earliest finite-cover obstruction, original floor remains OPEN

Verified trusted cwd `/Users/liu/Code/wingsoffire-cg-departurecover58-20261101`,
branch `cg/departurecover58-20261101`, and start
`e5b774f058ee3efbabfc628c5badb12a29449549` before edits.
No Git remote exists or was used. No delegation, messaging, publication,
installation, configuration change, scheduler, spending or native GUI.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/departurecover58`.
Collector-owned result.md/progress.jsonl/exit and wrapper exit.json untouched.
Session initialization was 09:19:48Z; premise saved 09:21:06Z and first
complete causal artifact 09:22:20Z, within eight minutes.

## Premise removed before response edits

Read departureintent57 and parent-20261101-2208/fresh-seam-recovered.
Both fail **11/12, solely outside**, with all eleven PNG hashes equal.
Controller intent alone cannot repair a finite-cover obstruction.
Four owners constrain motion: controller intent, root sweep, animated-cover
acceptance and exact support feedback. Geometric clearance does not belong
to the controller. No controller, support, art, main, camera or asset edits.

## Exact earliest counterexample

The first clipped move is **first-departure**, t=5.116666666666711,
before held W, not the later outside phase.

* Accepted history root:
  `[-650.0450765808077,121.25430001318765,500.6231701463356]`.
* Proposed displacement:
  `[0.0000003443898322,0.000604001014068,0.108056932780357]`.
* Resolved displacement:
  `[0.0000003443898322,0.000604001014068,0.003003526983548]`.
* Of **26,510** complete accepted covers, exactly one blocks the original
  direct proposal: index2626, mesh **jaw**, source index range[5376,6048),
  actor triangles1792–2015 (224 complete triangles).
* Cover center:
  `[-649.8010560026532,122.39790388211493,503.0696846260321]`;
  unchanged radius **0.9463208185017075m**, no support exemption.
* Actual blocking ramp triangle:
  `[-656,122.19999694824219,504]`,
  `[-644,119.80000305175781,512]`,
  `[-644,122.19999694824219,504]`.
* Original direct cover fraction **0.0361050911533783**.
  Independent Three.Triangle closest-point/bisection gives
  **0.03611456570734306**. The difference is the original stop tolerance.
  With the unchanged 1mm skin, start gap is +0.003812110965m and
  proposed endpoint gap is **−0.101439304710m**.

The analyzer verifies every source-patch vertex is contained in that sphere.
It independently checks **all79,088 actor triangles**, not only this patch:
the exact frozen accepted mesh's linear root sweep has zero intersections
against all four actual finite fixture triangles (316,352 pairs).
The proposed swept actor Z maximum is503.3651879693805, below the ramp's
finite start Z504. The sphere overhang, not a rendered jaw triangle, reaches
that lip first.

Every **467,689 original-world triangle** is screened against the conservative
swept actor bounds. None overlaps those bounds. No world source is removed.
The independent SAT oracle has explicit floor/wall/ceiling, finite-miss,
parallel, endpoint, coplanar and interior-crossing tests. Actual complete-mesh
negatives detect548 lowered-floor,1893 finite-wall and294 finite-ceiling
actor/solid triangle intersections. These counts are pairs, not areas.

`final-floor/first-clip.json` preserves complete positions, indices, matrices,
root, source-cover identity, actual blocker and alternative sweeps.
`causal.json` includes independent results, negatives and source/input hashes.

## Feasible-path contract, no unsafe response change

There is a physical-mesh false positive relative to the conservative sphere,
but a **real obstruction under the unchanged padded-cover contract**.
Physical nonintersection does not certify original padding or nonlinear
animated-pose clearance. No sphere radius, skin, cover, pose check or gate
is reduced or bypassed to turn that result into runtime permission.

At this exact root, the original commanded ascent-only displacement
`[0,0.000604001014068,0]` passes every existing cover sweep.
The same-length backward-horizontal diagnostic also passes; it is evidence,
not permission to reverse the user's route. Thus the actor is not trapped,
and controller intent is not the sole owner of the failure.

Any runtime correction must retain the requested vertical displacement and
travel bound, and pass direct complete-cover and exact support checks,
including walls, ceilings and rollback. Do not add lift, reverse input,
alter route timing, or accept the full forward move from this frozen-mesh
certificate alone. A tighter geometric representation would additionally
need an equivalent-padding, complete animated-sweep safety proof.
**No collision-response correction is retained in this bounded result.**

## Implemented diagnostic and verification tooling

`inspectRootSweep()` replays the existing root sweep observationally,
reporting cover mesh/range, center/radius and the actual limiting triangle.
Ordinary calls do not allocate hit traces. Accepted covers retain their
source identity for diagnosis; radii and solver decisions are unchanged.
New tests check repeated inspection, unowned history, root immutability and
identical collision response with/without inspection.

The existing game harness changes only its explicit assigned-port guard to
**5318** and adds observations. Start, natural route, trusted W, turn>.01,
5s load gate,0–30mm paw band and zero-outside gate remain unchanged.

`final-floor`: **game FAIL11/12; independent verifier FAIL solely outside**.
All eleven original1600x900 PNGs are byte-equal to departureintent57 and the
parent2208 fresh floor. Complete geometry/matrices, trusted state, source
snapshots and provenance remain. The actual lowered-actor negative minimum
is−0.484999986857m. The final independent finite footprint remains nonzero.
No floor acceptance.

`final-ramp`: **game PASS12/12; independent verifier PASS**, eleven original
1600x900 PNGs and lowered-actor negative retained. This does not replace
the floor failure.

Actually inspected the original floor first-departure, second stance and
outside images, plus ramp outside. Floor still visibly overlaps the orange
fixture in projection; ramp is over water. No hiding or visual acceptance.

## Checks and reproduction

New departurecover58 regression passes. All thirteen existing focused tools
pass: departureintent57, lipmotion56, seamdeparture55, seamrepair54,
posetransaction41, supportsequence53, contact-controller, collision-index,
body-envelope, terrain-envelope, contactadvance42, boundsrepair51,
slopecontact52. These retain default parity, minimal ascent, ceiling,
rollback and support negatives. Existing default Dragon differential checks
match12 steps against their authorized historical local bases.
Build passes with the existing large-chunk warning; whitespace checks pass.
Ancillary historical failures documented by lipmotion56 were not rerun or
relabeled. No sustained-performance or global CCD proof.

```sh
cd /Users/liu/Code/wingsoffire-cg-departurecover58-20261101
node tools/departurecover58-regression.mjs
./node_modules/.bin/vite --host 127.0.0.1 --port 5318 --strictPort
# Separately, using a fresh absolute output directory:
ORIGIN=http://127.0.0.1:5318 node tools/slopecontact52-game.mjs /absolute/out translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/out  # expected FAIL: outside
node tools/departurecover58-analyze.mjs /absolute/out
# Omit only floor-edge for the separate original ramp route.
```

Ports5175/5178, primary/annotated1.0, existing assets and user work preserved.
Only owned listener child71629 (parent71627), proven cwd and port5318, was
stopped. Port5318 closure is verified; listener-shutdown.json and
listener-closure.json preserve the proof.
Exact12-phase fold0/0 is not rerun or conflated with historical392/373
expectedFAIL. Original strictoutside7max1/membrane/dense244 negatives remain
OPEN. Headless SwiftShader only; no CG, GPU, FPS or release award.
Parent remains sole integrator/publisher.
