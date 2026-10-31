# Wingasset34: asset-fitness reset, local comparison board

## Outcome and scope

No suitable richer, freely downloadable winged flight replacement qualified
within the bounded three-source search. **Acquisition premise stopped.**
The fallback is a real local browser board of the three existing options:
original, Cethiel and Stanford. It is not a gameplay improvement, quality award
or recommendation to use the research-restricted Stanford sculpture.

Trusted checkout verified before edits:
`/Users/liu/Code/wingsoffire-cg-wingasset34-20261101`,
`cg/wingasset34-20261101`,
`d3d666b3a50138b02594c087b36b46de69797a11`.
Authorized local base replaces remote Git; no remote exists or was used.
One writer; existing `node_modules` symlink and every prior asset preserved.
No world, camera, collision, lighting, controller, anatomy, shader, dependency
or main-entry changes. No login, gated acceptance, install, spend, native GUI,
publication, scheduler/config-file changes, recursive agents or messages.

## Use

Start only the assigned local port **5266** from this worktree:

```sh
node --input-type=module -e 'import {createServer} from "vite"; const s=await createServer({root:process.cwd(),cacheDir:"/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/wingasset34/vite-cache",server:{host:"127.0.0.1",port:5266,strictPort:true}});await s.listen();s.printUrls();'
```

Open <http://127.0.0.1:5266/src/assettrial/wingasset34.html>.
The isolated runtime cache avoids the shared `node_modules` Vite cache.
No persistent repository/system configuration file is created or changed.
The server is stopped at handoff; restart explicitly for review.

Shared native select, previous and next buttons switch all three cards to the
same whole, head or five ordered orbit views. Images use `object-fit: contain`,
not crop, recoloring, compositing or upscaling. Each original is **1600×900**.
Expandable records include camera, lights, fog, renderer, controls, original
body-geometry hash, root transform, collision count, trial inventory, image
bytes/hash and protected source hashes. Source/credit/license links are live
local records or official public pages. The board itself requests only local
images/JSON, not models, outside services or live embedded viewers.

`public/wingasset34/PROVENANCE.json` and all 21 originals accompany the board.
The game never imports it. Existing production build excludes the entire board
and images, as it already excludes the Cethiel and sculpture trials.

## Read-first evidence and exactly three candidates

Read `HANDOFF.md`, `tools/dragon32.md`, `tools/dragon33.md`,
`tools/acquire30.md`, both prior `B/asset-dragon{1,2}/candidate-board.json`
and the archived Lasqueti refresh before selecting research candidates.
Do not revive blocked Sketchfab, NC alternate editions, insect/material demos
or Stanford as eligible flight assets.

