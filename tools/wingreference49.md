# Wing reference 49: structural pivot, still visually rejected

Trusted local continuation on `cg/wingreference49-20261101`, verified cwd and
start `542510f83dbc110c55ea1f29a5f45984722a8f3a` before edits. No remote Git,
new acquisition, install, subagent, native GUI, configuration or publication.
Only assigned port **5299**. Source is deliberately uncommitted.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/wingreference49`.
Collector-owned result/progress/exit and wrapper-owned exit.json are untouched.
Primary/annotated1.0, ports5175/5178, original assets and user work are intact.

## Actual acquired reference, not another reference board

`reference-final/` contains four original 1600×900 actual-game side/back views:
current compact45 and the already acquired textured/skinned Cethiel/Drummyfish
CC0 dragon. Both views assert the exact same camera and simulation time.
The comparison uses the existing static author mesh, uniform nose-to-tail
normalization and original camera. It is not a flight retarget, collision test
of the imported dragon, or an assertion that its feet fit the current floor.
Only the imported-asset comparison hides the original while selected; the
fold candidate never hides geometry.

`reference.json` records the actual 1,262-triangle mesh, 32-joint skeleton,
344 vertices with nonzero wing-bone influence, posed wing bounds and every
joint's world position/parent. The actual wing hierarchy is
`base → wing_lower_L/R → wing_upper_L/R`. There are no independently rigged
five-finger chains in that asset. Its folded surface is already authored into
the weighted mesh; the two joints move that shape, not invent it.
Source files and exact CC0 provenance remain unchanged in
`public/dragon32-cethiel/`.

Constraints visible in the actual originals:

- The reference side wing has a finite triangular surface, a raised root/bend
  and a tapered aft edge, not five near-parallel aft rods.
- Behind, the two wings rise as bounded, narrow triangular planes beside the
  back. They are not rounded interior pouches hanging below fixed ribs.
- Joint placement, rib directions, ordered silhouette boundaries and sheet
  attachment must be designed together. Interior displacement alone cannot
  change an incorrectly constrained boundary.
- The authored two-joint skin does not supply a one-to-one mapping to our five
  fingers, arm/fan material domains, anatomical lengths or flight controls.
  Copying its appearance is not solved by these measurements.

The low-poly imported dragon is a structural reference only, never CG accepted.
No repeated web acquisition, board exercise, shader, color or opacity tweak.

## One explicit, reversible candidate

Baseline actual-game URL:
`/src/assettrial/combinedflow46.html?q=high&contact=posed&advance=contact&exact=limb&fold=compact`

Candidate: append **`&wing=reference`**. Archived `&membrane=pleat` is unchanged
and default OFF. Selecting both candidates explicitly rejects the conflict.
No fold flag still means no fold trial. Production does not import this entry.

`compactfold45.js` remains the sole per-instance rig owner. Its optional
reference pose moves the existing elbow, arm leading-edge samples and all five
finger chains together. The unchanged membrane solver then builds the complete
fan from those new boundary ribs. It does not inflate cloth interiors.
Wrist/flank hinge and opposite arm/fan material halfspaces remain. All original
indices, triangles, colors, materials, visibility and collision padding remain.
The inherited smooth .70–.96 fold interval controls the trial; unfolded output
is byte-exact. This is a finite tapered-sail target experiment, not a cloth
solver, an authored retarget or a proof of preserved anatomical bone lengths.

Disable and reposing restore exact geometry and inherited method ownership.
Dispose is idempotent, preserves a later owner and refuses conflicts.
Actual WebGL loss disables the same owner; collision registry replacement
fails closed on restore. No second membrane-update owner is installed.

## Focused validation and complete capture obligation

The existing exact12 phase list, cuts and thresholds are unchanged:
current baseline/candidate **0/0**, exact mid fold `.8394292560660658`.
Independent historical source replay retains the expected **FAIL 392/373**.
An expected-failure wrapper verifies that red assertion, not a timeout.

Existing lifecycle/boundary checks pass. New near/far geometry checks cover
all indices, finite coordinates, paint/material/visibility preservation,
exact disabled restoration, unfolded identity, instance ownership and conflict.
Existing complete-cover/30 mm padding/actual-context audit passes **7/7**.
All **1,204** observed full **79,088**-triangle poses clear the actual Sponza
floor, minimum **0.015 m**. No hidden mesh or reduced collision envelope.

The unchanged same-sheet interior-piercing diagnostic remains red at mid:
compact **48/93**, candidate **29/85**; full fold both **0/0**.
It excludes shared-vertex/coplanar/tube/body contacts. Lower counts do not close
the original membrane negative or establish global nonintersection.
Original **strictoutside7max1 / membrane / dense244 occlusion negatives remain OPEN**.

Paired evidence is split into four bounded browser batches, not one long
24-frame session. Early batches capture rest, takeoff0, 14/120 and 42/120;
late batches capture 84/120 and 144/120, after replaying the same preceding
steps. Both side/back views yield the full **24-frame** obligation.
Nominal .12s is explicitly 14/120s; .35/.7/1.2 are exact at fixed120Hz.
The aggregate integrity tool requires every original, byte hash, 1600×900
dimensions, matched time/root/controls/camera/head/lights/non-wing geometry,
full visible triangle floor witness and terminal batch completion.
Individual batch PASS is not a claim that this aggregate passed.
Final aggregate **PASS: 24/24 originals**, all matched-state/fixed-step/floor
assertions and **18 source snapshots**. All four capture batches exited0.

First candidate original was saved **290.127s** after wrapper start, below8min.
First attempt `reference/` exposed a fixture-readiness race and failed camera
matching; its images/report remain. `reference-final/` waits for the exact
trial and authored scene readiness and passes. Initial adapter runs failed
Node data-URL module resolution before any capture; they remain in evidence.
Initial historical replay did not reach all phases and remains incomplete;
`historical-v2/` completes the real expected-failure sequence. None is silently
counted as a successful run. Eight-minute browser watchdogs remain.

Production build passes with the existing large-chunk warning. Protected
production dragon/anatomy/controller/main/world/collision, dependencies and
assets match the authorized base exactly. No broad suite, native foreground,
GPU/FPS or sustained-performance claim.

## Actual inspection: retain rejection

The reference side/back and candidate rest/early-unfold original images were
opened. Candidate side view now has a visible connected tapered cream fan,
rather than the baseline's narrow parallel strips. It is a boundary/rig change,
not a pleat-amplitude change. However, it reads as a miniature partially open
wing along the flank, not an authored closed folded wing. The rear still shows
separated hooked digits and hanging membrane planes. It does not reproduce
the reference's raised compact triangular fold. Stance/paws are unchanged.

No CG self-award, release acceptance or claim that the visual reject is solved.
One candidate only; do not continue with cosmetic tuning.

All 24 final originals were opened, including both .35-second views. At .35s,
the fan is already collapsing toward the inherited rod-led appearance; the
separate exposed digits remain a rejection. At .7/1.2s, the broad inherited
open wings return. Those four late images are byte-identical between modes.
The takeoff0/.12s originals retain the same miniature-open-fan / hooked-digit
limitation as rest. No later cosmetic candidate was tried.

Listener child **50792**, parent50790, was proven by command, exact worktree
cwd and exclusive port5299 ownership before SIGTERM. Only that child was
signalled. Closure was independently verified by connection refusal
(`ECONNREFUSED`, macOS61). No listener on5175/5178 was touched.

## Reproduce, local port5299 only

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5299 --strictPort
node tools/wingreference49-reference.mjs /absolute/fresh/reference-final
MODE=baseline GROUP=early node tools/wingreference49-run.mjs trial /absolute/fresh/baseline-early
MODE=baseline GROUP=late node tools/wingreference49-run.mjs trial /absolute/fresh/baseline-late
MODE=candidate GROUP=early node tools/wingreference49-run.mjs trial /absolute/fresh/candidate-early-v2
MODE=candidate GROUP=late node tools/wingreference49-run.mjs trial /absolute/fresh/candidate-late
node tools/wingreference49-run.mjs exact12 /absolute/fresh/exact12-baseline
node tools/wingreference49-run.mjs exact12 /absolute/fresh/exact12-candidate --candidate
node tools/wingreference49-run.mjs lifecycle /absolute/fresh/lifecycle-v2
node tools/wingreference49-run.mjs audit /absolute/fresh/audit
node tools/wingreference49-history.mjs /absolute/fresh/historical-v2
node tools/wingreference49-geometry.mjs /absolute/fresh/geometry
node tools/wingreference49-self.mjs /absolute/fresh/self
npm run build
```

The integrity tool takes the assigned run root containing its existing
read-only `active.json` start record. It writes only its own integrity report
and source snapshots. Parent alone integrates or publishes.
