# Body calibration 40: default-off, RED acceptance

Trusted local continuation: `cg/bodycalibration40-20261101`,
`1163122c87a9c7bc595d0f0955e5fe56dfd89daa`. No remote exists or was used.
Only `src/world/collision.js`, this trial's adapter/entry, and its tools/docs
change. Main, flight, dragon, cameras, materials, all acquired assets and the
untracked `node_modules` are preserved.

## Concrete measurement before minute 8

Original same-pose 1600×900 side/underside captures, source hashes, states and
`mesh-calibration.json` were saved under `first/` before implementing the
replacement. The browser ran the real authored atrium and ordinary trusted E
landing, with the trusted parent `ea2f99b` harness read via `git show`.

The rendered near actor has **70 visible meshes, 79,088 triangles, 5,595
baseline posed-cover spheres**. Every mesh's bounds, triangle/vertex count,
lowest vertex, head/body/limb category, root distance and cover count are
retained. The body tube includes the keel. Its underside is **1.067134 m below
the root**, while its farthest vertex is **4.368133 m from the root**.
Thus the nominal 3.4m root sphere both overpads the underside and fails to
contain the full rendered body. It is not a faithful anatomical bound.

Baseline actual claw gaps are **2.144672, 2.144672, 2.128145, 2.128145 m**.
Both forelimbs retain **0.7443m** reach. The unchanged forelimb maximum root
height is floor + 1.253004m; the nominal sphere demands floor + 3.402m.
The **2.148996m** contradiction is real, but belongs to that nominal sphere,
not to a proof that the actual mesh cannot stand. The measured same-pose
geometry admits a rigid vertical interval without body penetration.

## Implemented experiment, not a production radius reduction

The only opt-in is the dedicated DEV entry:

`http://127.0.0.1:5278/src/assettrial/bodycalibration40.html?q=high&bodyCalibration=posed`

Without that explicit query the production sphere remains active. Nothing
hooks the product bootstrap. The adapter calls `usePosedBodyEnvelope(f)` and
owns its restore function.

The replacement is a **union of complete rendered-triangle covers**, whose
centres/offsets and radii come from the actual posed mesh. Body, keel, head,
limbs, toes, claws, tail and both wing sheets remain covered. No geometry,
leg length, pose channel or controller is changed. Root translation uses
conservative distance advancement against actual registered solid triangles.
Terrain retains the original continuous cover sweep and recovery cap.

The first union reused existing covers and reached 75.570mm forefoot /
59.044mm hindfoot gaps. Their remaining spherical overhang was measured,
not blamed on landing or shadows. The opt-in now partitions claw triangles
into smaller subtriangles, each still enclosed with the **unchanged 30mm
local-space outward padding**, transformed with each mesh's conservative
maximum scale. It never subtracts padding or simply shrinks a radius.
Independent recursive triangle-containment checks cover all 79,088 triangles.
The final union has **26,447 spheres**, with 42 sampled game states and
**280 conservatively rejected sweeps** retained across the run. Its last
sample has zero new-cover history and zero static solid residual; that does
not erase the preceding sweep rejections.
The opt-in has separate caches, so activating/restoring it cannot change
the default cover partition. Static-but-deforming meshes use stable ranges
inside the trial, rather than losing their sweep identity on refit.

## Exact RED boundary

Near-contact in the refined trial is about **54.377mm forefeet / 37.850mm
hindfeet**, with approximately **244.572mm rendered non-limb clearance**
above the actual authored floor plane. See the final report for exact values,
including any changed head-cover partition.

This is **not literal four-foot contact acceptance**:

1. A rendered foot touching a solid intersects its envelope's retained positive
   padding (authored as 30mm in local space). Literal zero gap and disjoint padded covers cannot both
   hold. The 6cm near-contact diagnostic is explicitly not a zero-gap claim.
2. The original **3.39m root gate remains unchanged and fails** in the opt-in.
   Every raw game run preserves that failure. Production remains 3.4m.
3. A mesh can animate through a thin wall while its root and both endpoint
   poses are clear. A root-only resolver cannot rewind that independent pose.
   The executable animation negative reports `solidSweepBlocked`, recovering
   and a cumulative rejected-sweep count. It does not repair or conceal it.
   The real run also retains conservative sweep rejections and any new-cover
   recovery. No continuous-safety certificate is issued.

Actual pose-step rejection/rollback requires ownership of the dragon/flight
update transaction, which is outside this assignment. That boundary is
recorded instead of rewriting those files. Static mesh feasibility is not
misrepresented as dynamic safety or as mathematical global infeasibility.

`bodycalibration40-regression.mjs mesh-calibration.json` writes executable
rejected rigid-height alternatives: actual body/foot gaps, cover clearance
and historical root distance. The animation negative is another executable
rejected alternative, not a planning note.

## Reproduce and validate

Use the existing packages, no install:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5278 --strictPort
ORIGIN=http://127.0.0.1:5278 node tools/bodycalibration40-game.mjs /absolute/output/baseline
EXPERIMENT=1 ORIGIN=http://127.0.0.1:5278 node tools/bodycalibration40-game.mjs /absolute/output/complete
node tools/bodycalibration40-evidence.mjs /absolute/output
node tools/bodycalibration40-regression.mjs /absolute/output/complete/mesh-calibration.json
node tools/bodycalibration40-collision.mjs
node tools/bodycalibration40-parity.mjs
node tools/body-envelope-regression.mjs
node tools/terrain-envelope-regression.mjs
node tools/contact-controller-regression.mjs
node tools/shellsupport36-regression.mjs
npm run build
```

New checks: six interval red/green assertions; fast thin-wall, downward,
grazing, 500ms translation spike, open-roof and roof-underside witnesses;
disabled-resolver and independent animated-head crossing negatives.
The physical planar/box witnesses do not call collision.nearest.

Existing checks: body-envelope, terrain-envelope (1,483,488 height samples /
51,600 sweep samples), controller four cases, shell-support twelve cases,
and production build pass. The existing large-chunk warning remains.
`contact9-bounds-regression.mjs` fails its historical `6efe47e` comparison.
The new parity tool reproduces that assertion on trusted `1163122`, then
passes **32,634 comparisons** between this default-off source and `1163122`.
The old test is not edited or weakened.

## Evidence and inspection

Root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/bodycalibration40`

`baseline/` retains the nominal-sphere run. `complete/` contains the final
source run; `first/`, `posed/`, `refined/`, `final/`, `verified/` retain earlier
raw iterations. Exact instrumented collision source, harness, PNG hashes,
camera/controls/time, actual floor triangle, complete bounds and recovery
diagnostics accompany the captures. The game harness retains its 8-minute
stale watchdog and closes only its own browser.

Original images were actually inspected. The first underside clips the head;
it is retained, not silently replaced. Later inspection views keep the full
actor visible and the lens above the authored floor. The feet still read
visually suspended, despite the much smaller measured gap. This is a RED
grounded-pose result, not a CG award or contact/shadow polish success.

No GPU/FPS, all-map or nonlinear-animation claim. Current exact 12-phase fold
0/0 remains distinct from historical 392/373 expected FAIL. Original
strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.
No recursive agents, remote Git, publication, configuration, scheduler,
installation, spend, native GUI, asset edits or protected-port use.
Collector-owned result/progress/exit and wrapper-owned exit.json are untouched.
Parent is the sole integrator/publisher.

The owned actual listener was child PID **53764**, parent **53762**. Its
command and cwd were checked before SIGTERM. Port 5278 closure and disappearance
of that exact child are verified in `listener-closure.json`. No other listener
or protected port was stopped.
