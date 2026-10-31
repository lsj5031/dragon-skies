# Support edge39: independent regression and grounding diagnosis

Trusted local continuation: branch `cg/supportedge39-20261101`, cwd
`/Users/liu/Code/wingsoffire-cg-supportedge39-20261101`, verified starting SHA
`1163122c87a9c7bc595d0f0955e5fe56dfd89daa`. No remote exists or was used.
Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/supportedge39`.
The collector owns result/progress/exit; the wrapper alone owns exit.json.
None of those outputs, existing assets or user work are edited here.

## Scope

Only new tools and this handoff are added. No demonstrated controller or
collision red justifies changing product source. In particular, the measured
floating stance is not repaired by shrinking the 3.4m body sphere, removing
collisions, moving the dragon discontinuously or inventing contact witnesses.
The combined corrected UV and landing architecture remains unchanged.

`supportedge39-regression.mjs` independently covers indexed open floor,
closed slab, roof above the body, roof reachable from above, downward ceiling,
inclusive on-floor start, finite-edge departure to terrain, natural landing,
continuous takeoff, smooth support release and arrival support reset. The
synthetic fixture's four posed paw gaps are 2.178995917m above the solid floor
with the unchanged 3.402m padded body clearance. This is an explicit negative
grounded-pose diagnosis, not an aesthetic PASS.

`supportedge39-game.mjs` uses actual trusted E/Shift/V/G DOM keys in the
loaded 175m Sponza architecture. E has an explicit airborne/no-landing
precondition before requesting a natural perch. A second E must take off
without changing position. Shift must reach sprint intent. G must preserve
the V tour's input writer. Actual Scarlet travel must clear perch, landing
and supportBlend and increment arrival revision.

The historical full-sequence INTERFACE failure starts already perched, so
its first E means takeoff. That is an invalid harness precondition, not a
newly proven product bug. Existing raw failures are preserved.

## Actual boundary fixtures

The two independent cases start 5m above actual upward authored roof
triangles, facing the opposite finite X boundaries. The normal collision
arrival pipeline initializes each fixture before measurement. These explicit
starting fixtures are not ordinary entry and are not a product recovery fix.
Actual Shift input then flies across each finite architecture bound.

The west/east authored support witnesses are `sponza_380`, triangles 67/183,
at x=-484.5/-365.5, y=89.4039885264, z=431.1896648482. The finite architecture
X bounds are -512.5/-337.5. Numeric state distinguishes the roof support
from the lower rendered terrain after departure, rather than retaining the
old roof as a phantom floor.

Original 1600x900 PNGs, ordered state, capture SHA-256, product source hashes,
the exact executed harness and acquired asset provenance hash accompany each
run. The fixture prewarms real coast assets and awaits their unchanged load
before software shader compilation. This is not cold-load reliability.
The 5s coast and 15s Sponza load timeouts are unchanged.

## Preserved first-run failure

`actual/supportedge39.json` and all ten original PNGs preserve a real exit-1
run. Natural perch, both departures and body clearance succeeded, but the
strict terrain-envelope assertion failed on `boundary-1-00`: that first
explicit fixture snapshot inherited Scarlet's inactive envelope, which
does not contain a terrainLift field. No numeric terrain violation occurred.
The corrected harness initializes the fixture through beginStep, resolve,
snapshot, repose and protectObject, exactly as actual arrival does.
It retains the same unconditional 3.39m body, no-inside and .25m terrain-lift
gates, rather than excluding a sample or converting missing data to zero.

## Grounding evidence and next deliverable

Actual natural perch root y=25.82267745784938, authored horizontal floor
y=22.42067745784938, body distance=3.402m. The lowest rendered foot vertex
is `footclaw2-0`, vertex 6, y=24.548822743314123, a **2.128145285m gap**.
The independent downward ray witness is `sponza_117`, triangle 3, normal
(0,1,0), at the same X/Z and floor height. All four feet retain exact
per-mesh lowest-vertex/support witnesses, not synthetic contacts.

The support solver tries to lower the root to the short forelimbs' feasible
height; projectSphere correctly restores the body's 3.402m floor bound.
The initialized run also records each real forelimb's socket, reach,
maximum root height for contact and incompatible height under that bound.
Fixing only landing state cannot make this stance visibly grounded.
Each forelimb's available reach is 0.7443m. Maximum contact root height is
23.6736815411m, but the solid body minimum is 25.8226774578m, a
**2.1489959167m infeasibility** before rendered claw thickness.

Next deliverable, before any anatomy implementation: a reviewed,
collision-feasible support-pose specification with matched side/underside
1600x900 captures, measured fore/hind reach and body/keel clearance, proving
all four rendered feet can meet the actual authored floor while retaining
the 3.4m body constraint. No speculative anatomy rewrite is made here.

## Validation and limits

New fixture regression; existing landing-support38, contact-controller
(four cases), shellsupport36 (12 cases), body-envelope regression; production
build and syntax/whitespace checks. Build keeps the existing >500kB warning.
The actual-game evidence verifier checks image dimensions/hashes, source
identity, trusted input, both departures, original numeric gates and teardown.
`initialized` actually exits 0: 85 sampled states, ten verified originals,
minimum body distance 3.402m, maximum terrainLift 0 and zero recovery states.
Actual image inspection confirms roof-departure views show the posed dragon
over/outside the authored roof. The 12m side inspection at natural perch is
occluded by a green banner, and is retained as an unusable inspection image,
not a hidden or repaired camera negative. `close-inspection` repeats the same
game sequence with a nearer line-of-sight-tested inspection camera only.
Its original natural-perch image was actually inspected: the complete dragon
is visible in profile, all feet hover clearly above the stone floor, and the
floor is neither hidden nor replaced. The selected 8m side viewpoint has zero
authored-scene obstructions along its sight line. This does not resolve the
general camera/occlusion negatives or imply a grounded-pose PASS.
`close-inspection` also actually exits 0, with the same 85-state numeric
results and ten independently verified originals. Twenty originals across
the two successful runs are verified; ten first-run failure originals remain.
No unrelated full suite was repeated. First persisted numeric artifact was
written 99.824 seconds after the wrapper's recorded start.

At handoff, actual listener child 46517, parent 46509, was freshly proven
to own exactly localhost:5277 with the trusted worktree cwd and Vite command.
Only child 46517 received SIGTERM. Fresh lsof exits 1 with no listener rows,
confirming closure. Ports5175/5178 were never targeted.

This is bounded 120Hz integration with numeric states sampled at 0.1s
boundaries, plus ordered originals. It is not continuous global collision
proof, GPU/FPS evidence or CG acceptance. The six instantaneous negatives,
strictoutside7max1, membrane and dense244 occlusion negatives remain OPEN.
Current exact 12-phase fold 0/0 is distinct from historical 392/373 expected
FAIL; neither fold result was rerun or reclassified here.

## Reproduction

Use only assigned localhost port5277, never ports5175/5178:

```sh
node tools/supportedge39-regression.mjs
ORIGIN=http://127.0.0.1:5277 node tools/supportedge39-game.mjs /absolute/new-output
node tools/supportedge39-evidence.mjs /absolute/new-output
```

The browser owns its profile and has an eight-minute stale watchdog.
The task itself is bounded to twenty minutes. Stop only the proven owned
actual listener child, after PID/parent/cwd verification, and verify closure.
