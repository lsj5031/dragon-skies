# Archsource38: source UV-origin repair, not lighting

Trusted local continuation: branch `cg/archsource38-20261101`, starting revision
`a399f0ff96e53a561525f2d652a71010749392c3`. No remote exists or was used.
Evidence root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/archsource38`.

## Actual defect and authored source

`public/courtyard35/original/sponza.mtl`, material `arch`, assigns
`map_Kd textures\sponza_arch_diff.png`, `Kd 1 1 1`, and zero emission.
The original OBJ's `usemtl arch` associations survive unchanged in the glTF.
There is one UV channel (`TEXCOORD_0`), no `KHR_texture_transform`, and the
runtime texture matrix is identity: repeat `[1,1]`, offset `[0,0]`, rotation 0.
GLTFLoader sets `flipY=false`, as required by glTF's top-left texture origin.
The converter had copied OBJ's bottom-left V unchanged.

This is **not an intentionally near-black arch material**. The unmodified
1024×1024 author diffuse atlas has dark unused padding across its top.
For example, the actual default-camera pixel `[475,120]` hits `sponza_17`,
face 2118, material `arch`, original UV `[.2596827167,.1437666703]`.
The bad import samples image pixel `[265,147]`, RGBA `[9,9,9,255]`.
The correct source mapping samples `[265,876]`, RGBA `[174,164,140,255]`.
The original image SHA-256 is
`1a2e127ce784d2d4f061eae58a780cdcc8daba6c0f254d06e5494e41d4874ff2`.

Before editing the asset, `uv-diagnosis/` captured four raw 1600×900 PNGs:
actual original default camera and a diagnostic axial view, each before and
after changing **only source mesh V** in the same paused live scene.
The JSON records each screen coordinate, hit face/world position/normal,
UV, exact atlas pixel/texel, material, camera, dragon position and time.
At the default camera, 80/85 arch witnesses read dark padding before versus
0/85 after; the axial view has 208/218 versus 2/218. The remaining two dark
samples are actual dark stone details, not permission to paint the source.
Actual inspection shows restored carved stone bands, correctly oriented
banner emblems and the lion relief. The dragon and the pale wing appearance
do not improve from this source repair and are not claimed as improved.

The smallest repair converts every exported UV to `(u, 1-v)` in
`tools/courtyard35-convert.mjs`, then regenerates only the derived binary
and its provenance hash. No runtime texture overrides, recoloring, emission,
normal substitution, alpha changes or lighting adjustment were added.
The glTF JSON and all original acquired files remain byte-identical.

## Official references and permissions

Research used **only Tinyfish search/query and fetch/content**. Raw fetched
content is retained in `research.json`.

- [McGuire Computer Graphics Archive](https://casual-effects.com/data/),
  Crytek Sponza entry: explicitly CC BY 3.0, ©2010 Frank Meinl/Crytek,
  262,267 triangles, updated 2016-06-28. It identifies Meinl's OBJ export,
  archive material corrections, and conversion of normal maps to height bumps.
  This is the exact existing distribution used here, not a new asset.
- `original/copyright.txt` preserves the author publication dated
  August 19, 2010, its original Crytek download URL, and the source screenshot
  reference `http://crytek.com/sites/default/files/20100301_lpv.pdf`.
  Its archive corrections are dated July 14, 2011.
