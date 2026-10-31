# Embedded recovery28, bounded response, not natural safety acceptance

Authorized local base `a54692d4c2945cba4f09d07f2ede876c268ee9c4`,
isolated branch `cg/recovery28-20261101`. Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/recovery28`.

## Root cause and scoped change

The original six DOM routes reproduce the parent's three failures exactly.
They start overlapping, not from a clear body-and-pose state. In particular,
rock-highspeed's body stage moves downward by 4.91017m and the posed stage
then moves 8.93264m. The trunk cases exhaust 12 full-cover passes and up to
144 body projections without a settled solution. Iteration limits are not a
feasibility proof; sequential projections may undo another solid/pose constraint.
The existing 0.25m recovery limit applied to terrain, not these solid responses.

For a body already overlapping at `beginStep`, both production solver stages
now share one 0.25m root-movement budget about that step's starting position.
The existing exact-triangle solver still proposes the response. No alternate
collision geometry, escape teleport, giant wall, removal or threshold change.
The final truncated position gets a fresh solid residual, and any truncated
terrain lift gets a final complete-cover terrain residual. Recovery remains
explicitly unsolved when those constraints fail.

This fixes the unbounded embedded relocation, not global pose feasibility.
The unchanged 3.39m instantaneous safety gate still fails during recovery,
including routes that formerly escaped their overlap in one large relocation.
All six final recovery routes remain FAIL. Do not describe them as six solved
clear-entry collisions. Some recover by the final checkpoint; trunk-highspeed
still has a nonzero settled residual. No CG or aesthetic acceptance.

The new minimal unit regression is red against the authorized base, green
for bounded movement and eventual clearance of a feasible isolated body.
It separately preserves 16 failed steps in a 5m gap, which cannot contain the
unchanged 6.8m body diameter locally. That fixture does not prove global
infeasibility of any natural scene.

## Evidence and checks

Originals are uncropped 1600x900 headless Chrome PNGs. `before` is the original
code; `final` is the final code. Each runs baseline then observed serially,
with exact state/image comparisons for the non-mutating observer.
`clear` runs the four maintained clear-start routes, also serially.
`after` is a retained interrupted intermediate run, not final evidence.

Before/after use identical route requests, camera and simulation checkpoints.
The first initial actor/control/camera/time state and original PNG are exact.
Later actor/control states deliberately differ as collision behavior changes;
they are not claimed pixel-identical. I personally inspected the rock and trunk
frame1 originals: the large relocation is gone, but branch/rock overlap remains
visible. This is failure evidence, not a visual-quality improvement.

`recovery-regression.json` records actual bounded steps, retained safety failures,
four clear-route results, matched checkpoints and synchronous cover CPU costs.
CPU observations include residual work and are not a controlled speed benchmark,
GPU timing or FPS evidence. No native GUI was used.

Final actual results: 162 overlapping-start steps are bounded by0.25m.
Rock's first posed correction is0.336863m instead of8.932644m; total movement
from that step's starting root remains0.25m. Four clear routes pass with
46/46/47/55 body contacts and exact original samples/states/16 PNG SHA pairs.
The trunk-directed clear routes still hit branches first.
The six recovery routes all retain the instantaneous safety FAIL; their final
settled residuals are0/0/0/0/0.03598047/0. Sampled cover CPU median rises
13.7→112.9ms, p95 changes590.6→418.1ms (296 steps each). Longer retained
recovery is costly; these are observations, not an optimization claim.

Existing checks: body-envelope; collision-index; contact9-bounds (32,634 exact
comparisons); terrain-envelope (1,483,488 surface and 51,600 sweep samples);
contact-controller (four flat/slope/rate cases); membrane parts; player-owned
observer; flight controls; eight natural asset lifecycle modes; production build
(existing chunk warning). Exact current 12-phase fold remains 0/0.
New checks: embedded-recovery28, contract error negative controls and
recovery28-evidence. The latter explicitly separates bounded-response PASS
from the unchanged natural safety FAIL.

The narrow offline harness repair accepts only a missing exact `baseline.json`
comparison error with the expected harness stack after complete exact source,
state and PNG-byte parity. Unrelated errors, filenames and stacks are rejected.
An optional report output path avoids rewriting archived parent reports.
No archived observed/baseline report is rewritten.

Reproduce using the assigned owned server on 127.0.0.1:5254:

```sh
BASELINE=1 node tools/embedded-recovery28-regression.mjs
node tools/embedded-recovery28-regression.mjs
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5254 node tools/natural-contact27.mjs OUT baseline
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5254 node tools/natural-contact27.mjs OUT observed
node tools/natural-contact27-regression.mjs OUT
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5254 node tools/natural-contact27.mjs CLEAR baseline clear
NATURAL_CONTACT_ORIGIN=http://127.0.0.1:5254 node tools/natural-contact27.mjs CLEAR observed clear
node tools/natural-contact27-regression.mjs CLEAR clear
node tools/recovery28-evidence-regression.mjs EVIDENCE_ROOT
```

Use absolute output paths. The expected-red original unit and natural safety
commands exit nonzero; evidence-contract PASS never turns safety FAIL green.

## Preserved boundaries

Body radius3.4, gate3.39, full displayed solids, complete covers and fixtures
remain. Scene geometry/materials, assets, controls, camera solver and dependency
files are unchanged. Six existing provenance manifests and referenced asset
SHA256 values verify CC0-1.0; exact observer provenance is retained separately.

Current exact 12-phase fold0/0 stays distinct from historical392/373 expectedFAIL.
Strict outside7/max1 and original membrane failure remain. Continuity21 dense244
retains original102/glade54 membrane-blocked steps, worst124/124 and284/284,
despite glade four0/0/0/0. Old wing/head negatives, including the original
head-only FAIL, are not resolved or re-awarded here.

Primary and annotated1.0, ports5175/5178 and existing user work are untouched.
Only a scoped local commit is offered to the parent, the sole integrator and
publisher. No remote exists or was fetched; no recursive agent, install,
configuration/scheduler change, message, publication or spend. The wrapper
alone owns `exit.json`; the existing collector owns completion.
