# Bounded finite-lip fix, original floor route still OPEN

Trusted local continuation: `cg/lipmotion56-20261101`, start
`03421648e7150762d4176917ae4ecfe0f46ab631`. Cwd, branch and SHA were
verified before edits. No remote Git operation.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/lipmotion56`.
Collector-owned result/progress/exit files were not written by this worker.

## Ownership and geometric cause

Shared premise rejected before source edits: local tangent translation alone
can repair departure while the other actors retain their assignments.
Four actors hold constraints: intent/pitch, root CCD, animated-cover validation,
and support feedback. The duplicated assignment is a root CCD hit fraction
scaling every motion channel, including the separately commanded ascent.

The earliest minimal sweep sees the raised lip at approximately
Y22.200000763, Z4 above and ahead of the body cover. Upward intent is initially
**closing**, not separating, against that point. Simply preserving vertical
motion without horizontal clearance cannot solve this geometry.

The opt-in root resolver now solves horizontal supporting-plane feasibility
at the requested height using the existing nearest-point queries and iteration
budget. It never adds vertical intent. A candidate cannot exceed the requested
displacement length and must pass the original **direct complete-cover sweep**
and exact support constraint. Otherwise the original fractional resolution
remains authoritative. This is not a second bent slide path after the hit.
Radii, padding, skin, source triangles, pose transaction, support exemption,
ceiling checks and overlap recovery are unchanged. Flight and support source
are unchanged. Production defaults remain off.

The initial direct-ascent and cover-refinement explorations were removed.
Their failing logs remain, as do all prior seamdeparture55 trials. No cover
refinement or skin relaxation is retained.

## Minimal behavior and safety checks

The original `seamdeparture55-regression.mjs` now passes unchanged ascent,
forward-clearance, ceiling and default-off assertions. Added assertions bound
extra lift and fixture step travel; optional `LIPMOTION_TRACE=1` saves each
accepted step. After the original 30 steps:

* candidate: Y22.800000000000033, Z5.129831805526892;
* default-off: Y21.90842322820522, Z3.7371840142511137;
* ceiling: Y21.890922797643885, still blocked.

Every step checks actual finite triangle/box nonintersection and complete
accepted-cover sweep history. These bounded fixtures are not a universal
recovery-distance or nonlinear animated-mesh proof.

Twelve focused tools pass:
seamdeparture55, seamrepair54, supportsequence53, contact-controller,
collision-index, body-envelope, terrain-envelope, posetransaction41,
contactadvance42, boundsrepair51, slopecontact52 and the new lipmotion56
regression. Existing seam retreat/rollback/default-off checks remain.
The new tool matches 12 actual Dragon default perch/takeoff steps against the
authorized local base, including controls, envelopes and mesh hashes. Its
in-memory removal mutant restores the minimal ascent failure and is killed.

`npm run build` passes, with the existing large-chunk warning.

Ancillary historical checks remain red on both this source and the unchanged
trusted-base source: contact9-bounds (async comparison line63), trunk-collision
(async comparison line86), and compoundcontact47's historical-source exact
diagnostic differential (the pre-existing `blockedCover` field).
Their gates were not edited. Initial compound/cluster invocations without
required arguments failed before testing; corrected compound evidence is
retained. The old cluster browser tools were not rerun because they hard-code
another port. They are not reported as passes.

## Original real routes and independent geometry

Only the explicit assigned-port guard/provenance changes from5310 to5312.
Original start, natural landing, timings, trusted W, turn threshold .01,
0–30mm paw band and zero-outside gate are unchanged.

`final-floor`: game **FAIL, 11/12**. Original world loads within the original
5s gate; both stances retain four approximately15mm minima. Second sustained
presentation has120 distinct wing signatures and zero rejected proposals.
Final outside has180 distinct signatures, zero rejected proposals, but83
clipped root moves. Final root:
`[-648.6935610882258,125.7865702851025,509.3325896312311]`.
Actual saved complete mesh bounds:
`[-651.1811261709544,122.85969932925904,505.3610573933355]` to
`[-647.7550601457953,126.91087587011637,512.2615412351767]`.
It still overlaps the finite footprint. The complete79,088-triangle verifier
is **FAIL solely for outside**; its actual lowered-actor negative remains red
(minimum approximately−0.485m). No route acceptance.

`final-ramp`: game **PASS, 12/12**, original world loaded. Independent
79,088-triangle verifier **PASS**, all11 original1600x900 PNGs and the
lowered-actor negative checked. It does not replace the floor-edge failure.

Both final sequences have full saved geometry/matrices/state, trusted input,
motion/animation observations, source hashes and capture hashes. Earlier
`floor`/`ramp` trials are retained. Final bounded-source captures are11/11
byte-equal to their earlier counterparts for each route.

Original final-floor second stance and departure images, plus final-ramp
departure, were actually opened and inspected. Floor departure visibly remains
over the orange fixture; ramp departure is over water. No actor hiding or
visual acceptance award.

Remaining ownership evidence: final floor input is pitch−1, while unchanged
near-floor safety retains actual pitch+0.404711403; speed reaches8.5m/s.
The accepted root sweep no longer freezes ascent, but early finite-cover
forward clipping plus unchanged intent/pitch/speed dynamics do not clear the
whole actor within the original timing. No new pitch, thrust, speed, lift,
camera or route policy was added just to manufacture zero footprint.

## Reproduce

```sh
cd /Users/liu/Code/wingsoffire-cg-lipmotion56-20261101
node tools/seamdeparture55-regression.mjs
node tools/lipmotion56-regression.mjs
./node_modules/.bin/vite --host 127.0.0.1 --port 5312 --strictPort
# In a separate terminal, use a fresh absolute output path:
ORIGIN=http://127.0.0.1:5312 node tools/slopecontact52-game.mjs /absolute/out translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/out
# Omit only floor-edge for the separate ramp route.
```

Only proven listener child PID51035, parent51033, cwd this worktree, on5312
was stopped. Listener query then confirms5312 closed. Ports5175/5178,
primary/annotated1.0, assets and user work were untouched.

Exact12-phase fold0/0 was not rerun or conflated with historical392/373
expectedFAIL. Original strictoutside7max1/membrane/dense244 negatives remain
OPEN. No global collision, CG, release, GPU or FPS award. Parent alone
integrates/publishes.