- [Crytek's official Sponza page](https://www.cryengine.com/asset-db/product/crytek/sponza-sample-scene)
  independently identifies its scene but now labels its package with the
  **CRYENGINE Limited License Agreement**. No account, agreement, cart, or
  download was used. Its terms are not substituted for the archive label.
- [Frank Meinl's author reference](https://digitalwerk.artstation.com/projects/nEvm31)
  explicitly calls the 2022 work an update to the old Crytek Sponza.
  That newer authored scene is **not** evidence that the 2010 source has
  matching texels or a freely redistributable replacement license.
- [glTF 2.0 texture specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#textures)
  defines the image origin at the upper-left corner. Installed Three.js
  `GLTFLoader.js` line 3328 sets `texture.flipY = false`.

Because the import defect is proven directly against the acquired original,
no alternate original-reference asset trial or asset acquisition is needed.

## Verification and reproduction

New `archsource38-integrity.mjs` compares every exported position, normal,
U and V against a fresh parse of the original author OBJ, and checks every
primitive's original material association. All 381 meshes / 786,801 vertices,
including 30,504 arch vertices, pass. All 786,801 V values distinguish this
repair from the old unchanged-V conversion. Running this exact test against
the starting binary fails immediately at `sponza_00/leaf/uv/1`, as expected.

```sh
node tools/courtyard35-convert.mjs
node tools/archsource38-integrity.mjs /absolute/evidence/source-parity.json
npm run build
node tools/courtyard35-integrity.mjs /absolute/evidence/asset-integrity.json
ORIGIN=http://127.0.0.1:5274 node tools/archsource38-trial.mjs /absolute/evidence/repaired --corrected
```

The new browser harness uses the existing explicit-ORIGIN helper and unchanged
1600×900 / high / paused-input conditions. `--corrected` captures the actual
repaired disk asset, then reverses only V as a real negative control, and tests
ordinary disposal plus actual context-loss/restoration with optional lighting.
`--split-entry` diagnoses startup scheduling by loading the unchanged normal
high-quality game first and dynamically importing the real atrium entry in
the same document. It does not change any source gate or substitute an asset.

Production build and existing asset integrity pass (63 files, 262,267 triangles,
24 images, trial excluded from production). The existing chunk warning remains.
Existing contact-controller regression passes 4 cases; existing shell-support
regression passes 12 checks. New source-parity test passes.

Two post-build browser attempts in `repaired/` and `repaired-retry/` failed
before Sponza loaded with `Release coast unavailable`; both failed reports
are retained. They are not successful final-load or lifecycle evidence.
The bounded `split-entry-diagnosis/` and `warm-browser/` investigations also
failed and identify the exact underlying error: `Boulder load timed out after
5000ms`. A real normal-game warmup in the same browser did not resolve it.
No further full-game retries were made. No coast 5s or Sponza 15s timeout was
weakened, and the final disk asset is not claimed as a successful game reload.

`archsource38-reference.mjs` provides a separate, explicitly labeled
**source-material viewer**, not a replacement gameplay harness. It loads the
actual repaired glTF from disk and independently parses the original OBJ.
The reference retains original OBJ UVs and the same original source images,
using the correct OBJ texture `flipY=true`; the disk glTF uses its actual
`flipY=false`. Both use the same unchanged PBR material values, base lighting
constants and saved diagnostic camera. No dragon or world is included.
This isolates source/material equivalence from the unrelated coast startup
failure and does not bypass a gameplay success gate.

```sh
ORIGIN=http://127.0.0.1:5274 node tools/archsource38-reference.mjs \
  /absolute/evidence/source-reference \
  /absolute/evidence/uv-diagnosis/material-witness.json
```

The initial `source-reference/` attempt exposed a harness-only missing browser
import map for Three.js; its failed report is retained. The harness now supplies
the explicit local module mapping. No dependencies were installed.
The next `source-reference-importmap/` attempt correctly failed its strict
source-equivalence assertion: cloning a GLTFLoader **ImageBitmap** and setting
`texture.flipY=true` does not flip that bitmap. Its three original images are
retained, not relabeled as a valid author reference. The independent source path
now loads each original image with TextureLoader as an HTMLImageElement, matching
native OBJ/MTL texture loading. No assertion threshold was loosened.

Final `source-reference-htmlimage/` **PASS**:

- Actual repaired disk glTF versus independently parsed original OBJ:
  **0 pixels differ by more than 3 levels; maximum channel difference 1**.
- Reversing only glTF V as the real old-import negative:
  **1,281,069 pixels differ by more than 3; maximum difference 226**.
- Three raw original 1600×900 frames with camera, source hashes and actual
  HTMLImageElement/ImageBitmap types recorded. All were actually inspected.
  Original and repaired reference show the same authored arch stone and
  correctly oriented motifs. The negative restores the black arch bands.
- The unchanged real `createAtriumLighting` factory restores its saved renderer
  and light state exactly on ordinary disposal and actual context restoration
  in this isolated asset viewer. Its shadow target is released once and its
  disposal count is exactly one in each case. This is **not** a newly passing
  full-game collision/lifecycle check or a dragon-shadow remeasurement.

The verified repair is UV source fidelity, not a lighting, dragon-face or CG
quality acceptance. Full-game post-build coast loading remains unresolved.

## Scope and acceptance

No `src/` code, camera, anatomy, dragon, world, collision, input, lighting
or resource-lifecycle implementation changed. Default-OFF lighting remains OFF.
Original 34-frame light37 evidence is untouched. Current exact 12-phase fold
0/0 and original 237-phase conditions are unchanged, not newly rerun here.
Historical 392/373 remains a distinct expected failure. Original
strictoutside7max1 / membrane / dense244 occlusion negatives remain **OPEN**.

This is headless Chrome SwiftShader evidence, not GPU/FPS or CG acceptance.
Parent remains sole integrator/publisher. No promotion, push, publication,
recursive worker, native GUI, scheduler or configuration changes were made.
Collector-owned `result.md`, `progress.jsonl`, `exit` and wrapper-owned
`exit.json` were not written.
