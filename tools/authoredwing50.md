# Authoredwing50: one acquired-mesh rest-wing trial

Trusted worktree `cg/authoredwing50-20261101`, verified start
`10d28388ed0c189f79ff3d626f74394fe9d4b1b0`. No remote Git exists.
Source is intentionally uncommitted. Parent is sole integrator/publisher.

## What changed

The acquired **CC0 Cethiel / Drummyfish** mesh can be separated cleanly:
each complete folded wing lobe has 23 welded vertices and 41 author triangles.
Only one triangular shoulder attachment opening exists per side. One explicit
cap closes it, leaving 42 triangles, 63 edges, Euler characteristic 2,
consistent winding, no boundary or non-manifold edges.
No body faces are used. The original weighted mesh has 1,262 triangles.

`tools/authoredwing50-extract.py` is a deterministic offline XML extraction,
not a procedural wing generator. `public/authoredwing50/wings.json` retains
every source corner position, normal, UV, vertex ID, face ID and author weight.
It identifies each new cap and source mesh/texture SHA-256. Full acquisition
and licensing evidence remains unchanged in `public/dragon32-cethiel`.
There was no new download, install, agreement, account or spend.
Blender was not found on PATH or at the usual macOS application path.

Exact output SHA-256:
`d51353e707769d1d82864f877a1ed34acb62af9d50b1fb9a6b36a62a8c6f8e5b`.
Source mesh SHA-256:
`46c2f8f1092efd71c945d12873ca8eee905ae619c5bf27339e3c1b0289e73096`.
Texture SHA-256:
`f0489ade499eff7bf08c02b919ec45e28960a045a79d386d4aa1b28a2d802b13`.

Actual-game opt-in: **`?q=high&wingAsset=cethiel`**.
The DEV-only dynamic import is default OFF and removed from production.
Only extracted wing lobes are fitted to the original live shoulders, with
uniform scale 12 and author Z-up conversion. The warm original body is never
hidden or replaced. Original flight, controls, rig, anatomy and collision
source are byte-identical to the trusted base.

## Explicit limitations, not an acceptance

This is a **rest-only visual substitution**, not a retargeted authored flight
animation. At wingFold >= .96 it renders the actual authored folded lobes.
Below .96 it restores the exact original wing material instances and flight
geometry. The discrete handoff is visible in the ordered takeoff evidence.
There is no angle, finger, pleat, color or opacity tuning of the author mesh.
The author texture remains unchanged.

Only the original wing *material rendering* is suppressed during substitution.
All original meshes remain visible to collision traversal, with unchanged
triangles and padding. The added visuals are scene siblings and do **not**
have a complete imported-actor collision adapter. This is explicitly
**EXPERIMENTAL / NO SAFETY ACCEPTANCE**, both in state and the visible banner.
No collision clearance, aesthetic, GPU/FPS or CG acceptance is claimed.
Original strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.

Actual first-image inspection: the acquired wing is a bounded triangular
surface with authored thickness and texture, not exposed parallel hook digits.
However, its raised angular sails, dark coarse texture, pointed rear profile
and crude shoulder transition do not supply a compact flank-hugging fold.
The contrast with the warm smooth body is conspicuous. Reject as a finished
compact-fold/CG solution; retain only as reusable topology and an isolated trial.

## Reproduction and evidence

Only port **5301**:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5301 --strictPort
python3 tools/authoredwing50-extract.py
npm run build
node tools/authoredwing50-integrity.mjs /absolute/evidence/checks
ORIGIN=http://127.0.0.1:5301 node tools/authoredwing50-trial.mjs /absolute/evidence/paired
ORIGIN=http://127.0.0.1:5301 node tools/authoredwing50-lifecycle.mjs /absolute/evidence/lifecycle
ORIGIN=http://127.0.0.1:5301 node tools/authoredwing50-gates.mjs /absolute/evidence/exact12
```

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/authoredwing50`.
No collector-owned `result.md`, `progress.jsonl`, exit output or wrapper
`exit.json` was written. Primary/annotated1.0, ports5175/5178 and acquired
assets/user work are preserved.

The paired harness uses the existing combinedflow46 natural E landing
fixture with compact45/exact-limb support, not a pose-forced reference board.
It captures 20 original **1600×900** PNGs: rest and cumulative takeoff
14/120 (~.12), .35, .7, 1.2 seconds, each from side/back, original/candidate.
Each frozen state is rendered both ways, with matching body geometry,
root, controls, camera, lights and original collision triangles.
Final source also asserts non-wing material/shader identity and exact original
flight material identity when the authored rest mesh is not selected.
This same-state paired test is not independent candidate-trajectory safety.

The first terrain-only attempt failed to reach a natural rest. Its report is
retained in `first-trial`. The successful initial fixture batch is retained in
`paired-trial`; its source predates the final exact-original-material restore
guard, so it is not the final-source evidence. `final-paired` exercises the
final source and stronger material identity assertions.
The first reusable mesh existed at 04:52:31Z; the first actual candidate PNG
was created at **04:55:51.713963Z**, 321.714 seconds after verified start,
within eight minutes.

Browser checks use headless Chrome/SwiftShader, explicit fixed steps and the
existing release-file prewarm. No release-loader timeout or gate is weakened.
Each new browser harness has an eight-minute stale watchdog and 20-minute
bound. Teardown targets only its launched Chrome child.

Seven new actual-game lifecycle cases pass: missing mesh, invalid topology,
cancel during real image decoding, unchanged 15s timeout, removal, later
material-owner retention, and actual WebGL context loss.
The new integrity checks validate exact hashes, oriented closed topology,
original-source preservation and production exclusion.
The existing controller contact regression passes all four flat/slope
60/120Hz cases. Production build passes with the existing large-chunk warning.
`git diff --check` passes.
The unchanged exact12 phase/cut/assertion adapter also exits0 with the asset
trial loaded: all twelve original membrane-domain results are **0/0**, with
the exact mid fold `.8394292560660658`.

The pre-existing `contact9-bounds-regression.mjs` fails at its final
geometry/transform invalidation comparison (line63 calling line28).
Both that test and `src/world/collision.js` are byte-identical to the trusted
base, verified by the integrity report. It was not weakened or edited.
This unrelated red gate remains red, not an all-regressions-pass claim.
Exact12 checks query the original membrane domains, not the new imported
surfaces. Historical392/373 expectedFAIL and current0/0 are distinct; history
is preserved, not silently relabeled as a passing current test.

Final evidence validation PASS:20/20 hashes/dimensions and all source hashes
match. All eight takeoff original/candidate PNG pairs are byte-identical.
Actual inspection notes are retained in `image-inspection.md`.
The proven actual listener child65423 was stopped; separate port5301 and
PID closure checks both return no record. Work ended within12 minutes,
below the20-minute bound. All source changes remain uncommitted.
