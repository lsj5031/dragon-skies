# Coastfamily55: acquired-source coastal groups, DEV only

## Boundary and ownership

Verified before edits: trusted local worktree
`/Users/liu/Code/wingsoffire-cg-coastfamily55-20261101`, branch
`cg/coastfamily55-20261101`, start SHA
`830273174ee76a783fd40ca1b913e556d4c030ce`. Local continuation replaces remote
Git. The parent 20:38 critique and `coastblend54.md` were read. This is a
reversible arrangement trial, not a CG award, landing fix or release change.

The inventory was counted in the real scene before implementation:

- 100 faceted decorative outcrop instances, sharing one geometry/material.
  Instances 98 (near the sample) and 87 (farther inland) are selected.
  **These outcrops had no release collision registration.** There is no old
  decorative collider to retire. The other 98 matrices/colors remain exact.
- One release Namaqualand boulder source geometry/material and three textures,
  already shared by three release placements.
- One warmcoast-owned complete coastal scan, one material and three textures.
  The warm facility retains ownership, including its finite light/shadow.
- The enabled arrangement borrows these two complete native scan geometries.
  It owns one replacement InstancedMesh's instance buffers. It does not own
  the release geometries, materials, textures, terrain or forest.

The before view retains warmcoast53, including its original complete scan.
The after view excludes that old scan assignment from rendering **and** the
collision index. It also hides the original decorative batch and substitutes
an exact 98-instance retained batch, excluding only 87/98. Two smaller
complete coast scans and six complete boulder sources form asymmetric groups
with open sand between them. No mineral stripe, new terrain material,
shader/color adjustment, custom rock geometry, proxy floor or hero edit.

Each instance selects its actual full source geometry. Collision registration
uses the same complete meshes and exact world matrices as rendering.
The two source geometries contain 648,187/53,437 vertices and
1,260,423/97,964 triangles respectively. The active arrangement registers
3,108,630 source triangles, replacing 1,260,423 before-only triangles.
This is not a resource saving or performance claim.

All source position/normal/UV/index arrays remain native. Rigid transforms
align the sources to the measured local sand slope. Scan seams are welded
only in an analysis map at 10 micrometers, never in the rendered geometry.
The actual open native rim vertices determine vertical placement, rather
than bounding-box ocean corners. Coast/boulder rim burial is 0.44/0.08 m.
The unchanged zero-above-terrain rim check includes a raised-0.5-m negative.
Literal descriptors, quaternions, base heights, rim counts and full matrices
are retained in the evidence.

## Provenance

Both sources were already acquired locally under CC0-1.0:

- **Namaqualand Boulder 02**, Greg Zaal / Rico Cilliers,
  https://polyhaven.com/a/namaqualand_boulder_02 .
  `src/world/assets/namaqualand_boulder_02/PROVENANCE.json`
- **Coast Rocks 02**, Rob Tuytel / Rico Cilliers,
  https://polyhaven.com/a/coast_rocks_02 .
  `public/asset-trial-env1/PROVENANCE.json`

These provenance files retain complete download URLs, bytes, hashes and
redistribution terms. No native asset file was edited. No new download,
hotlink, agreement acceptance, login or purchase was needed. Only Tinyfish
CLI help was inspected; no Tinyfish agent/browser command was used.

## Reproduce and verify

```sh
cd /Users/liu/Code/wingsoffire-cg-coastfamily55-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5311 --strictPort
# Open http://127.0.0.1:5311/?q=high&sceneAsset=coastfamily55
node tools/coastfamily55-trial.mjs /absolute/new-evidence
node tools/coastfamily55-lifecycle.mjs /absolute/new-lifecycle
npm run build
node tools/coastfamily55-integrity.mjs /absolute/completed-evidence
node tools/contact-controller-regression.mjs
node tools/shellsupport36-regression.mjs
node tools/atriumlight37-regression.mjs
git diff --check
```

