# Continuous actual-input support sequence

This extends the existing slopecontact52 harness, not the game's art, camera,
main loop, flight, collision, stance, assets, padding or contact thresholds.
The retained world and acquired coast stay loaded. The visible 16×16 floor
and 12m-wide ramp retain their original dimensions and explicit translation
`[-650,100,500]`. This is **not** the buried original-coordinate fixture.

## Reproduce on the assigned port only

Using existing dependencies, from this worktree:

```
./node_modules/.bin/vite --host 127.0.0.1 --port 5306 --strictPort
ORIGIN=http://127.0.0.1:5306 node tools/slopecontact52-game.mjs /absolute/output translated candidate sequence
node tools/slopecontact52-verify.mjs /absolute/output
node tools/supportsequence53-regression.mjs
npm run build
```

The actual player starts at `[-650,128,503]`, with only setup initialization.
Trusted E input requests landing. The sequence samples approach, first settle,
trusted E departure, A turn, second E landing and sustained contact, then E
departure and W flight beyond the finite edge. No post-setup teleport, direct
perch call, pose injection or support-owner reset is used. The existing `.01`
radian turn test, 0–30mm paw band and all collision gates remain unchanged.
A failed behavioral report exits nonzero.

Every capture saves the original 1600×900 PNG, all 70 meshes/79,088 triangles,
object transforms, paw witnesses and retained-world local clearance witnesses.
The independent verifier clips every saved actor triangle against each actual
Float32 support triangle, including transition captures. It checks settled
paws, outside/no-contact, a lowered full-pose negative, image hashes and source/
asset/tool provenance. These are discrete captures, **not** continuous swept
mesh certification.

Per-step telemetry separates rejected proposals from accepted presentations
(a restored old pose can still be an accepted presentation). It includes
proposed/presented membrane fingerprints using every membrane coordinate,
distinct presentation counts, moving-step counts and root distance per phase.
Fingerprints are motion diagnostics, not a geometric clearance oracle.

## Preserved negative route

Append `floor-edge` to start at `[-650,128,495]` and turn for 72 steps rather
than 48. This deliberately retained route reproduced a second-settle failure
near the floor/raised-ramp seam. Collision rejection prevented penetration but
did not establish paw contact or departure beyond the edge. Do not treat the
normal ramp route as a fix or acceptance of this counterexample.

The regression tool runs the existing 20 slopecontact52 checks and 18 added
assertions for unowned/default-off/outside/nonpaw controls and bounded browser
teardown. Only browser-close lifecycle tests use fake child handles; gameplay
uses the actual retained world.

## Teardown and limits

`supportsequence53-close.mjs` races the owned Browser's close against five
seconds. Only that Browser's exact child handle may be terminated on a hang
or rejected close, followed by disconnect. It never searches for other browser
processes. Graceful completion and fallback are recorded separately.

The original-coordinate fixture remains OPEN beneath retained terrain.
Original strictoutside7max1/membrane/dense244 negatives remain OPEN. Current
exact 12-phase fold0/0 is distinct from historical392/373 expectedFAIL;
neither is rerun here. No CG self-award, arbitrary-slope safety, GPU or FPS
claim follows from these headless SwiftShader captures. Parent alone integrates
and publishes.
