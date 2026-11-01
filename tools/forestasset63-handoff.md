# Forestasset63 bounded handoff

Implemented a default-OFF, isolated actual-game forest proof. **Not accepted as a visual upgrade.**

- Verified cwd, branch `cg/forestasset63-20261102`, start SHA `298419081682ec6eb99b288b484aeba919fa8f1f` before edits. No remote Git, publication, installs, native GUI, agents, messages, configuration or scheduler changes.
- Entry: `/src/assettrial/forestasset63.html`, own port 5329 only. Start with `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5329 --strictPort`, open entry, click Load then Show forest. Nothing imports this entry from the normal game.
- Three-candidate official board: `tools/forestasset63-board.md`. Tinyfish search/fetch only. Inspected prior pine/fir provenance and vegetation1 handoff first.
- Acquired eight verified official CC0 files, **1,791,872 bytes**: complete authored Fern 02 glTF/bin/1k PBR + authored fern, pine and fir alpha maps. All source URLs, authors (Rico Cilliers / Rob Tuytel), license, modifications, official MD5 and SHA256 are retained under `public/forestasset63/`. No gated agreement, login or payment. Official preview image download returned 403; actual geometry and textures were acquired successfully.
- One existing native fir c derivative (83,014 triangles), one existing native pine b derivative (46,524), twelve new native ferns (18,696), total **148,234 triangles**. Existing source assets remain byte-equal to base. Runtime modifications are placement, 2 cm minY seating and authored alpha-map cutout adaptation, no recolor/shader loop.
- Original warm dragon, lighting, terrain, coast, flight, collision, main-camera implementation, build entry and package files remain byte-equal. Inspection uses existing dev teleport/manual-camera hooks, not a controller change.
- Default OFF makes no candidate requests. Five-second acquisition/decode deadline, HTTP/decode/timeout fallback, cancellation, late-decode resource cleanup, unique owned resource disposal, context-loss disposal and overlapping-load ownership. Passable trunks are intentional dev-only exclusion, not production integration.

## Validation and originals

Evidence root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/forestasset63`.

- New `forestasset63-checks.mjs`: **18 checks PASS**, 14 original 1600×900 PNGs, whole/ground/forest before+after and four ordered paired route stops. Per-image SHA256 and camera/time/dragon-body/controls/lights/collision state in `verified-captures/forest-checks.json`.
- New `forestasset63-detail.mjs`: **5 checks PASS**, four additional matched 1600×900 detail originals, exact triangle/material inventory, overlapping real-load ownership. `verified-captures/detail-checks.json`.
- New integrity checks: all eight download hashes and sizes; all existing pine/fir files and core scene sources byte-equal; production excludes trial code and assets. `integrity.json`, `asset-manifest.json`.
- Existing `npm run build`: PASS; existing >500 kB chunk warning remains. No weakening of deadlines or production exclusion.
- Earlier failures are preserved: initial iframe readiness raced main's asynchronous boot; initial parent-realm typed arrays were rejected by child renderer. Fixed bounded readiness and same-realm factory bootstrap. Initial detail run passed all assertions but timed out closing Chrome; added bounded browser teardown and reran successfully.

## Actual image inspection, rejected visual result

Inspected original whole-before/after, ground-before/after, forest-after, route-3-after, fern-detail-after, crown-detail-after and downloaded diffuse/alpha maps. Fern close-ups show genuine cutout fronds with usable local geometry, but the gameplay-scale contribution is tiny and widely spaced. The fir crown is nearly bare, visually worse beside the dense procedural forest. Exact authored-map assignment is verified, **not visual/material fidelity**; investigate original author material/UV/derivative correspondence before trying another tree iteration. The existing fir trunk UV deficiency remains. Flat unshadowed ground does not seat these plants convincingly. Route endpoint crosses the original dragon wing and is retained as a negative, not motion/camera quality proof. Ground and forest close views intentionally omit the full hero; whole/route views retain it.

Do not promote this assembly. Keep new Fern 02 as an acquired usable understory asset; next higher-return path is an independently verified authored canopy/LOD with intact source material mapping, then coherent density/ground seating in a separate bounded trial. Do not keep tuning this cutout.

No CG self-award, headless GPU/FPS or native motion-quality claim. Original strictoutside7max1, membrane and dense244 occlusion negatives remain OPEN. Current exact12phase fold0/0 remains distinct from historical392/373 expectedFAIL; these gates were not rerun or reclassified. Primary/annotated1.0 and ports 5175/5178 were untouched. Parent remains sole integrator/publisher. Collector-owned result/progress/exit files were not written.