No query imports this module. The eight-line DEV main insertion awaits release
asset readiness. The existing five-second release loader is unchanged.
The build/integrity check requires the sample and scan to be production-excluded.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/coastfamily55/evidence`.
`verified/` is the final-source capture target. Eight original uncropped
1600x900 actual-game PNGs form whole-flight, wide-coast, ground and landing
negative pairs. Camera/root/quaternion/body/control/time state and PNG/source
hashes accompany the originals. Ground views are environment views, not
planted-hero evidence. The before is warmcoast53, not a reconstructed
coastblend54 image.

New checks cover complete source identity and full authored array hashes,
exact per-instance retention, source registration with missing-index negative,
old-scan removal, exact before-index restoration, unchanged terrain/forest,
and disposal. The lifecycle test covers actual HTTP abort, loading cancellation, group removal,
real WebGL loss/restoration, exact release-index restoration and ownership:
seven release resources must dispose zero times, five warm-owned resources
once, owned instance buffers once and the finite shadow target once.
Integrity verifies all ten asset files against original provenance and full
browser geometry arrays against the native glTF binary slices.

Final-source `verified/` behavior result: PASS, nine explicit checks, eight
originals, zero page errors. Integrity PASS verifies eight PNGs, all ten native
asset files, complete authored position/normal/UV/index arrays, production
exclusion and 959 pre-existing tracked files unchanged. The only pre-existing
file edit is the isolated main insertion.
Existing contact-controller (four cases), open-shell (twelve cases) and finite
lighting ownership (three cases) checks passed. Production build passed with
the existing large-chunk warning. Syntax and whitespace checks passed.
Final-source `lifecycle-current/`: all four cases PASS, zero page errors,
all eight exact restoration predicates true. Removal and real context loss
each dispose the five warm-owned resources, one instance buffer owner and one
shadow target once, while all seven release-borrowed resources remain alive.

Historical iterations remain visible in evidence. `first/` passed the inherited
behavior checks but visual inspection rejected its mostly buried detail.
`tangent/` passed those checks but inspection rejected exposed cutout/slab
edges. `lifecycle-first/` failed an incorrect test ownership assumption:
warm-owned scan resources correctly dispose once, not zero times. The revised
test distinguishes actual owners instead of relaxing disposal requirements.
`rim-settled/` and `current/` retain unchanged 5-second release load timeouts,
not passes. `final/` passed the earlier 0.08-m coast-rim iteration; its
remaining visible scan-ground patch motivated the final 0.44-m coast burial.
No loader gate was weakened. These are warm-cache captures, not cold-load proof.

### Actual image inspection

The current whole-flight original was opened, not judged by a pixel score.
The old left faceted outcrop and the road-like 18-copy arrangement no longer
own the sample. Larger separated natural groups frame the unchanged warm hero.
The final deeper coast placement removes the exposed triangular scan-ground
patch seen in the tangent and first rim iterations; only small native scan
accents emerge between the main boulders. The sand is genuinely bare, not a
new texture stripe. This is a substantial arrangement change, not an asserted
detail-family or CG pass. The repeated boulder silhouette is still recognizable,
the second source contributes mostly small accents, and distant spires/forest,
plain sand, shoreline and lighting remain visually limited.
The current wide and ground pairs were also opened. They show the former
slab footprint cleared, the left decorative boulder replaced by a complete
native group, and separated rear groups rather than a continuous belt.
The ground view exposes the unchanged distant faceted spires and castle.
No planted dragon is present in that environment-only view.
Both current landing-negative originals were opened as well. The after image
visibly retains the unsupported feet and folded-wing clutter. Its measured
four gaps are 0.09033749, 0.09033749, 0.07368679 and 0.07368680 m, still FAIL
against 0–0.03 m. The same-pose before scan intersects this lower trajectory
by 0.226–0.406 m. This is a counterfactual geometry comparison, not a replay
or correction of the historical warmcoast landing. All eight current originals
were actually opened and inspected.

The first actual after PNG was saved 172.61 seconds after wrapper start,
inside the eight-minute artifact deadline. It is an inspected historical
iteration, not final-source or visual acceptance evidence.

## Open acceptance

The original 73.7–90.3 mm foot-contact failure against the unchanged 0–30 mm
band remains OPEN. Current contact measurements are separately recorded; no
flight, camera, collision factory, stance, dragon or core code was modified.
No false planted hero is supplied. Current exact12-phase fold0/0 remains
distinct from historical392/373 expectedFAIL; neither was rerun or closed.
Original strictoutside7/max1, membrane and dense244 occlusion negatives remain
OPEN, as do forest/spire fidelity mismatch, cold loading, full playable-camera
evaluation, whole-game safety, foreground performance and release acceptance.

Headless Chrome/SwiftShader only, with no native GPU/FPS claim.
Primary/annotated1.0, ports5175/5178, all assets, user work and node_modules are
preserved. No agents, messages, remote Git, publication, configuration,
scheduling, installation, spend or native GUI. The parent alone integrates or
publishes. Collector result/progress/exit files and wrapper exit.json were not
written by this implementation.

Shutdown: listener child PID37234, parent37232, was re-proven by exact command,
worktree cwd and port5311 ownership before SIGTERM. Port5311 closure was
verified (no listener; lsof exit1). The managed listener wrapper exited143 as
expected from deliberate shutdown. No other listener was stopped.
`evidence/listener-proof.json` retains the proof.
