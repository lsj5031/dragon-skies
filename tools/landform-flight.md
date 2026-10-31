# Bounded acquired-landform flight regression

Use the installed local dependencies and Chrome, with the authorized local base
`a5d4cc6e6484837477544d4b803055504ddfc672`. No remote is required.

```sh
cd /Users/liu/Code/wingsoffire-cg-landcollision23-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5244 --strictPort
# Separate shell, serially, using a fresh evidence directory:
node tools/landform-flight-regression.mjs /absolute/evidence/final-before
node tools/landform-flight-regression.mjs /absolute/evidence/final-after
node tools/landform-flight-compare.mjs /absolute/evidence
node tools/landcollision23-contact9.mjs /absolute/evidence/south-final
```

The new adapter deliberately targets **5244**, not the older landform tool's
5242 or contact9 tool's 5214. It reuses contact9's exact original common-south
0, 1, 2 route order, warm-up, four simultaneously registered native trunks and
unchanged assertions. It does not substitute isolated per-tree approaches.

The landform tool loads the actual high-quality game with
`?sceneAsset=landform`, including the full **1,260,423-triangle** acquired scan
and the world's existing solids. Side/top contacts come from ray intersections
with the rendered scan. Five routes exercise initial 34 m/s entry, grazing
turn, downward boundary approach, a real 0.6-second frame spike and an initially
embedded body. Only fixture initialization places the actor; subsequent motion
uses normal game updates, input, flight, full posed covers and collision.

Keep the full 3.4 m body, the existing 3.39 m guard, complete animated covers,
12-pass solver budgets and <0.01 m settled-envelope gate. The new test also
requires actual contact, finite/outside post-envelope bodies and records every
fixed-step body/envelope result, closest-distance residual, recovery, blocking,
cover count and correction. The frame-spike case verifies the existing ten-step
cap. The final full-envelope check uses a clone, never an extra correction of
the real actor before measuring/capturing it.

Five ordered **original 1600×900 PNGs per route**, including the uncorrected
embedded request and the first real updates, carry SHA256 and camera/actor/
control/clock metadata. The comparison checks exact state and every flight
record, excluding CPU timing fields only. It reports PNG byte equality
separately. No crops, hidden solids or synthetic studio scenes.

Headless installed Chrome / SwiftShader only. Redundant diagnostic draws are
suppressed; the real renderer draws each saved original. Simulation, shadow
updates, geometry, materials and camera logic remain intact. Raw CPU wall times
are diagnostic, not GPU timing, FPS or a performance improvement. Run browsers
serially; unrelated shared-machine activity is uncontrolled. The landform
runner enforces a 20-minute budget and an eight-minute stale watchdog.

Coast Rocks 02, Rob Tuytel and Rico Cilliers, is already acquired CC0-1.0:
`https://polyhaven.com/a/coast_rocks_02`. The harness verifies all five original
asset SHA256s against `public/asset-trial-env1/PROVENANCE.json`, without fetching
or changing any asset, placement or material.

## Limits and retained negatives

These are five bounded routes, not all-map safety or arbitrary high-speed
continuous solid/animation nonpenetration. Terrain has its existing swept
covers; solids retain their existing post-pose resolution. The actual body,
wings, membranes, toes and claws remain included. Camera occlusion is distinct
from actor contact. Passable foliage is not promoted to a solid.

Preserve the archived original south-lane failure even when its already-repaired
current source passes. Preserve strict outside **7 pixels / max 1**, expected
FAIL at zero tolerance; current exact12 fold **0/0** remains distinct from
historical **392/373 expectedFAIL**. Continuity21 dense244 still reports original
**102** / glade **54** membrane-blocked steps and worst **124/124** and **284/284**,
despite the glade four remaining **0/0/0/0**. None is closed by these tests.
No camera solver, tree clearing, boundary texture tuning, CG acceptance or
publication is part of this work.

## This continuation's result

No new production collision defect reproduced. Production code is unchanged.
Both five-route runs pass, with 25/25 exact state pairs and 25/25 byte-identical
original PNG pairs. Lowest post-envelope distances in route order are
3.400083240, 3.401280720, 3.401569223, 3.400035627 and 3.400983959 m.
Every final complete-envelope re-query needs zero correction. These routes
exercise body contacts; their full-rig scans report no additional envelope
pushes. They are not a demonstrated wing-only impact test.

The embedded request is genuinely inside, with 0.076511298 m closest distance.
Its first normal fixed step moves the root 4.000099473 m, including ordinary
motion and existing body recovery, reaching 3.402 m outside clearance. That
legacy arrival recovery is exposed in the ordered images and raw traces,
not hidden or advertised as a new bounded-displacement guarantee.
