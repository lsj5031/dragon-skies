# Coherent forest scene acquisition

The rejected premise, “individual Pine Forest rock substitutions/material tuning can reach CG,” is stopped. No woodland108 or game change was made. This delivers a newly acquired **complete authored scene**, not another individual-rock trial, plus an isolated default-OFF board of two new licensed previews. CG is **not accepted**.

## Complete local source

- Official scene: https://polyhaven.com/collections/pine_forest
- Exact archive: https://dl.polyhaven.org/file/ph-assets/Scenes/pine_forest.zip
- Author: Rob (insiderrr), whose project the official collection links: https://blenderartists.org/t/fir-and-pine-forest/1463567. Individual component artists remain as published by Poly Haven.
- CC0 redistribution rights: https://polyhaven.com/license and https://creativecommons.org/publicdomain/zero/1.0/. No Poly Haven website/example render is redistributed.
- Archive: 2,746,288,533 bytes; SHA256 `9d08c4883a0b0eac2bd001ef874795d5120889b59e97c52f482cf1da77e42c33`; official large-file SHA1 `28f70adfe38f8fe6c82b5f16561dd865072881da` verified.
- Evidence/source directory: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0738/B`. The complete `pine_forest.zip`, extracted `source/`, and every extracted file's bytes/SHA256 in `source-files.json` remain there, outside Git/runtime.
- `source/polyhaven_pine_fir_forest.blend`: 437,538,814 bytes. 99 archive files (one Blender file, 98 textures), 299 source objects, 65 collections, 267 mesh objects, 53 materials. Referenced file images exist. Generated Render Result/Viewer Node are not missing source textures.
- Opened using installed Blender 5.2.3 LTS, factory startup and **disabled script autoexecution**. Inspection: `inspect-source.py`, `inspect.log`, `source-inspection.json`.

This scene uses the Pine Forest asset family already represented by some old trial components, but its complete authored terrain/path/river/vegetation layout and source archive are a new acquisition, not those previous individual components re-presented as a new asset.

## Why not integrate it into the game yet?

The source is a Cycles/Geometry Nodes composition, not a verified Three.js scene. A maintained Blender exporter attempt is retained as `pine-forest-scene.glb`, **not shipped or loaded by the board**. All images were uniformly limited to 1024 for that derivative; originals remain unchanged.

Export: 210,525,644 bytes, SHA256 `16cfdaef1497c1f18bf0377c24b74baa8eec127ea7afb00d4a6ef3b45ed6fef0`; 141 meshes, 147 nodes, 32 materials, 44 images, 2,668,627 base triangles. No `EXT_mesh_gpu_instancing` occurs. This alone does not establish which procedural instances were preserved or lost. `export-diagnostic.json` records the exported terrain PBR; its layered source shader equivalence is **unverified**.

`export.log` retains repaired invalid GN input links, unused vertex-color, and multiple image-sampler warnings. Faithful evaluated vegetation/layout and layered terrain materials require comparison or baking, followed by matching collision before any game trial. No same-camera/light/dragon comparison or ordered flight/collision test is claimed for this acquisition board.

## Two new exact fallback candidates

`public/forestscene-board/PROVENANCE.json` records original official metadata, author/source/license URLs, exact preview URLs, dimensions, bytes and SHA256.

1. **[UPDATE] Dirt Road Through Forest**, **99.Miles**, CC-BY-4.0:
   https://sketchfab.com/3d-models/update-dirt-road-through-forest-c4676cdf7715484382400ff63faffd45
   Local unchanged original `dirt-road.jpg`, 1920×1080, 726,694 bytes; 342,432 published triangles, 80 textures. Anonymous archive fetch returned Tinyfish `target_http_error`, not an observed numeric HTTP status. The author's packed Blender Drive link is recorded in the provenance description, not downloaded. No account/gate bypass.
2. **Amethyst Forest Environment**, **Bl4ckGh0st**, CC-BY-4.0:
   https://sketchfab.com/3d-models/amethyst-forest-environment-6427cc62f2c44d25bfdf248f20439ba3
   Local unchanged original `amethyst-forest.jpg`, 1920×1080, 486,315 bytes; 2,354,380 published triangles, 38 textures. Archive access was **not tested**; no archive or invented access failure claimed.

Both previews carry author, source, license and unchanged-byte attribution. Neither candidate's model archive was acquired. These are not the older acquire30 candidates. They remain previews, not proof of game quality.

I inspected both full-resolution originals and the actual full-page rendered board. Dirt Road presents coherent forest/road/groundcover depth, but its author-preview lighting is not a game comparison. Amethyst is a finite stylized crystal/sakura/ruin environment, not evidence of natural forest-game suitability. Neither receives CG acceptance.

## Replay and validation

- Start the existing Vite development server on an explicitly owned free port 5351, then open `/src/assettrial/forestscene-board.html`. No asset request occurs until **Load local licensed previews**. No game or external runtime image loads.
- New test: `node tools/forestscene-board-checks.mjs ABSOLUTE_OUTPUT_DIRECTORY` while that server is owned. Uses the existing Puppeteer/SwiftShader browser driver, not native GPU proof.
- `board/checks.json`: PASS, six checks, zero page errors. Default OFF, both exact decoded local previews, SHA256/bytes/attribution, source receipt, idempotent load, no external runtime request/game.
- Actual original proof: `board/board-original.png`; also two candidate viewport PNGs.
- Existing `npm run build`: PASS (523 ms), existing >500 kB chunk warning retained in `build.log`. The existing build copies only the game deployment assets; this dev-only opt-in board and its asset directory are not production entries.
- `browser-done.json`: PASS; owned server 63178 and browser 63180 absent, 5351/5352 refused. 5175/5178 untouched. Parent browser ownership release was honored.

## Timing and retained failures

Start epoch `1793645079.647587`. First concrete receipt at 127.317 s. Initial 1 GiB archive guard failure retained in `scene-acquisition.json`; exact HTTP206 resume completed at 379.409 s, source inspection at 451.614 s. Board artifact was ready around 619 s, **not within eight minutes**; browser proof/cleanup completed at 787.356 s. A faithful Three.js port was not ready at the eight-minute gate, so the board is the explicit fallback, not a claim of meeting that gate with an integration.

Research used only installed Tinyfish search/fetch. Its minimum-version notice was retained; no upgrade/install. No new workers, external messages, remotes, push, deploy, tag movement, configuration, spend, or account agreement.

All prior 107 and earlier files remain unchanged. Canonical annotated tag object `24039b57e67cf7d2cb592a51236e09bbe862c430`, peeled `c0d51f390e4f32c102089ad68a186dff33476f14`, preserved. NativeGPU remains unknown/unmeasured; prior CPUstrict failure is not reclassified; continuous full-rig and strictOutside remain open.
