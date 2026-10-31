# Atriumcontact37: actual support, retained landing failure

Trusted local continuation: worktree `wingsoffire-cg-atriumcontact37-20261101`,
branch `cg/atriumcontact37-20261101`, verified starting HEAD
`69d9041bc7f68816ff5112a0145242243afd5f59`. No remote Git operation.
Only tools/tests/documentation changed. No production collision, controller,
input, camera, normals, geometry, asset, dependency or timeout change.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/atriumcontact37`.
Collector-owned result/progress/exit files and wrapper-owned `exit.json` were
not written. Parent remains sole integrator/publisher.

## Actual 175 m game, not a synthetic roof

`gameplay175-batched/game.json` records real DOM entry-button click and trusted
Shift, W, D and E key events. It uses the actual dedicated atrium entry,
unchanged 175 m scene, production dragon and fixed 120 Hz simulation. Twelve
fixed steps can be batched between renders with the existing `__setTime` hook.
This is bounded simulated gameplay, not wall-clock sustained play/native input.
The retained full run used an exact end-time target, which occasionally caused
an extra tick through floating-point comparison. Its actual recorded landing
time is 8.3333 s, not the nominal 8 s. The final harness targets between ticks
and asserts the exact requested elapsed fixed-step count; its focused 12-tick
entry validation is separate from that retained full failure.

Six original 1600×900 PNGs cover entry, forward, descent, turn, landing attempt
and the final **not settled** state. Each has its raw state and SHA-256.
The first successful actual entry image was obtained before the 8 minute limit.
Actual inspection: coherent courtyard visible; full dragon fits entry and turn;
the final overhead view still has spread wings and is not a perched animal.
No CG acceptance or GPU/FPS claim.

The full run exits **1**, retaining the assertion
`ordinary atrium landing must settle`:

- 101 recorded states; minimum body distance **3.402000000000001 m** against
  the original **3.39 m** gate and **3.4 m** radius.
- No recorded containment or recovery flags; maximum terrain lift **0**,
  retaining the original **0.25 m** limit.
- All recorded camera-to-body rays unobstructed, camera outside solids;
  minimum camera surface distance **0.800983923 m**. All recorded whole-body
  box corners fit the existing numeric 0.95 framing diagnostic.
- W produces actual descent after its pitch transient: y 33.0371 → 32.2361,
  pitch ends -0.23118. D is received by the original intent layer.
- E starts a real landing. After 8.3333 simulated landing seconds it still
  circles near the target, `perched=false`, y **25.82267745784938**.
  The target's original terrain y is **16.29229754356766**, below the actual
  visible floor at **22.42067745784938**. The unchanged controller requires
  `position.y - groundY < 4.8` to perch, while solid support holds the body
  above the authored floor. This is not persistent collision recovery.

**Ordinary settled atrium landing remains FAIL.** No controller-ground override,
forced perch, hidden surface, enlarged iteration budget or relaxed gate was
introduced to make it pass. Longer-term correct support ownership requires
controller/support-contract work outside the permitted production-file scope.

## Exact recovery witness: wrong lower slab versus visible floor

The old-style ray from origin+2 selects a lower slab at y **17.13475989746024**,
not the walkable top floor. `embedded175-trace/game.json` retains its failure:
the solver alternates between that exact triangle and the top floor at
y **22.42067745784938**. Root y alternates 19.01867745784938 ↔
20.53675989746024; residual **1.51808243961086 m**, body distance
**1.8839175603891398 m**. Both queries report outside, not false containment.
The 12/144 rig/body iteration counts and exact triangle coordinates are saved.

`basement-witness.json`, independently recomputed by
`atriumcontact37-witness.mjs`, verifies parallel separation
**5.285917560389141 m**, below the strict required **6.78 m**. Exact closest-point
distances at five samples on each alternating correction retain body overlap.
This is a real infeasible basement gap, not a small-cover-only false positive.
It does not justify a collision algorithm or geometry change.

`topfloor175/game.json` selects the actual visible floor, mesh `sponza_117`,
using a ray from above. Its 12-step probe recovers to **3.402 m** body clearance
with `recovering=false`, terrain lift 0. `topfloor175-posed/game.json` also saves
an exact posed body triangle, its exact nearest source triangle, previous posed
vertices and five linearly interpolated samples. These are bounded samples
between captures, not proof of a nonlinear sweep or global safety.

`entry175-final-b` archives its harness and observed collision module together
with source hashes, original entry/forward images, posed triangles and states.
`entry175-bounded-shutdown` also passes with normal browser closure. The final
harness bounds browser teardown and retains the eight-minute stale watchdog.
Observation-only source injection records witnesses; it does not alter solver
branches, iteration budgets, thresholds, inputs or camera behavior.

## Load and harness limitations, preserved

The first ordinary load succeeded but Puppeteer's entry locator timed out.
Later cold/software attempts hit the original coast fallback. These raw
attempts remain in `reproduce175*`; a failed warmup import and a failed harness
archive-path attempt also remain in command logs. The superseded unbatched
capture was stopped and its partial artifacts preserved.
The final `entry175-exact-batch` writes functional PASS and `teardown=closed`,
including the exact 12-tick assertion, but its Node process then lingers.
Its proven owned child PID 29719 was stopped with SIGTERM (terminal exit 143).
This is an unresolved harness-exit issue, not a clean suite-exit PASS; the
earlier bounded-shutdown run exits 0. Both outcomes remain in evidence.

Successful bounded fixtures explicitly prewarm the real coast assets and await
the real coast load **before software shader compilation** through standalone
main-module interception. This is disclosed fixture sequencing, **not cold-load
reliability**. The source still uses the original **5000 ms coast** and
**15000 ms Sponza** timeouts; the final harness asserts both. No gate is bypassed
or timeout extended. No source art/trial file was changed.

## Historical oracle reconciliation, not a baseline replacement

Before editing, both original tests and their hashes were copied to
`historical/`, and both raw failing runs were retained:

- Bounds: seam-vertex edit opens the sphere, old containment comparison fails.
- Trunk: the interleaved triangle is an open surface, old infinite-column
  containment comparison fails.

The pinned historical collision revisions remain unchanged. Every closed-solid
containment/projection/camera comparison remains exact against them. Pure
nearest-distance equality still runs for open geometry, including the changed
sphere and interleaved buffer. Known-open containment is independently false,
not copied from the old winding oracle. Added coherent closed-sphere position
and transform invalidation cases retain full historical projection equality.

Focused validation:

- Bounds **43,512** comparisons, trunk **420** comparisons pass.
- New analytic floor/roof/closed-box contract passes. Four intentional
  mutations (`open-volume`, `closed-disabled`, `stale-index`, `stale-position`)
  each exit 1. Same-buffer index/position version edits test closure caching.
- Existing shell support **12/12**, contact controller **4/4**, body envelope,
  terrain envelope (**1,483,488** samples / **51,600** swept samples, max
  correction 0.25) and collision index regressions pass.
- Existing trunk `local-stamp`, `stale-solid`, `stale-terrain` negative controls
  each exit 1. Original pre-closure shell-support baseline also exits 1.
- Production build passes, retaining its existing >500 kB chunk warning.
- Sixteen retained original PNGs independently pass binary 1600×900 dimension
  and SHA-256 checks (`evidence-verification.json`).

No all-pass, release-safety or CG award. All six natural instantaneous failures,
strictoutside7max1 / membrane / dense244 occlusion negatives remain OPEN.
The current exact 12-phase fold 0/0 and distinct historical 392/373 expected
FAIL are unchanged historical evidence, not rerun or conflated here.

## Reproduce on assigned port only

```sh
cd /Users/liu/Code/wingsoffire-cg-atriumcontact37-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5273 --strictPort
ORIGIN=http://127.0.0.1:5273 BATCH=1 node tools/atriumcontact37-game.mjs /absolute/new-evidence
# Expected full-game exit 1: ordinary landing does not settle.
ORIGIN=http://127.0.0.1:5273 SHORT=1 EMBED=1 TOP=1 BATCH=1 node tools/atriumcontact37-game.mjs /absolute/top-floor
node tools/atriumcontact37-contract.mjs
MUTATION=open-volume node tools/atriumcontact37-contract.mjs
# Expected mutation exit 1.
```

Only the owned 5273 listener may be stopped, after its actual child PID,
command and cwd are verified. Ports 5175/5178 and all prior assets/user work
are unrelated and must remain untouched.

At handoff, actual listener child PID **25095** (parent **25093**) was freshly
proven to have this worktree cwd and the exact 5273 Vite command, then stopped
with SIGTERM. A fresh listener query returned exit 1 with no listener rows.
Closure proof is `listener5273-closure-7b8531d.json`. No other port was targeted.
