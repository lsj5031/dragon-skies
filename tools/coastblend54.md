# Coastblend54, bounded actual-game coast transition

## Premise and scope

One complete high-detail scan assigned to smooth low-detail sand did not make
a coherent world. This variant **removes that isolated slab assignment** while
enabled. It substitutes a staggered, tapered belt of 18 complete local boulder
sources and a continuous mineral-to-sand material on the actual terrain.
The complete warmcoast53 scene remains intact as the exact-state before view.
No asset files, native source vertices, UVs, flight, stance, collision factory,
camera, dragon core, terrain geometry or forest instances were edited.

Verified before edits: worktree
`/Users/liu/Code/wingsoffire-cg-coastblend54-20261101`, branch
`cg/coastblend54-20261101`, authorized local base
`45965177c756b4a5039e17d523f63ea3e72b059e`. No remote Git exists or was fetched.
Only port5309 was used. Primary/annotated1.0, ports5175/5178, assets and the
pre-existing node_modules symlink are preserved. No agents, messages, research,
downloads, installation, login, spend, configuration, scheduling, publication
or native GUI were used. Parent alone integrates/publishes. Collector-owned
result/progress/exit files and wrapper-owned exit.json were not written.

## Run

```sh
cd /Users/liu/Code/wingsoffire-cg-coastblend54-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5309 --strictPort
```

Open `http://127.0.0.1:5309/?q=high&sceneAsset=coastblend54`.
The entry button uses the existing real-flight teleport/input hooks.
No query means no variant. Do not combine imported-dragon selectors.
The new insertion first awaits the release collision/assets readiness, avoiding
competition between optional scan decode and the unchanged five-second release
boulder load gate. The production build excludes this insertion and study.

## Ownership and exact arrangement

- One borrowed native boulder geometry, one borrowed material and its three
  source textures, shared by 18 complete source clones. They are never disposed
  by this variant.
- One owned terrain material and three owned repeating texture wrappers.
  Images are shared, not downloaded, modified or repainted.
- One retained before-only coast scan and finite lighting owner, through the
  unchanged warmcoast53 facility. The warm hero and water/light settings remain.
- Zero owned terrain geometry, forest instances or hero/flight/core changes.

Asset: **Poly Haven Namaqualand Boulder 02**, Greg Zaal / Rico Cilliers,
CC0-1.0, https://polyhaven.com/a/namaqualand_boulder_02 .
Exact URLs, sizes, hashes and redistribution terms remain in
`src/world/assets/namaqualand_boulder_02/PROVENANCE.json`.
Each complete source has 53,437 vertices and 97,964 triangles.
The enabled belt registers exactly **1,763,352 source triangles** and removes
the isolated scan's **1,260,423**, a net **502,929** relative to the warm before.
This is not a performance or LOD claim.

The literal `[x,z,uniformScale,yawRadians]` descriptors and measured baseY are
in `coastblend54.js` and evidence `loaded.placements`. All world matrices are
recorded in evidence `registration`. Placement samples actual terrain under
each footprint and buries the complete open source rim by
`baseY = minimum terrain height - 0.046 * scale - 0.18`.
No vertices are flattened, no collision proxy or floor is added.

The terrain material uses the licensed boulder's diffuse, normal and packed
roughness channels at a 1.8 m world tile. A continuous segment from
(-403,423) to (-394,479), with a 3–16 m smooth edge, carries mineral detail
between actual rocks and fades to retained sand. The acquired packed texture
breaks the edge slightly. This is surface material, not projected silhouette,
displacement, a decal, painted shadow or a second ground mesh.

Visibility, material assignment and exact collision descriptors toggle together.
Enabling excludes the whole old scan from both rendering and collision.
Disabling restores its exact before index. Disposal, removal and context loss
restore the original release index, terrain material, renderer and water.
Resources owned by the release coast remain alive.

## Evidence and validation

