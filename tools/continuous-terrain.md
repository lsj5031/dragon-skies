# Continuous terrain study (terrain25)

Opt in only during development: `http://127.0.0.1:5247/?q=high&sceneAsset=continuous-terrain`.
Default OFF. One composition at `(-420,420)`, no modular ground, cliff
supports, pads, caps or platforms added. The kit23/kit24 trials and their
rejections stay intact. No forest clearing, camera solver or boundary tuning.

## Assets and terrain

Reuse the locally acquired original Kenney Nature Kit 2.1, CC0-1.0.
`public/asset-trial-kit23/PROVENANCE.json`, `License.txt` and the original
archive retain the source and license evidence. Archive SHA256:
`fa7974a0d342bfe63c38664ba9f8ec1a4aab8ea25f099bdc56870e33588c4d9d`.
All 329 original GLB hashes are verified, not just the selected four.
No acquisition, conversion, source recoloring or asset-byte changes.

Three original oaks, three rounded pines, eight largeD rocks and six largeA
rocks use uniform scale12 and yaw only. Their bases are raycast against the
actual rendered continuous terrain triangles, rather than fitted to an added
ground surface. Trees penetrate 0.2m; rocks penetrate 0.7m/0.3m. The retained
original rocks have broad moss-colored tops; they are not new support caps.

The isolated trial swaps only the existing terrain material for a matte,
flat-shaded olive `MeshStandardMaterial`. Terrain geometry, samples and
release forest buffers stay unchanged. It intentionally affects the whole
terrain, not a concealed texture boundary. No scan or procedural foliage is
hidden. Removal/context loss restores the exact original material and collision
index property identities, disposes owned resources once, and never disposes
the original material. Failure/cancellation before activation leave release
state untouched. Default and production output remain unchanged.

## Evidence and limits

Headless Chrome/SwiftShader only, original uncropped1600x900 PNGs. Seven
matched views per side: whole, close, orbit and four ordered live-game flight
states. Camera, simulation time, dragon pose/controls, lights and settled
environment state hashes must match. Equal state is not a pixel-determinism
claim, and flight frames are not all-times wing clearance proof.

The new focused tools are adapted from the retained kit24 harnesses:

```sh
node tools/continuous-terrain-trial.mjs /absolute/evidence/evidence
node tools/continuous-terrain-lifecycle.mjs /absolute/evidence/lifecycle
npm run build
node tools/collision-index-regression.mjs
node tools/contact-controller-regression.mjs
node tools/continuous-terrain-integrity.mjs /absolute/evidence
```

Run browsers serially on the assigned5247 server. They enforce an8min stale
watchdog and20min ceiling. Check exact original model triangle counts, every
nondegenerate rendered solid in shared collision, vertex contacts and actual
response, request abort, decode failure, timeout, cancellation, single-model
failure, repeated disposal, exact restoration and actual WebGL loss/restore.
A missing-collision mutation must be rejected. Integrity verifies license,
asset hashes, source/PNG hashes, protected main/annotated1.0 and byte-identical
production output against the prior kit24 manifest.

## Personally inspected critique, not acceptance

Wide: the separate modular platform is gone; trees and rocks sit directly on
one continuous slope. However the olive material flattens the whole island's
biomes and exposes faceting. The teal canopies and moss-topped brown rocks
still read as a stylized kit, not an integrated CG environment.
Close: original tree roots meet the slope but the rocks retain broad flat
tops, repetitive silhouettes and a palette discontinuity against the ground.
Orbit: the shore stays continuous without sandy gaps between pads, but the
bright water and simplified vegetation remain stylistically different.
Flight: all four matched states keep the dragon visible, but the small grove
and nearby release landmarks still form a mixed-style context. No composition
revision was made after inspection. This remains a rejected visual premise,
not CG acceptance; only the parent decides integration/acceptance.

## Preserved negatives

Strict outside7/max1 remains FAIL at zero tolerance. The original expanded
membrane failure remains open. CURRENT exact12phase fold0/0 is distinct from
historical392/373 expectedFAIL. Continuity21 dense244 retains original102
and glade54 membrane-blocked steps, worst124/124 and284/284, despite isolated
glade four0/0/0/0. No old gates were edited or these failures rerun/closed.
No GPU/FPS, sustained performance, realism or completion claim is made.

Originals, reports, hashes and handoff are under
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/terrain25`.
