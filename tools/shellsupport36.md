# Shell support 36: open architecture is not a solid volume

## Scope and cause

Trusted local continuation: `cg/shellsupport36-20261101`, verified start
`e0a9f1e4649021490e96b40f83fe393ad0ce2b05`, no remote used.
Only application change: `src/world/collision.js`.
No geometry, material, world policy, camera, terrain, flight, control, arrival,
recovery-limit, dependency or asset edits. No height-pruning lane merge.

`insideAbove()` formerly applied nonzero +Y winding to **every connected
component**. Connectivity does not prove closure. In Sponza's open multilevel
architecture a roof crossing above walkable air consequently marked the body
as embedded, reversing the nearest-floor response. This was not a flipped
authored floor normal or a missing triangle.

Registration now proves edge balance using the existing welded topology.
Every directed welded edge must cancel within its component before that
component participates in volume containment. Open components retain **all**
exact triangles in the distance/contact indexes and remain two-sided surfaces.
Closed components retain the existing winding-independent containment and
embedded exit behavior. No normal is rewritten or inferred from a desired
support direction. No topmost-height support selection is introduced.

This is conservative for open/non-edge-balanced components: they have surface
contacts, not deep-volume recovery. A crack or inconsistent winding disqualifies
the connected component from containment. That limitation is explicit, not
hidden by relabeling old test results.

## Reproduction and tests

Use an owned local server on **5271**, never the default evidence ports:

```sh
ORIGIN=http://127.0.0.1:5271 node tools/courtyard35-safety.mjs /absolute/out
BASELINE=1 ORIGIN=http://127.0.0.1:5271 node tools/shellsupport36-game.mjs /absolute/red
ORIGIN=http://127.0.0.1:5271 node tools/shellsupport36-game.mjs /absolute/green
BASELINE=1 node tools/shellsupport36-regression.mjs
node tools/shellsupport36-regression.mjs
```

`courtyard35-safety.mjs` changes only its origin lookup, preserving port5268
as its default and every existing assertion/wait gate. Its original acquired
Sponza entry and real release prewarm are used. Original five-second coast
and fifteen-second Sponza load gates remain unchanged.

New synthetic regression: **12/12 PASS**, original-source run fails its first
open-courtyard assertion. Covers connected open courtyard, floor, intermediate
floor, roof top/underside, distant overhang, below-floor counterexamples,
reversed winding, closed embedded recovery, closure-cache invalidation and
720 exact indexed distances against an independent full-triangle scan.

Existing checks:

- `courtyard35-safety.mjs`: original **FAIL**, fixed **PASS** for actual
  surfaces and missing-registration negative control. All 2,801 sampled
  surfaces still registered, maximum error `1.2951578393624306e-13`.
  Same floor `y=16.705338084352867`, response normal changes **-1 to +1**,
  positive lift and zero downward vertical speed.
- `collision-index-regression.mjs`: **PASS**, 56,908 triangles, 120 queries.
- `contact-controller-regression.mjs`: **PASS**, all four 60/120 Hz flat/slope
  controller cases.
- `npm run build`: **PASS**, existing large-chunk warning.
- `git diff --check`: **PASS**.
- `contact9-bounds-regression.mjs`: **FAIL** at its comparison after moving one
  sphere seam vertex (`:63`), which opens the previously welded shell but
  expects the historical containment result.
- `trunk-collision-regression.mjs`: **FAIL** at its open interleaved triangle
  comparison (`:86`), which expects the original infinite-volume containment.
  Both suites are **unchanged**. These are retained compatibility failures,
  not an all-tests-pass claim; parent must review the contract change.

## Actual game, originals and limitations

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shellsupport36`

- `red-safety/report.json`: real acquired Sponza failure, saved within the first
  minute of this run.
- `green-safety/report.json`: unchanged assertions pass, including failed
  registration fallback.
- `red-game-complete/`: original collision source injected from the trusted
  local start SHA; 12 actual fixed simulation steps; expected floor-normal
  assertion **FAIL**, first contact `inside=true`, normal `[0,-1,0]`.
- `green-game-final/`: 12 actual game fixed steps, **PASS and process exit 0**;
  first contact `inside=false`, normal `[0,1,0]`, minimum exact body distance
  `3.4019999999999793`. Body radius remains **3.4**, clearance gate **3.39**,
  terrain lift gate **0.25** (observed 0). Maximum envelope pushes 12 and
  body pushes 12, existing budgets unchanged.
- `red-interior-retry/` and `green-interior-retry/`: matched original
  1600×900 center-aisle requested/first-step captures, with source, asset,
  image hashes, controls, camera and before/after state.
- Game removal lifecycle: disposed, invisible, attribution removed; original
  collision restored to 340,933 triangles. No asset file was modified.

Actual images inspected: initial side/balcony witnesses obscure the dragon
behind columns/banners and are retained, not presented as visual proof.
Center-aisle first-step originals visibly show the dragon and authored floor.
The fixed twelfth-step original shows a closer dragon with wings clipped by
the frame. These images establish visible scene/state context, **not** CG
acceptance, contact-gap acceptance or a settled landing.

All twelve fixed steps still report **recovering=true**, including nonzero
full-rig solid residuals. This fix does not claim to solve that crowded-shell
envelope recovery. The initial 96-step attempt timed out at 180 seconds;
its partial evidence remains under `red-game/`. An earlier fixed game run
wrote PASS but its command timed out at 150 seconds; it is not a clean-exit
suite result. The final 12-step run exits 0. Two separate interior attempts
hit the unchanged release-coast unavailable gate; failed reports remain.
Retries do not establish cold-load reliability.

Only serial owned headless SwiftShader browsers were used, no GPU/FPS claim.
Natural-six instantaneous **FAIL**, current exact twelve-phase fold **0/0**
versus historical **392/373 expected FAIL**, and strictoutside7max1 /
membrane / dense244 occlusion negatives remain unchanged/open, not rerun or
self-awarded. Support35 controlled 96-step witnesses were not modified.

Listener proof: actual child PID13573, parent13571, command Vite port5271,
cwd this trusted worktree. Only PID13573 was terminated after PID/cwd/listener
proof; port5271 closure verified. Ports5175/5178 and all other listeners left
alone. Collector-owned `result.md`, `progress.jsonl`, `exit` and wrapper-owned
`exit.json` untouched. Parent remains sole integrator/publisher.
