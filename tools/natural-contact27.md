# Natural contact27, actual flight evidence only

**Overall result: FAIL retained. No production fix or CG acceptance.**
Base: `217c2a0bad048948a3a728893be63871ac96c4e9`, authorized local continuation,
branch `cg/naturalcontact27-20261101`. Scene geometry, materials, placement,
controls, runtime algorithms, body radius 3.4 and original thresholds are frozen.
No changes to primary/annotated1.0, ports 5175/5178, assets or dependencies.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/naturalcontact27`.

## Measurement and reproduction

Only `player-body-observer.mjs` and its unit regression were copied from
observer26 at `a7fab3ff3402ab31030444303aa1d8ce806abbe6`. SHA256:

- Adapter: `ffc6facaf8d16f650984540085704a63df37d746664942de61138ca3709eea0d`.
- Regression: `48e73fe5b78c9ab479465c5bfb9beaa11e2e9cb2d689a0fb4dd9b9db57a5075a`.

The adapter preserves the receiver/return, records only the player by identity,
consumes each record once and fails closed. Its regression reproduces a distant
flock call erasing a shared last-call flag, then proves the player-owned record
survives. No stale flock flag is used.

Use an owned Vite server bound only to `127.0.0.1:5252`, with `--strictPort`.
Run baseline before observed, serially, so concurrent scan decoding cannot
exhaust the scene's unchanged load timeout.

```sh
node tools/player-body-observer-regression.mjs /absolute/evidence
node tools/natural-contact27-provenance.mjs /absolute/evidence
node tools/natural-contact27.mjs /absolute/evidence baseline
node tools/natural-contact27.mjs /absolute/evidence observed
node tools/natural-contact27-regression.mjs /absolute/evidence
node tools/natural-contact27.mjs /absolute/evidence/clear baseline clear
node tools/natural-contact27.mjs /absolute/evidence/clear observed clear
node tools/natural-contact27-regression.mjs /absolute/evidence/clear clear
node tools/natural-contact27.mjs /absolute/evidence attribution
node tools/natural-contact27-lifecycle.mjs /absolute/evidence/lifecycle
```

This reuses landcollision23/wingcontact24's maintained contracts: exact rendered
ray-hit fixtures, actual `FlightController.arrive` setup, trusted DOM keyboard
input, ordinary production 120 Hz fixed steps through `__advanceFrame`, a real
0.6 s frame spike capped at ten steps, untouched body/posed resolvers, and
non-mutating cloned-actor settled queries. There is no new collision engine.
Setup can retreat at most 16 m, before input begins, to find a body-and-cover
clear start. It does not relocate an actor during a route or hide any scenery.

Each route has 24 frames, usually 48 fixed steps, or 56 with the spike. Original
uncropped 1600×900 PNGs are ordered at frames 0, 1, 12 and 24. The reports save
camera, time, actor, quaternion, controls, player-owned body pre/post, posed
pre/post, corrections, nearest clearance, inside flags, cover residuals and one
exact posed wing vertex's proposed/corrected path and triangle crossings.
`nearest=-1` means no surface within the explicit query radius, not infinity.

`attribution.json` additionally queries the archived actual-flight body positions
against production-factory indexes of displayed boulders, trunk and branches.
That is supplemental static attribution, not a replacement for actual flight.
Counts can overlap where more than one material lies within the body sphere.

## Results and limits

The six initially requested routes all start with some body/posed overlap.
They remain recovery evidence, not clean-entry proof:

| Route | Player body contacts | Recovering steps | Maximum solid residual | Gate |
|---|---:|---:|---:|---|
| rock-highspeed | 17 | 31 | 0.4713274 | FAIL |
| rock-grazing-turn | 48 | 0 | 0 | PASS, recovery only |
| rock-downward-spike | 32 | 0 | 0 | PASS, recovery only |
| rock-embedded | 5 | 0 | 0 | PASS, recovery only |
| trunk-highspeed | 48 | 47 | 0.0460348 | FAIL |
| trunk-grazing-turn | 35 | 9 | 0.1513868 | FAIL |

Concrete reproduction: trunk-highspeed starts at
`[34.353230207023365,14.44234377836538,587.165084679877]`, heading
`-Math.PI/2`, speed 34, trusted Shift held. At the first actual fixed step,
player-owned body sequence 201 ends its posed response at
`[33.183047231293486,13.590241631920279,587.3616089046881]`.
Nearest body clearance is **3.371057221**, below the unchanged 3.39 gate.
The resolver exhausts 12 cover passes and 144 body projections, reports
`recovering:true`, residual **0.046034834**. Its final cloned settled query still
reports recovery and residual **0.016959357**, despite a small 0.00229 m root move.
The grazing case reaches **3.346601582** body clearance. The rock case produces
an **8.9326436 m** first posed correction. These are recorded failures, not
claims of a new penetration from a clear arrival.

Four separately named clear-start routes pass the finite-step gates. They
begin with zero cloned posed correction and no recovery. Player body contact
counts are **46/46/47/55**; blocked/recovering/solid residual/final posed correction
are zero. The two rock routes contact actual boulders. The two trunk-directed
clear routes contact **branches before reaching the trunk**, not the trunk
itself. Trunk contact is independently present in the retained recovery routes,
including 44/16 attributed trunk-contact steps in the two trunk-named cases.
No clean-entry trunk-only safety claim is made. No tree clearing was used.

The original six routes have 296 player records and 24 matched image pairs.
The clear suite has 200 player records and 16 matched pairs. All **40 pairs**
match exact camera/time/actor/control states and PNG SHA256, not just framing.
Baseline runs intentionally have no body observer, so their reported zero
body-contact counts and associated contact-gate failures are not evidence
that contact disappeared. Use observed records for contact assertions.

The initial six-route `observed.json` remains FAIL. The clear observed command
originally exited ERROR because its concurrently loaded baseline fell back and
had no captures. That failed baseline and the error are retained. Retrying only
the unchanged baseline serially produced all 16 exact pairs. The offline
contract regression checks every original PNG and every sampled state before
reconciling that comparison error. It does not ignore arbitrary errors or alter
the archived observed report.

Selected-vertex crossing checks, finite steps and production posed triangle
covers do **not** prove exact arbitrary-continuous mesh safety, all vertices,
unsimulated nonlinear animation times or zero membrane intersection.

## Integrity, lifecycle and inspection

Full displayed solids are indexed: **940,318** nondegenerate vignette triangles,
**987,359** total with retained landmarks/rocks. Reconstructing the complete
displayed-source index gives the exact total; all nine solid meshes have exact
surface-nearest witnesses. Hidden forest/outcrops/coast are invisible and absent
from that reconstruction. Complete trunk, branches and rocks participate;
alpha foliage remains passable under the unchanged policy.

The maintained eight-mode lifecycle regression passes load, repeat, rock/ground
failure, decode failure, cancellation, timeout and real WebGL context loss.
It verifies exact original collision/material/UV/geometry/instance/visibility
restoration and once-only disposal. The wrapper changes only the local origin.
Its first invocation had an argv error, corrected without changing any gate.
An early flight readiness wait also timed out because RAF was intentionally
frozen; the retained retry uses explicit 100 ms readiness polling.

Six existing provenance manifests verify **30** local asset files against their
recorded SHA256: Poly Haven Jacaranda (Rico Cilliers, Rob Tuytel), Namaqualand
Boulder (Greg Zaal, Rico Cilliers), Pine Sapling (Rico Cilliers, Rob Tuytel),
and ambientCG Grass001. All are CC0-1.0. Full paths, authors, source URLs and
hashes are in `provenance.json`; no downloads or asset transformations occurred.

Personally inspected original paired rock starts and ordered rock/trunk,
embedded, spike and clear-route frames. The paired starts are visually identical.
The crowded recovery views show the animal among the existing tree/boulders;
the clear rock approach and later bank remain visible. Sparse/dark-grain foliage,
terrain texture repetition and membrane limitations remain. Images are headless
SwiftShader, not native-display, GPU, FPS or aesthetic acceptance evidence.

Existing contact-controller (four configurations), body-envelope and
collision-index regressions pass. New ownership and both artifact-contract
regressions pass. Production build passes with its existing chunk-size warning.
Production/assets diff against the authorized base is empty.
Actual listener child **32092**, parent launcher **32090**, was proved to own
port5252 and this exact worktree before SIGTERM. A second check confirms the
child no longer exists and port5252 has no listener (`server-stop.json`).

## Retained negatives and integration boundary

Current exact 12-phase fold **0/0** remains distinct from historical
**392/373 expected FAIL**. Strict outside **7/max1** and the original membrane
failure remain. Continuity21 dense244 retains original102/glade54 membrane-blocked
steps, worst124/124 and284/284, despite glade four0/0/0/0. The original head-only
FAIL and 542 poses with radius **3.1678567 inside3.4** remain. No manufactured
head-only route, camera-solver work, scene clearing or texture-boundary tuning.

Only tools, the exact observer copies and this report are for local integration.
Parent remains sole integrator/publisher; the existing collector owns completion.
No external message, fetch, publication, scheduler, configuration, install or
spend occurred. The wrapper alone writes `exit.json`.
