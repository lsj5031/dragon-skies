# Slopeflow49: bounded natural sloped-gameplay evidence

Trusted local continuation: `cg/slopeflow49-20261101` at
`104724cbe07c2b2188f7dce4c9889abf4db2b14e`. Cwd, branch and SHA were verified
before edits. Only new, uncommitted developer evidence tools were added.
There is no production collision, controller, anatomy, material or asset edit.

## Fixture and exact preconditions

`slopeflow49-fixture.mjs` authors one finite **240m × 240m horizontal footprint**
at `[-650,100,500]`, rising along +Z at approximately 0.12m/m (6.84 degrees).
It uses two indexed triangles, not an infinite or flat substitute.
The independent contactaccept48 complete-triangle clipping oracle reads its
actual rendered Float32 corner plane. Registered heights at z=450/500/550 are
93.99999936421712 / 100 / 106.00000063578288m. The main game terrain, landmarks,
rocks, acquired assets and production collision algorithm remain intact.

The existing real-game combined exact-paw + compact-fold entry is used.
Recorded request interception adds the fixture mesh to the original landmark
source group **before** collision registration. This also preserves it when
the acquired courtyard creates its later collision registry. No replacement
collision implementation or caller-supplied support height is used.

After asset readiness, the existing tour is stopped and input resets to course
hold. Both trials begin default-off on the same actual player. There is one
explicit setup-only airborne `__teleport(-650,104,445,0)`, then exact support
and compact fold enable. Flight/input/controls/revision and camera state are
recorded. No `perch()`, `arrive()`, forced input object, forced landing target
or root teleport occurs during the measured route.

Actual trusted keyboard sequence:

1. W down, 60 fixed 120Hz steps, W up.
2. E requests natural landing. Observe in 240-step chunks, at most 20 seconds.
3. Once naturally perched, allow 480 further steps to settle.
4. E requests takeoff. Observe 24 steps.
5. A down, observe 120 steps, A up.
6. E requests a second natural landing, then the same bounded settle.

Simulation uses the existing real-game fixed-step facility. Rendering alone is
suppressed between original captures. This is not a live-input timing, GPU,
FPS, continuous sweep, arbitrary-slope or CG acceptance claim.

## Separate acceptance questions

- **Geometric safety:** complete indexed posed triangles, all 79,088 triangles
  across 70 meshes, no hidden actor mesh. Same contactaccept48 oracle, against
  the measured nonflat finite plane. Every 30 observed rows and each capture
  is checked. Sampling does not prove unobserved intermediate geometry safe.
- **Contact band:** each of four paws independently clips all actual toe/claw
  triangles. The band is 0–30mm signed normal clearance, not “perched=true.”
  Minimum per paw is not an assertion that every claw/sole vertex touches.
- **Progress:** record root, heading, landing targets, controls, rejected/
  recovering envelopes, presented wing coordinates and full presented-pose
  hashes. Control changes alone cannot certify presented animation.
- **Independent replay:** both settled complete posed buffers and hierarchy
  transforms reconstruct in Node. Oracle distances must match within 1e-10m.
  A 50mm lowered pose must fail geometry; a 1m raised pose remains
  geometrically safe but must fail the contact band.

