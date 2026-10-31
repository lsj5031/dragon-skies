# Landing support38

Verified cwd `wingsoffire-cg-landingsupport38-20261101`, branch
`cg/landingsupport38-20261101`, starting SHA
`0abd1052e2c27d4b66fd1f148239d2972647588c`. Trusted local continuation, no remote.
Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/landingsupport38`.
Collector-owned result/progress/exit and wrapper-owned exit.json are untouched.

## Root cause and bounded change

The controller used original analytic terrain while solid collision held the
body above the authored floor. The new minimal unit test first exits 1:
landing height 16 instead of 22. The same test then passes for actual open
floor and closed slab triangles, overhead roof, underside, finite edge,
terrain, natural approach/perch, continuous takeoff, G grab, V coastal-tour
input ownership, cancellation and arrival revision/reset.

`collision.contactHeight(x,z,ceiling)` now reuses the registered triangle grid
and maintained closest-point calculation. It selects an upward walkable face
under the body, not a roof above it or a downward ceiling. Terrain remains
the fallback. Flight, perch pitch and the Dragon support boundary use the
same height-bounded query. Landing targets the existing body radius plus
existing projection padding. Dragon's settling proposal passes through the
existing `projectSphere`, so pose support cannot silently lower the body
inside that sphere. This requires eight lines at the actual Dragon-owned
support boundary, not an art/rig/geometry change.

No changes to main/input, trial/asset source, camera, geometry, body radius,
iterations, collision rejection thresholds, original gates or load timeouts.

## Fresh actual game, not supplied archived before

`fresh-before/game.json` has 101 states and six original 1600×900 images,
baseline source hashes and observed collision witnesses. It actually exits 1
with `ordinary atrium landing must settle`, `perched=false`. Original
controller source is retained as `original-flight.js`; its SHA matches.
The exact corrected-time harness selects terrain target 16.300845323903022,
distinct from the supplied older run's 16.29229754356766. Both failures are
preserved rather than conflated.

`green-final/game.json` has the matched full 101-state sequence and six
original images, functional PASS, final natural `perched=true`, body y
25.82267745784938 over visible floor 22.42067745784938. Minimum body distance
3.402000000000001, zero recovery states and terrain lift 0. All original
3.39 body / 3.4 radius / .25 terrain gates remain intact. Its actual process
exits 0, not just a PASS JSON claim.

`interface-clean` actually exits 0. Trusted E lands naturally, E takes off
without moving the root, Shift reaches flight intent, V starts coastal
flight and G preserves its input writer. Actual Scarlet arrival increments
arrival revision and clears landing/perch/support blend. Arrival's image
and reset state are separate discontinuity evidence, not an atrium sweep
sample; an absent far-away contact envelope is not passed as a fake zero.

`landing-support38-evidence.mjs` verifies 17 original image dimensions/hashes,
both full state counts, baseline source hash, unchanged assets/main/input,
and original numeric body/terrain gates. It writes only evidence-verification.

## Honest harness outcomes

All raw attempts are retained. `fresh-after` times out at the command's
480-second limit after natural perching. `interface-after` and
`interface-final` retain the incorrect attempt to apply an atrium contact
envelope assertion to a discontinuous, far-above-terrain arrival.
`green-final` writes functional PASS and browser closed, then briefly retains
an FSReqCallback while temporary-profile cleanup drains. The actual command
subsequently exits 0 (combined green/interface invocation: 306.4 seconds);
the intentionally failed `interface-final` exits 1. These are distinct results.

The final harness uses an explicitly owned per-run headless profile and
synchronous cleanup after browser closure instead of Puppeteer's asynchronous
temporary-profile removal. `green-exit` separately retains a repeat. No forced
process.exit masks a failed check.
Interception reads use nonpooled local HTTP, and teardown/watchdog timers
are unreferenced and cleared. A read-only simulation-time observation avoids
two accidental software renders per batch from calling `__setTime(0)` as a
getter. All fixed-step counts, 101 states, captures and gates remain unchanged.
Coast prewarming/sequencing is disclosed fixture setup, not cold-load proof.

Final repeat `green-exit` actually exits **0 in 137.2 seconds**, with 101
states, six additional original 1600×900 images, natural perch, no recovery,
and all original numeric gates. Its owned browser profile is removed.
`repeat-verification.json` independently checks those six hashes/dimensions,
bringing the verified originals to 23 across the successful evidence sets.

At handoff, actual listener CHILD 34590 (parent 34588) was freshly proven by
PID, exact 5275 command and worktree cwd, then stopped with SIGTERM.
Fresh lsof returns exit 1 and no listener rows. Proof is
`listener5275-closure.json`; the managed server command exits 143 as expected.
Ports 5175/5178 were never targeted.

## Inspection and limits

Actually inspected original entry, old failed final, corrected landing/final
and takeoff-Shift images. Old final is overhead with spread wings; corrected
final has folded wings and a stopped body in the courtyard. The strict
3.4 m body sphere still leaves the short rendered feet visibly above the floor.
This is controller/perch-state correctness, NOT a foot-contact aesthetic fix,
CG acceptance or safety award. No hidden geometry or enlarged gate fixes it.

Existing contact-controller 4/4, analytic open/closed contract, new support
regression and production build pass. Existing >500 kB build warning remains.
No unrelated full suite was run. The six natural instantaneous negatives,
strictoutside7max1/membrane/dense244 remain OPEN. Current exact 12-phase fold
0/0 is distinct from historical 392/373 expected FAIL; neither was rerun.
Headless SwiftShader gives no GPU/FPS claim.

## Reproduction

Use only assigned localhost port 5275, never 5175/5178:

```sh
ORIGIN=http://127.0.0.1:5275 BATCH=1 node tools/atriumcontact37-game.mjs /absolute/new-output
ORIGIN=http://127.0.0.1:5275 BATCH=1 SHORT=1 INTERFACE=1 node tools/atriumcontact37-game.mjs /absolute/new-interface-output
node tools/landing-support38-regression.mjs
node tools/landing-support38-evidence.mjs /absolute/evidence-root
```

Parent remains sole integrator/publisher. No agents, messages, native GUI,
install, spend, config/scheduler or remote Git/publication was used.
