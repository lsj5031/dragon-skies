# Acquire30: rejected integration, usable developer preview board

Trusted worktree: `/Users/liu/Code/wingsoffire-cg-acquire30-20261101`,
branch `cg/acquire30-20261101`, verified start
`20e8ac9963fd772f736d9ccdee2f83838dceb3f4`. Authorized local base, no remote.
Existing untracked `node_modules` was preserved and not staged.

## Outcome

No new complete textured environment GLB/glTF was acquired. **Reject integration.**
The requested fallback is implemented: two NEW concrete forest candidates,
locally downloaded actual author previews, precise attribution, official download
links, license links and expandable source/hash/format/rig/access evidence.
These are previews, not local Three.js scene integration or aesthetic acceptance.
The existing build excludes this entire developer entry and its public assets.

Open manually with an owned development server:
`http://127.0.0.1:5258/src/assettrial/acquire30.html`.
The game does not import the board. It is default off. The task server is stopped
after validation; restart explicitly if reviewing later.

Nature Kit is **not** assigned a path to CG through local polish. No Kenney,
scanned-rock, ground, camera, lighting or shader changes were made.

## Exact three rejected scene candidates

1. **Sprite Fright / Mushroom Grove**, Blender Studio:
   <https://studio.blender.org/projects/sprite-fright/mushroom_grove/>.
   Public project/set listings were inspected within the bounded lead search.
   <https://studio.blender.org/remixing/> says Studio content is generally
   CC-BY, but the individual asset's license snippet controls. A specific
   downloadable set, exact set license, price, texture inventory and rig were
   **not verified**. Blender production files/online imagery do not establish
   a usable glTF. No anonymous GLB/glTF archive was found. Join/login links
   exist, but this does not prove every production file is paywalled.
   No membership, agreement or login was entered. Rejected as immediately
   impractical, not declared nonredistributable without evidence.

2. **Forest**, rhfqcntrkf:
   <https://sketchfab.com/3d-models/forest-9153c2b370934758bf14c395abe36b27>.
   Official metadata and page: CC-BY-4.0, free, 36,702 triangles,
   texture count unspecified, zero published animation timelines. Downloadable
   archive format, texture files/PBR wiring, bones and complete-scene inventory
   remain unverified. The official anonymous `/download` API request produced
   Tinyfish `target_http_error`, with no numeric HTTP status exposed.
   Not reported as a new 401 observation.

3. **forest**, RubenBuchholz644c9d600cf24bcb:
   <https://sketchfab.com/3d-models/forest-b1aec792d03a4d11a91cc4c0d7c8fb7e>.
   Official metadata and page: CC-BY-4.0, free, 64,376 triangles, seven textures,
   zero published animation timelines. Actual archive format, texture files,
   skeleton and loader compatibility remain unverified. The official anonymous
   `/download` request also returned `target_http_error`; no login or bypass.

Both forest pages are ready official acquisition links, **not** ready anonymous
archive URLs. Their exact official archive API links are exposed in the board
with the failure label. No signed URL was invented or viewer asset extracted.
CC-BY-4.0 allows commercial sharing/adaptation with attribution, source/license
links and change indication. Both previews remain unmodified, displayed with
`object-fit: contain`, credited, and linked to their sources and license.
No model hash is fabricated when no model file exists.

## Actual image inspection

Both original 1024×576 JPEGs and the original 1600×900 board capture were opened
and inspected, not inferred from file names:

- rhfqcntrkf: dark dense evergreen stand, irregular branch gaps, visible floor
  and multiple heights. Far more natural tree silhouettes than the rejected kit.
  Dark preview lighting is not evidence of how the asset would render in-game.
- Ruben: dense textured trunks and crisscrossing branches on a finite forest
  floor, muted green/brown foliage. Close framing obscures the scene boundary.
  Seven texture metadata entries do not establish local texture completeness.

Neither preview proves gameplay grounding, collisions, renderer cost or quality.
No rejection is based solely on realism or triangle count.