Research used **Tinyfish search/fetch CLI only**, never its agent/browser
commands. Its version notice was retained, not followed by an install.
Search responses, exact official fetch responses and one permitted author
preview are retained under:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/wingasset34`.

1. **MattBas, Simple 3D Dragon Model**:
   <https://opengameart.org/content/simple-3d-dragon-model>.
   Official author page confirms CC-BY-SA-4.0, GLB + texture tarball and
   Flying/Walking/Idle/Running. Exact anonymous archive:
   <https://opengameart.org/sites/default/files/dragon.tar_1.gz>.
   Prior actual inventory is 2,698 triangles, 65 bones and a **16×16** atlas.
   The existing tested alternative is concrete and free, but not the requested
   richer close-up asset. No reacquisition. Share-alike applies to adaptations
   of the asset, not automatically the entire independent game.

2. **OpenDungeons Dragon / maintained OpenDungeonsPlus fork**:
   <https://github.com/tomluchowski/OpenDungeonsPlus>.
   Upstream says it is effectively archived and points to this active fork.
   The fork's actual model directory lists `Dragon.mesh` and `Dragon.skeleton`.
   Its **per-file CREDITS**, not code license, identifies `Dragon.*` as
   Andrew Buck / Skorpio, CC-BY-SA-3.0 / GPLv3+:
   <https://raw.githubusercontent.com/tomluchowski/OpenDungeonsPlus/shaders-improvement/CREDITS>.
   The `Dragon{,Normal}.png` row has no explicit author/license entry.
   Texture rights/completeness, wing anatomy, skeleton/clip inventory and OGRE
   conversion are unverified. No eligible ready browser bundle established,
   no game archive or art download, no claim that GPL code licenses the art.

3. **Guillaume “GuieA_7” Englert, Dragon (3D)**:
   <https://opengameart.org/content/dragon-3d>.
   Official CC-BY-SA-4.0 author page, anonymous `dragon.zip`, Blender 2.76,
   2,250 triangles and 1024×512 PNG/XCF (author counts, not locally tested).
   Listed actions are walk, two attacks, three idles, sleep and die; no flight
   action is listed. The official 512² preview was downloaded and actually
   inspected: squat upright body, large angular muzzle and very small wings.
   It does not establish the required broad flight anatomy or richer coherent
   replacement, so no model archive was acquired or falsely inventoried.
   Preview: <https://opengameart.org/sites/default/files/dragon_0.jpg>,
   23,880 bytes, SHA-256
   `771ec71e3ba19de90347bf8d3b2885821be96e0994d97f951b134566395fcf0b`.
   This is the only new binary acquisition, research evidence outside the
   repository. No restricted or unrelated creature download.

No model-file hash is invented for a model that was not acquired.
Existing exact Cethiel/Stanford hashes and license texts remain at their
original local paths and are linked by the board.

## Verification

New checks:

```sh
node tools/wingasset34-checks.mjs /absolute/evidence/output
# UI-only changes reuse already verified originals, without rerunning the game:
node tools/wingasset34-checks.mjs /absolute/evidence/ui --board-only
npm run build
node tools/wingasset34-integrity.mjs
```

The browser harness has an 8-minute stale / 20-minute total watchdog and owns
only its launched headless browser. Cleanup is in `finally` with a bounded
close guard. It explicitly prewarms unchanged release files and requires the
existing **five-second coast gate** to load. This is not cold-load reliability.
It captures originals and both candidates in the same paused real game scene,
asserts exact camera/light/control/root/geometry/collision equality for each
view, and checks both repeated trial disposals restore the original.
Stanford uses the existing explicitly labeled opaque diagnostic, not invented
authored skin. Cethiel uses actual authored idle, not renamed flight.

The first run retained seven original PNGs, then failed on a stale Vite
optimized ColladaLoader response (local diagnostic returned HTTP504).
No gate was weakened. An isolated runtime cache addresses that interference;
the failed `verified/` output and log remain in evidence.

`isolated/` saved all **21** originals and passed all **20** game/load/matching/
disposal assertions plus three board reload checks. It then failed an incorrect
test assumption that macOS select ArrowDown alone commits a value. The test now
uses actual native-button Enter activation to select the shared head view.
The subsequent `final/` fresh-capture attempt correctly **failed the unchanged
5s release coast gate**, despite explicit warming. No partial/fallback images
from that attempt replace the loaded `isolated/` captures. This pre-existing
availability failure remains unresolved; no complete fresh-harness pass claim.

`board-final/` UI-only command **exits0, 12/12 checks**, zero uncaught browser
errors. It first rehashes every retained loaded capture, then checks three
reloads, keyboard activation, previous/next, native select, explicit rights and
flight gaps, real provenance disclosure, local-only requests and 390px layout.
It saves three original 1600×900 board PNGs. The new integrity command exits0
for all **21** original images and exact matching states. Existing
`dragon32-integrity.mjs`, `dragon33-integrity.mjs`, the four existing controller
contact cases, JS syntax checks, whitespace check and production build exit0.
The new tests are the two `wingasset34-*.mjs` files; the other checks existed.

Actually opened and inspected the original and candidate whole/head views,
ordered final orbit views and whole/head/orbit board captures. The original
retains broad warm membranes and its visible neck transition. Cethiel is dark,
angular, small-winged and upright in a ground pose; the shared head view cuts
off its skull. Stanford is visibly wingless, smoothly shaded, static and
badly cropped in the same head framing. The board does not auto-frame away
these failures. Its rights/rig/quality gaps remain visible beside the images.
Ordered views are camera orbits, not claimed flight-animation evidence.

The integrity check verifies all 21 PNG hashes/dimensions and matching states,
all protected source bytes against the exact prepared base, preservation of
all pre-existing tracked work, and production exclusion. Existing acquired
asset integrity checks and the four controller contact cases are also run.
Build retains the existing large-chunk warning.

Exact12-phase fold0/0 remains distinct from historical392/373 expectedFAIL.
Original strictoutside7/max1, membrane and dense244 occlusion negatives remain
**OPEN**, not rerun, weakened or closed. Headless SwiftShader provides no GPU
performance or FPS evidence. No full gameplay integration is claimed.

Collector-owned `result.md`, `progress.jsonl` and exit files are untouched.
Wrapper alone owns `exit.json`; parent alone integrates and publishes.
Ports5175/5178 are never used or stopped.
