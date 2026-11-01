# Finite exit64, bounded collision continuation

Verified trusted worktree:
`/Users/liu/Code/wingsoffire-cg-finiteexit64-20261102`.
Branch `cg/finiteexit64-20261102`, start
`4246ac43862a82d0908da6fd5722e505089589a0`.
No remote exists or was used. Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/finiteexit64`.
Only assigned port5332 is used. Reserved5175/5178 are untouched.

## Actual blocker and minimal fix

Parent0108's fresh floor independently passes both settles and complete finite
safety, but fails outsideNoContact. The actual outside root loses
7.200616924857968m of requested forward translation. The retained endpoint
has20439 complete rendered triangle/footprint overlaps, not zero.
`original-outside-blocker.json` reconstructs all70 meshes/79088 triangles,
matches that exact overlap count, and retains the actual signed-plane
pose-rejection witnesses. A frozen translation along the endpoint heading
needs3.6630859375m more to leave the footprint. This diagnostic translation is
never applied to gameplay and is not a feasible-trajectory claim.

The root's existing ascent fallback drops an entire horizontal axis after a
nearest-point projection fails. A nearer floor can mask a wall/lip even when a
partial forward move is feasible. Geometric mode now refines the already-clear
fallback toward the original request within the unchanged iteration budget.
Every probe and the final result must pass the original direct complete-cover
sweep and limb plane. Existing feasible ascent and tangents remain fixed.
No added lift, reverse travel, speed, input, clock, route, padding, geometry,
subdivision, support owner or acceptance-gate change. Default-OFF is unchanged.

New `finiteexit64-regression.mjs` proves the masking defect against the exact
trusted base: a150mm forward request previously retained0mm, now61.5234375mm,
against an independently searched61.5463257mm clear bound. It preserves the
10mm ascent and2mm wall tangent, rejects the ceiling, retains the original
travel bound and exact default-OFF parity, and kills the base-removal negative.
The complete original floor/ramp route gates remain independent of this test.

## Evidence distinctions

- `floor-final` is the initial, **pre-fix** source capture despite its directory
  name. It was launched before the collision edit. Its executed source snapshot
  is retained. Its full verifier fails against subsequently changed source.
  It must not be called final-source validation.
- `outside-baseline.json` is an abandoned fresh-cover reconstruction diagnostic.
  Its10 initial signed blockers show that fresh adaptive covers do not reproduce
  the route's persistent subdivision history. Its attempted ascent assertion
  failed. It is not an actual-route clearance result.
- The first invocation of `signedresponse63-actual.mjs` used Parent0108's newer
  second-approach pose, which has no initial signed blocker. Its fixture-specific
  blocker assertion failed. Re-running with its documented original
  `A/contactsafe62/floor-signed` fixture passes all70 meshes and79088 triangles.
  Both logs remain; no assertion was weakened.
- `floor-source-final` and `ramp-source-final` are serial final-source route
  runs, each followed by the unchanged full independent verifier and the
  complete frozen finite-geometry audit.

## Final route results: outside closure remains OPEN

**Do not integrate this as original-floor outside-route closure.**

- Final floor: **FAIL/incomplete**. The unchanged180s browser evaluation
  timeout expires in the480-step second-settle evaluation. Seven original
  1600x900 captures, posed geometry and executed source snapshots survive.
  The full verifier fails because the incomplete run has no observations/
  segments trace. Its source assertions had passed before that failure;
  `final-source-audit.json` separately confirms all624 source/asset hashes.
  The frozen complete-geometry audit finds zero intersections in all seven
  retained79088-triangle poses, with complete covers and full padding.
  This does not prove final second-settle or outside acceptance.
- Final ramp: **12/12 PASS**. Full independent verifier **PASS**,11 original
  1600x900 images,11 complete79088-triangle poses and624 source/asset checks.
  All11 frozen complete-geometry intersection audits report zero hits.
  Both naturally settled paw bands, original turning and outsideNoContact pass.
- The prior-source original floor still has11/12, outsideNoContact alone red.
  Do not transfer that settle result to this final source. No timeout, route,
  input, simulation timing, speed or acceptance threshold was relaxed.

Actual images inspected: Parent0108's original outside; final floor's second
approach; final ramp's second approach, second settle and outside. The brown
fixture obscures lower-body/paw detail in floor views. Ramp outside shows the
whole diving actor separated from the fixture. Geometry assertions, not these
images, establish paw clearance; neither establishes CG acceptance.

The focused feasible-motion artifact was created267.1s after wrapper start.
The actual complete outside blocker artifact was created397.8s after start,
both inside the8min first-artifact bound.

Owned listener child38169 (parent38167), exact worktree cwd and port5332 were
re-proven before sending SIGTERM only to that child. Port5332 closure verified.
Both owned route browsers closed gracefully. No peer listener was stopped.

## Focused validation

New partial-motion regression passes. Existing root-slide, signed response,
complete70-mesh descent, complete-cover/area/padding and physical negatives,
exact limb owner/default parity, contact-controller, slope, support-sequence
and pose-transaction regressions pass. Build passes with its existing
large-chunk warning. No dependency, asset, art, camera or flight source changed.

Current exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL;
this task changes no fold source and does not claim to rerun those checks.
Original strictoutside7max1, membrane and dense244 occlusion negatives remain
OPEN. No CG self-award or headless GPU/FPS claim.

Collector-owned result.md/progress.jsonl/exit and wrapper-owned exit.json are
untouched. Parent remains sole integrator/publisher.

## Reproduction

```sh
node tools/finiteexit64-regression.mjs /absolute/partial-motion.json
node tools/finiteexit64-outside.mjs /absolute/original-floor /absolute/outside.json
ORIGIN=http://127.0.0.1:5332 node tools/slopecontact52-game.mjs /absolute/floor translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/floor
node tools/headcover61-audit.mjs /absolute/floor
# Run the ramp only after the floor finishes; omit only floor-edge.
```
