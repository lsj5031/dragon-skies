# Jacaranda Tree, authored LOD1 trial

Poly Haven, **Rico Cilliers (All), Rob Tuytel (guidance)**.
[CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/), commercial use,
modification and redistribution allowed. [Source](https://polyhaven.com/a/jacaranda_tree).

This is the complete baked `jacaranda_tree_LOD1` mesh from the official 1K
Blend, not a custom decimation. No disconnected leaf populations were deleted.
`PROVENANCE.json` records the exact source URL, MD5, SHA-256, byte count,
Blender version/build, selected mesh, per-material authored/exported triangle
counts and output hashes. Its three native glTF materials and nine existing
1K JPEG textures are reused unchanged from `../jacaranda_tree/`.

Native scale is `(1,1,1)`, height 19.473109751939774 m after Y-up export.
The slight height difference from native0 is authored, not a rescale. Only the
existing supplier display placement/grounding policy applies. The complete
rendered trunk owns collision; leaves and branches remain passable.

Development only, off by default:

```text
http://127.0.0.1:5219/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author1
```

Native0 remains at the same URL without `jacarandaLOD=author1`.
No forest-release or aesthetic acceptance is claimed. Short matched headless
GPU measurements did not demonstrate a speedup despite the lower mesh cost.

From the repository root:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5219 --strictPort
# Separate shell, fresh absolute output directories:
node tools/jacaranda-author-trial.mjs /absolute/new-author-evidence
CANOPY_MISSING_CONTROL=1 node tools/jacaranda-author-trial.mjs /absolute/new-red
# Second invocation must fail: missing author selection gives the native trunk.
npm run build
```

To reproduce extraction with installed Blender, pass the verified source Blend
and a **new output directory**, never overwrite existing assets:

```sh
/Users/liu/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 /absolute/jacaranda_tree_1k.blend --python /absolute/repository/tools/jacaranda-author-inspect.py -- /absolute/evidence
/Users/liu/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 /absolute/jacaranda_tree_1k.blend --python /absolute/repository/tools/jacaranda-author-export.py -- /absolute/new-output /absolute/repository/src/world/assets/jacaranda_tree/jacaranda_tree_1k.gltf
```

Complete installation/download provenance, actual authored collections and
geometry-node socket values, all 16 original 1600×900 game PNGs, raw GPU
queries, lifecycle results, immutable historical red-gate hashes and result:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/authorlod11/`.

The original expanded-fold crossing and original multi-trunk south-lane failed
attempts remain RED. Per-tree ownership checks do not close those failures.
