# Local dragon research assets

Not integrated into the game. Runtime trial loads local files only.

- `cethiel/`: Cethiel's Dragon 3D by Drummyfish, based on Cethiel. CC0 1.0. https://opengameart.org/content/cethiels-dragon-3d . License: https://creativecommons.org/publicdomain/zero/1.0/ . Original zip preserved. `dragon-converted.glb` converts original Collada/PNG and idle/walk/attack/die animations using installed Three.js ColladaLoader + GLTFExporter. Track UUIDs were remapped to the shared authored skeleton by node name. No new geometry, textures or flight animation were invented.
- `mattbas/`: Simple 3D Dragon Model by MattBas. CC-BY-SA 4.0. https://opengameart.org/content/simple-3d-dragon-model . License: https://creativecommons.org/licenses/by-sa/4.0/ . Original archive and bundled license preserved; model unmodified.
- Author preview images are research evidence, not shipping assets. `haupt-preview.jpg` is from the general 3DHaupt black-dragon author page; edition identity and commercial redistribution are unresolved. Do not include it in a shipping asset pack. The separately linked idle model is noncommercial, not the CC-BY baked-actions edition.
- `lasqueti-preview.jpg` depicts Animated Dragon Three Motion Loops by LasquetiSpice, CC-BY 4.0, https://sketchfab.com/3d-models/animated-dragon-three-motion-loops-eca98cf6cd084c1596cecf716e110c29 . License: https://creativecommons.org/licenses/by/4.0/ . Preview unmodified; no mesh download obtained.

Run from this isolated worktree:

`node tools/asset-trial-capture.mjs /absolute/new-evidence-directory`

Uses installed Vite, Three.js and Puppeteer/Chrome, headless, strictly localhost port 5196. Refuses an occupied port and closes only its owned server. Original game source is not modified. The canonical game trial hides the procedural dragon only in the capture browser; no replacement integration is written.
