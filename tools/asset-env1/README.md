# Local coastal asset study

This is an isolated asset study, not a game terrain/collision patch. It imports
the existing Three.js sky, ocean, HDRI and procedural rock material. All four
game lights, sRGB output, NoToneMapping and 35° field of view are retained.
Procedural reference, raw scans and warm-adapted scans share each camera exactly.

From the worktree root:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5195 --strictPort
```

Open `/tools/asset-env1/index.html`. OrbitControls allow inspection. Headless proof:

```sh
node tools/asset-env1-capture.mjs /absolute/new/evidence/directory
```

The capture uses installed Puppeteer Core and local Chrome. It checks actual
GLTFLoader loading, shader compilation, matched cameras/lights, local-only
HTTP requests and changing ocean-time pixels. Model assets have no animation
clips or skins. Orbit/ocean motion is not model animation.

## Assets

- [Coast Rocks 02](https://polyhaven.com/a/coast_rocks_02), Rob Tuytel and Rico
  Cilliers. Complete local 2K bundle, 1,260,423 triangles / 648,187 vertices.
- [Namaqualand Boulder 02](https://polyhaven.com/a/namaqualand_boulder_02), Greg
  Zaal and Rico Cilliers. Complete local 2K bundle, 97,964 triangles / 53,437 vertices.
- [Fir Tree 01](https://polyhaven.com/a/fir_tree_01), Rob Tuytel and Rico
  Cilliers. Official preview and glTF metadata inspected, full bundle deferred:
  6,982,937 triangles / 478,462,204 binary buffer bytes is not a usable forest LOD.

All are free CC0 assets. [Official redistribution terms](https://polyhaven.com/license)
allow commercial use, modification and redistribution, without attribution.
[CC0 legal summary](https://creativecommons.org/publicdomain/zero/1.0/).
`public/asset-trial-env1/PROVENANCE.json` records download URLs and hashes.
Official example renders/site copy are not covered by that asset license and
are evidence-only, outside the deployable asset directory.

## Deployment gaps

The coast scan is an open-edged, shallow terrain fragment, not a complete cliff
kit. It needs terrain-edge blending/skirts, LODs, mesh/texture compression and
actual game placement. The two acquired resources use about 36.4 MiB of raw
geometry buffers plus 128 MiB of RGBA8 2K textures with mipmaps, excluding browser
decode copies, HDRI/PMREM, framebuffers and the rest of the world. Repeated
boulders share geometry/textures here. These are estimates, not GPU memory
measurements or performance guarantees.

Warm adaptation is a material-only multiply by `#efd7b7`, 0.7× normal scale and
roughness floor 0.85. It preserves scan detail but darkens the rocks under the
unchanged game lights. It is a feasibility sample, not a photoreal-equivalence
claim. Baked scan lighting remains. Collision proxy generation and collision /
terrain-clearance envelope rebaking are required before integrating these meshes.
The original game source and terrain/collision are untouched.
