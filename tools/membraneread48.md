# Membrane read 48, default-off geometric experiment

Trusted local continuation: `cg/membraneread48-20261101`, start
`7583ad8ded30c667baeabc92f7fe86ea14b31992`. No remote Git, acquisition,
dependency, production dragon/anatomy/main/world/collision or stance changes.
All source remains uncommitted. Parent alone integrates or publishes.

## One owner, actual cloth

`compactfold45.js` remains the single per-instance compact owner. Its existing
hand targets are unchanged. Optional `membraneFold` also owns each existing
fan's `update` method, without layering a second rig patch.

The actual fan grid has 1,122 vertices / 2,100 triangles per wing. The separate
arm grid has 286 vertices / 504 triangles. Both full grids and their indices,
colors, materials, visibility and two-sided rendering remain unchanged.

The new deformation reserves cross-panel pleat depth from the current pair
of rib arc lengths and their current separation. It displaces existing cloth
interiors toward the fan's inherited hinge halfspace, pinned exactly on every
rib and perimeter. It follows the inherited smooth fold interval and the
actual current hand. It does not pretend independently moving rods creates
a continuous folded sheet. The arm sheet is byte-exact against compact45.
This is a geometric cloth-reserve heuristic, not an isometric cloth solver
or an authored anatomical volume.

Pleat displacement never enters the inherited lag history. Disable restores
the original method descriptors; reposing restores exact original geometry.
Dispose is idempotent and preserves a subsequent method owner. Actual WebGL
context loss disables the same owner. Replacement of Sponza's collision
registration fails closed on restore, as before.

## Run, assigned port5297 only

```sh
cd /Users/liu/Code/wingsoffire-cg-membraneread48-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5297 --strictPort
```

Baseline:
`/src/assettrial/combinedflow46.html?q=high&contact=posed&advance=contact&exact=limb&fold=compact`

Candidate: append `&membrane=pleat`. Without the membrane flag, compact45 is
unchanged. Without the fold flag, this remains disabled. No production entry
imports the experiment.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/membraneread48`

```sh
O=/absolute/fresh/evidence
node tools/membraneread48-run.mjs trial "$O/paired-final"
node tools/membraneread48-run.mjs exact12 "$O/exact12-baseline"
node tools/membraneread48-run.mjs exact12 "$O/exact12-candidate" --candidate
node tools/membraneread48-run.mjs lifecycle "$O/lifecycle"
node tools/membraneread48-owner.mjs "$O/owner"
node tools/membraneread48-self.mjs "$O/self"
node tools/membraneread48-audit.mjs "$O/audit"
npm run build
node tools/membraneread48-integrity.mjs "$O"
```

The first original working-game PNG was saved at
`2026-11-01T03:55:58.590Z`, approximately 151.8 seconds after the wrapper start
derived from its read-only `watch.json`. No collector-owned result/progress/exit
file was written. Eight-minute browser watchdogs remain.

## Focused evidence and retained negatives

- Existing exact12 phase list, intersection calculation and assertions:
  original and candidate both zero fan/arm cuts across all twelve phases.
  Exact mid-unfold is still `0.8394292560660658`.
- Existing lifecycle/boundary checks pass. Independent owner checks retain
  identical finger joints, arm vertices, colors and indices. Pinned membrane
  error is exactly zero. Maximum coordinate displacement is 0.061182 m at
  exact mid-unfold and 0.238024 m at full fold; unfolded output is exact.
- Existing complete-cover / 30 mm padding / real-context audit passes 7/7.
  All 1,204 observed full 79,088-triangle poses clear the actual authored
  Sponza floor; minimum remains 0.015 m. No hidden mesh or shrunken envelope.
- New bounded same-sheet diagnostic retains genuine red counts: full fold
  `0/0`; diagnostic mid-unfold `48/93` for both compact baseline and candidate.
  No increase, but absolutely not a global nonintersection pass. Shared-vertex,
  coplanar, tube and body contacts are outside that diagnostic.
- Existing production build passes with its existing chunk-size warning.
  No broad suite, sustained benchmark or GPU/FPS test was run.
- Final matched-state, fixed-step, geometry/image integrity checks pass:
  24 final paired frames, 81 retained original PNGs overall, and 15 exact
  source snapshots. Protected production sources match the authorized base.

`paired-final/captures.json` contains terminal matched-state assertions and original
1600×900 side/back captures at nominal takeoff offsets 0, .12, .35, .7 and 1.2 seconds,
plus resting side/back views. Both modes use the same compact hand, exact limb
support, camera, controls, simulation time, head, lights and non-wing geometry.
Each capture includes all-visible geometry counts and floor clearance.
Final captures use explicit 120 Hz step counts 0/14/42/84/144. Thus .12 seconds
is explicitly quantized to 0.116667 seconds; the other offsets are exact within
floating-point tolerance. Per-frame actual takeoff offsets and actual membrane
position-buffer SHA256/bounds are recorded. The initial `paired/` set remains
untouched, along with `integrity-initial.json` and `capture-adapter-initial.mjs`:
its per-increment rounding accumulated offsets of 0/.125/.358333/.716667/1.225.
That transport correction did not change the candidate or any existing gate.
`integrity.json` and `source-snapshot/` preserve exact source and image hashes.

## Actual image inspection

The original full-size images were opened, not judged from gate counts.
`owner/first-working-frame.png` shows the original warm dragon flying inside
the loaded authored Sponza scene, with continuous extended membranes.
`paired/baseline-rest-side.png` is the rejected narrow dark rod bundle.
Its matched candidate has a wider continuous cream sling below those same
rods. In the matched back views, the baseline membrane is nearly edge-on;
the candidate exposes rounded pale lobes on either flank. These demonstrate
real cloth displacement, but the lobes look pouch-like and the side silhouette
remains a narrow ribbon rather than a convincingly integrated folded wing.
The curled paws and hovering-looking stance are unchanged, deliberately.
The audit three-quarter frame likewise shows a small cream sling, not an
authored folded-wing volume. No visual acceptance is awarded.
The initial and final .35-second side/back originals show that the added
surface becomes subtle while the same fingers still read as exposed rods. At .12 seconds, the
candidate exposes a visibly wider curved strip from the side and pale lobes
from behind. Thus this single candidate demonstrates continuous geometric
cloth ownership but does **not** resolve the parent's half-unfold visual reject.
No second candidate or cosmetic/material tuning was attempted.
Final .7/1.2-second side/back originals were also inspected: inherited broad
cream webs return as the wing opens. Both geometry hashes and PNG bytes are
identical between modes at those phases. The full-size corrected rest and
early-unfold originals confirm the same narrow-sling / pouch-like limitation.

The actual listener child40217 (parent40215) was proven by its command,
worktree cwd and exclusive port5297 ownership before SIGTERM. It is stopped;
port closure was verified. No other listener or collector/wrapper process
was stopped. Source remains uncommitted.

Historical 392/373 remains expected FAIL, distinct from current exact12 0/0.
Original strictoutside7max1 / membrane / dense244 occlusion negatives remain
OPEN. No threshold or historical gate was changed. Headless SwiftShader only.
No CG/release acceptance, native foreground, GPU or FPS claim.
