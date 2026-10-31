# Nature Kit, terrain-supported scale study (kit24)

Opt in at `http://127.0.0.1:5245/?q=high&sceneAsset=nature-kit-adapted`.
Default OFF. The `nature-kit` selector, source and kit23 rejection are unchanged.
No release assets, material parameters, terrain, forest, camera or dragon code
are changed. The production build excludes both studies and all kit downloads.

## Source and permitted adaptation

The acquired Kenney Nature Kit 2.1 is CC0-1.0. Original ZIP, license and all
329 original GLBs remain in `public/asset-trial-kit23/`. No new acquisition,
dependency, conversion, asset editing or recoloring is involved.
The original acquisition provenance describes unscaled **asset bytes**;
kit24 explicitly applies uniform scale **12** to each scene instance, never
nonuniform distortion or edits to source vertex data/materials.
An oak is about 14.7m tall and a rounded pine about 16.4m, rather than
kit23's miniature 1.2–1.4m trees. The source's -0.05m root offset is accounted
for at placement. The archive SHA256 is
`fa7974a0d342bfe63c38664ba9f8ec1a4aab8ea25f099bdc56870e33588c4d9d`.

The naturally open sandy shoulder at `(-420,420)` has measured center height
14.656m; a 24m-wide sample spans 13.122–15.777m. The nearest original forest
instance is about 162m away. No new clearing occurs. Three 12m grass crowns
sit on original full cliff volumes, with bottoms below the sampled terrain.
Their independently sampled heights follow the slope. Eight rounded mossy
rocks and six low rocks interrupt the modular silhouette. Six trees flank
an open central approach; four have slightly buried natural-ground roots.
Only translation, yaw and the documented common uniform scale are adapted.

The first draft covered too much steep shoreline with repeated cliff blocks.
Its original images and source are retained under the kit24 evidence root.
One bounded composition revision moved to this gentler site and replaced the
continuous pad with a small rock-backed grove. No further composition tuning
is included. Personally inspected originals still show a strongly geometric,
teal/brown kit against tan release terrain. Improved scale/support does **not**
establish visual acceptance, realism or CG completion.

## Behavioral evidence

```sh
cd /Users/liu/Code/wingsoffire-cg-kit24-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5245 --strictPort
# Run browsers serially, not concurrently:
node tools/nature-kit-adapted-trial.mjs /absolute/output/evidence
node tools/nature-kit-adapted-lifecycle.mjs /absolute/output/lifecycle
node tools/nature-kit-adapted-trial.mjs /absolute/replay/evidence --replay
python3 tools/nature-kit-replay-diff.py /absolute/output/evidence /absolute/replay/evidence /absolute/output/replay-diff.json
npm run build
node tools/collision-index-regression.mjs
node tools/nature-kit-order-diagnostic.mjs /absolute/order-diagnostic
node tools/nature-kit-adapted-integrity.mjs /absolute/output
```

New focused tests retain original 1600x900 whole/close/orbit and four ordered
flight images on both sides, with matching camera/time/dragon/control/light
and settled environment state. Flight steps use the original fixed-step game,
not an alternate renderer. Every nondegenerate rendered kit triangle joins
the shared collision index: 2,478 source triangles, 2,472 indexed triangles,
the six source zero-area triangles omitted by its unchanged cutoff.
The test also samples actual mesh vertices and exercises collision response.
This is exact registration plus bounded contacts, not a full-wing flight
clearance or all-times collision guarantee.

Fetch abort, corrupt decode, timeout, cancellation during load, single-model
failure, removal, repeated disposal and actual WebGL context loss/restoration
are exercised. A deliberately missing collision registration is detected.
Optional loading waits for release collision assets first; owned clones share
source resources, which dispose once. Test browsers enforce an 8min stale
watchdog and 20min ceiling. All browsing is headless SwiftShader.
No GPU, display FPS, native GUI or sustained performance claim is made.

Concurrent test browsers reproduced the existing release coast's unmodified
5s timeout, giving fallback forest1653 instead of loaded forest1665. Strict
release-buffer equality rejected those runs; failed evidence is retained.
Serial validation does not relax the timer, replace fallback state or weaken
any assertion. The build retains its pre-existing chunk-size warning.

## Pixel replay and preserved negatives

Parent0338's kit23 replay is **not** deterministic at threshold0:
14/14 recorded states match, but only 8/14 original PNGs/pixels match.
The six failing candidate views have only 2–5 changed pixels each, on tree
edges, with maximum channel delta13–16. It is not a whole-tree lighting
change. The new strict comparator retains that FAIL without rounding,
masking, cropping or allowing a tolerance. The draw-order diagnostic tests
one plausible source without altering application assets or production order.
Equal recorded state alone must never be called pixel determinism.

Serial kit24 replay also remains **FAIL**, at the same zero tolerance:
14/14 states match but only 12/14 PNGs/pixels match. Candidate close has
one changed pixel (max delta7); orbit has two (max delta21). All other
originals are byte-identical. The comparator exits nonzero on this failure.
The diagnostic's forward/reverse opaque draw order reproduces **both**
historical whole-view five-pixel color vectors exactly, with settled HDRI,
unchanged geometry/materials and default-order restoration. This isolates an
order-sensitive tree-edge mechanism; the historical asynchronous material-ID
ordering itself was not recorded. No production ordering fix or tolerance
is introduced, and neither replay is promoted to a deterministic PASS.

All prior negatives remain: strict outside7/max1 FAIL at threshold0; original
expanded membrane failure; CURRENT exact12phase fold0/0 is distinct from
historical392/373 expectedFAIL. Continuity21 dense244 retains original102
and glade54 membrane-blocked steps, worst124/124 and284/284, even though the
four isolated glade states remain0/0/0/0. None is rerun or closed by this study.
Parent alone integrates/publishes and decides acceptance.