## Preserved iteration history

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/slopeflow49`.

- `natural-01`: retained harness setup failure. The initial fixture was only
  included in the bootstrap registry, then lost in the courtyard's registry
  replacement. Exact support correctly refused registration. Not a natural
  landing failure.
- `natural-02`: first actual-game originals, trusted approach/landing/takeoff/
  turn/second landing. The nominal slope check failed by Float32 rounding.
  The second immediate perched sample still had approximately 1.47m paw gaps.
  Neither its process exit code zero nor `perched` is accepted as a green
  contact result. Original report remains FAIL.
- A new focused test exposed the analytical-vs-rendered corner discrepancy.
  The oracle now derives the actual rendered plane, without changing its
  penetration threshold. Registration-to-oracle agreement remains 1e-9m.
- `natural-03`: both naturally landed poses settle into the contact band.
  The immediate second perched sample still has approximately 1.53m gaps,
  so transient perch status remains distinct from settled contact.
- `natural-04`: adds original close views, exact posed-buffer snapshots and
  presented-geometry progress checks. Complete independent replay passes.
  Its provenance wording mistakenly attaches expectedFAIL to the current
  fold gate; correction: **current exact12 fold 0/0 is distinct from historical
  392/373 expectedFAIL**. The original evidence was not rewritten.
- `natural-05`: retained pre-browser harness snapshot path error. No gameplay
  result is claimed.
- `natural-06`: final source-pinned run. Raw harness, fixture, executed script,
  served main, source/asset hashes, original PNGs, full poses and state are
  preserved together. See its `flow.json`, `replay.json` and `integrity.json`
  for final measured results.

The replay tool initially rejected a wrong constructor seed (`dragon-1`
versus the actual `dragon-2.1`). It now reconstructs the saved player's exact
seed and still checks every hierarchy/mesh identity before loading buffers.

## Focused reproduction

Use only an owned local listener on **5298**, with PID/child/cwd proof before
stopping it. No 5175/5178 listener is used or stopped.

```sh
cd /Users/liu/Code/wingsoffire-cg-slopeflow49-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5298 --strictPort
# In a separate process, choose a fresh absolute output directory:
node tools/slopeflow49-checks.mjs
node tools/slopeflow49-game.mjs /absolute/fresh/evidence
node tools/slopeflow49-replay.mjs /absolute/fresh/evidence
```

`slopeflow49-integrity.mjs` additionally expects the assigned run root's
`active.json` and preserved `natural-02` first-frame artifact. It checks all
original PNG dimensions/hashes, source and asset hashes, served/executed
source, pose hashes and the first-frame eight-minute limit.

Existing production build passes with its existing >500kB chunk warning.
Existing `contactaccept48-scope.mjs` still catches the unsafe broad upward
exemption: **0.21828206253270105m** penetration despite false acceptance.
The new six focused fixture assertions pass; no broad suite was run.

## Final bounded measurements

`natural-06`: natural behavior **10/10**, independent complete-pose replay
**2/2**, and evidence integrity **PASS**. Eleven original **1600×900** PNGs
and hashes are preserved. Integrity verifies **618 source/asset files**.
First actual-game original arrived **147.488 seconds** after the assigned
wrapper start, below the eight-minute first-artifact limit.

There are **1,895 observation rows**, **63 sampled complete-triangle oracle
poses**, **zero rejected poses**, and **one initial history-recovery row**.
Every capture also independently clears the measured slope. The sampled
geometric minimum is approximately **2mm**, not zero-distance contact.
Settled individual paw minima are **2.000–2.876mm** on the first landing and
**2.000–4.124mm** on the second.

Takeoff moves the actual root **2.538m** over its bounded observation. The
trusted turn changes heading **0.104590 radians** and moves **11.199m**.
All five measured phases change the presented geometry and root, with more
than one presented wing signature each. There are **1,885** presented wing
signatures and **9** full-pose hashes, excluding duplicate camera-only views.
This is real progress on this fixture, not a green rejected/frozen control.

No concrete sustained natural failure was found on this single fixture, so
no corrective source proposal or production collision edit was made.

## Visual and scope limitations

Actual originals were inspected: airborne entry, first perched/second settled
whole-player frames, and the second close contact frame. The brown fixture
has weak visual ground-contact cues and no convincing visible contact shadow.
The low close camera clips part of the head behind the credit overlay. These
are diagnostic captures, not presentation art or proof of visual weight.
Numeric millimetre contact is not visually resolvable here.

This single moderate planar slope does **not** close the prior z11/37
rejection or hovering fixtures, compound/boundary approaches, arbitrary slopes
or other historical failures. Original **strictoutside7max1 / membrane /
dense244 occlusion negatives remain OPEN**. Current exact12 fold **0/0**
remains distinct from historical **392/373 expectedFAIL**; neither was rerun
or reclassified. No CG self-award or headless GPU/FPS claim.

All pre-existing assets, primary/annotated1.0 artifacts and user work are
preserved. Collector-owned `result.md`, `progress.jsonl`, exit and wrapper
`exit.json` remain untouched. Parent is the sole integrator/publisher.

Listener handoff: actual child **50687**, parent **50685**, was re-proven by
PID, cwd, command and 127.0.0.1:5298 listener before SIGTERM. Only that actual
child was stopped. Closure is verified; proof is preserved in
`listener-stop-proof.json` and `listener-closure.json`. The launch shell
subsequently reported expected exit **143**. The unrelated Time Machine SMB
mount warning from lsof is retained in the proof, not hidden.