Root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/coastblend54`.
Authoritative current-source set: `evidence/warmcache/`.
Eight original uncropped 1600x900 actual-game PNGs form four same-state pairs:
whole flight hero, wider coast, ground, and landing negative.
Camera/root/quaternion/control/body hashes, time, PNG hashes, source hashes and
collision counts are recorded. These are actual game frames, not a studio.
The ground view is environmental evidence, not an assertion of paw contact.

```sh
node tools/coastblend54-trial.mjs /absolute/new-evidence
node tools/coastblend54-lifecycle.mjs /absolute/new-lifecycle
npm run build
node tools/coastblend54-integrity.mjs /absolute/completed-evidence
node tools/contact-controller-regression.mjs
node tools/shellsupport36-regression.mjs
node tools/atriumlight37-regression.mjs
git diff --check
```

The new trial checks exact state parity, all native source registrations with
missing-registration negatives, old scan removal with an independent sampled
negative, unchanged entire terrain/forest hashes and normal disposal.
The lifecycle test covers actual HTTP abort, cancellation during loading and
real WebGL loss/restoration. Borrowed resources must receive zero disposals;
the four owned material/texture wrappers and real shadow target dispose once.
Final lifecycle evidence is `evidence/lifecycle-verified/`.

Final infrastructure result: trial PASS (seven explicit checks), lifecycle
3/3 PASS, integrity PASS for eight original PNGs and all ten asset files.
All eight originals were opened and inspected. Integrity confirms **954
pre-existing tracked files unchanged**, with only the eight-line dev insertion
in main changed. Five new study/tool/document files are the implementation.

Existing tests: four contact-controller cases, twelve open-shell cases and
three finite-light ownership cases passed. Production build passed with its
existing large-chunk warning. These are infrastructure checks, not art,
landing-contact or whole-game safety acceptance.

Retained attempts: `evidence/` initially added rocks around the old scan plus
a broad mineral patch. Actual image inspection rejected the remaining slab
and coarse repetition. `evidence/final/` records the first slab-free 12-source
arrangement with a poor hero angle. These are historical iterations, not
current-source proof. `verified/` retains a capture harness readiness failure:
RAF was intentionally paused, so RAF-based polling never rechecked readiness.
The harness now polls readiness at 100 ms, as the existing game-ready helper
does; no acceptance gate changed. `current/` and `settled/` retain unchanged
five-second release boulder-load failures. Ordered readiness prevents optional
scan work from starting before release readiness, but **does not fix cold-load
reliability**. The final harness records two actual default-page preflights,
then requires the real licensed release source to be loaded before capture.
This is warm-cache evidence, not a cold-load pass or a timeout override.

### Inspected critique

The whole flight pair retains the warm dragon at identical pose and camera.
The after view gives it a readable coastal rock belt behind the body rather
than an isolated slab at the bottom of the frame. The wide coast pair shows
the full tapered line and continuous ground detail; the hero is deliberately
smaller there. The ground pair exposes the former slab edge in before and
replaces it with native boulders, small outliers and a soft mineral/sand edge.
These originals were opened and inspected, not scored by a pixel heuristic.

This is a local coherence improvement, **not final art acceptance**. The belt
still reveals a repeated source family, the world is sparsely detailed,
and the pre-existing faceted boulder at left, distant spires, castle and
forest remain a different detail family. The normal gameplay camera was not
rewritten. The ground pair deliberately contains no planted hero, rather than
pretending the still-open contact problem has been solved.

`evidence/artifact-timing.json` records the first original after PNG at
168.06 seconds and the first slab-free coast PNG at 276.40 seconds after
wrapper start, both within eight minutes. These retained iterations are not
current-source or aesthetic acceptance.

## Open gates

The previously observed perched feet **2.1709–2.1835 m above the old scan**
remain an explicit historical negative. The old scan is absent in the new
enabled scene; current evidence separately measures rays against actual
terrain and the enabled boulders, while retaining old-scan reference gaps.
No contact threshold was relaxed and no contact fix is claimed.
The current actual-terrain gaps are **0.09033749, 0.09033749, 0.07368679,
0.07368680 m**, still failing the unchanged 0–0.03 m band. The same-state
landing-before image restores the old scan underneath this new trajectory's
lower pose, producing old-scan reference penetration of 0.226–0.406 m.
It is a counterfactual geometry comparison, **not a replay or correction of
the historical warmcoast landing**. The folded-wing clutter remains visible
and unchanged in both landing images.

Current exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL.
Neither was rerun or closed. Original strictoutside7/max1, membrane and
dense244 occlusion negatives remain **OPEN**, as do cold-load reliability,
forest detail-family mismatch, final visual acceptance and complete
playable-camera evaluation.
Headless Chrome / SwiftShader only. No native GPU/FPS or CG self-award.

Shutdown: actual listener child PID22229, parent22227, was proven by process,
cwd and port5309 ownership before SIGTERM. Port5309 closure was verified.
`evidence/listener-proof.json` retains that proof. No other listener was stopped.