| Local JPEG | SHA-256 |
| --- | --- |
| `forest-rhfqcntrkf.jpg` | `72243980669e4e1d3d42ad0c6240b006980018fc308b7b85c4ddf90ab3a49557` |
| `forest-ruben.jpg` | `000308c89d2ce2367f8ee4e92f0aba30785ae358ad0fbfd435d3b50ca5acace4` |

Full source/preview URLs, byte counts and official metadata snapshot hashes:
`public/assettrial-acquire30/PROVENANCE.json`.

## Archived dragon

The archived three-candidate board and its follow-up were read before research.
The strongest LasquetiSpice preview was also opened and inspected: detailed
scales, long neck, yellow eye and broad membranes; a wingtip is cropped.
Refreshed official page and API still identify exact edition
`eca98cf6cd084c1596cecf716e110c29` as free CC-BY-4.0, 19,544 triangles,
five textures, one material and **one** published timeline versus the author's
three-loop description. Bones, sockets, format and clip boundaries cannot be
refreshed without an archive. The new official anonymous download request
failed with `target_http_error`. No original dragon changes or anatomy fixes.

## Checks and evidence

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/acquire30-glm-sol`.
Research used only Tinyfish `search query` and `fetch content get`. The CLI
printed an upgrade notice but returned results successfully; no upgrade/install.
Binary requests downloaded only the selected permitted JPEG assets.

New focused check:
`node tools/acquire30-checks.mjs /absolute/evidence/output`.
It verifies hashes, decoded local previews, attribution, acquisition links,
keyboard focus, actual details interaction, three reload cycles without duplicate
cards, local-only board requests, default-game isolation, fixed original dragon
state and production exclusion. An 8-minute stale/20-minute total watchdog
closes only its owned test browser. Browser cleanup is in `finally`.

`browser-final/validation.json`: **17 checks, 13 original 1600×900 captures,
zero uncaught browser errors** before adding the stricter original-coast
availability guard. Two board captures plus three unchanged game views and
eight ordered orbit frames. The three game views reuse existing
family29 diagnostic coordinates verbatim. Initial cold `browser/` captures
recorded the existing release coast in `fallback` state, not a loaded coastline.
Those partial images remain preserved; they are not used as matched baselines.
`browser-final/` recorded the loaded coast. **`browser-strict/` FAILS** the new
loaded-coast guard after all 13 board checks pass, retaining its two board
captures and assertion. The original cold loader timed out after 5000ms in the
initial run. This existing availability failure is unresolved, not an all-pass
result. The guard stops before making game captures in fallback state, without
changing the original loader timeout or warming assets manually.
The loaded original coastline still
has the existing scanned-cliff/procedural-tree mismatch. This is source
preservation evidence, **not** a new environment trial. No before/after visual
equivalence or full lifecycle acceptance is inferred from it.
The final diagnostic run records the original coast state before this guard
so its exact error remains available even when capture is correctly refused.
`browser-diagnostic/validation.json` passes **18 checks with 13 captures**,
including the loaded-coast guard. This later success does not erase the prior
cold-load failure or establish reliable availability. Three loaded diagnostic
game views and an ordered-orbit frame were also opened and inspected.

Existing `npm run build` passes, retaining the existing >500kB chunk warning.
Protected game sources, entry and dependency files match the authorized base.
No new solid exists, so no new-solid collision/lifecycle integration is claimed.
Broad gameplay/negative suites were not rerun for an isolated developer board.

Current exact12phase fold0/0 remains distinct from historical392/373
expectedFAIL. Original strictoutside7/max1, membrane and dense244 occlusion
negatives remain **OPEN**, not weakened or closed. Headless SwiftShader
captures establish neither GPU performance nor FPS.

Collector-owned `result.md`, `progress.jsonl` and exit files are not written by
these tools; wrapper alone owns `exit.json`. Parent remains sole integrator and
publisher. No remote git operations, scheduler/config changes, agents/messages,
spending, gated acceptance, uploads or publication.
