# Jacaranda leaf-cost decision

**Reject this concrete local bundle for forest repetition. No runtime change.**
The full authored LOD1 crown, populations, native scale, maps, placements,
collision ownership, native0 and author1 references remain unchanged.

The first stable 1600×900 whole-crown bracket identifies the leaf pass, not
trunk/branch triangles, as the dominant cost. The final rerun drifted
substantially (unchanged reference 40.19→24.46ms), so it cannot establish a
reliable cross-mode speedup or exclusive cost attribution. Both runs remain.
Removing leaves is diagnostic only. The `BLEND`, double-sided leaf material
submits both sides separately in Three r180. `forceSinglePass` did not improve
the first bracket, and its later result is confounded by reference drift. An opaque
diagnostic did, but is **not a faithful fix**: the trusted Blender source
explicitly connects an external leaf alpha image, which is absent locally.
Its current JPEG glTF image cannot carry that alpha, and every loaded vertex
alpha is 1. Do not invent an alpha mask, delete leaves, or promote the opaque
diagnostic. Mip generation and trilinear filtering already work. Production
shadow maps are disabled in this tested configuration.

## Reproduce, without downloading or installing

Base: `1fb537e91712eb9d38724b7f7fce4004c4ebef4e`,
branch: `cg/leafcost12-20261031`. From this repository:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5221 --strictPort
```

In a second shell, choose an absolute, unused output directory:

```sh
node tools/jacaranda-leafcost.mjs /absolute/output/ablation
node tools/jacaranda-leafcost-reference.mjs /absolute/output/references
npm run build
```

Both tools use headless installed Chrome, Metal, actual game assets and state,
and no studio/proxy scene. Queries are serialized, with five warmups and twenty
non-disjoint GPU samples per variant; CPU submission is recorded separately.
Both enforce an eight-minute stale / twenty-minute total watchdog.
The reference tool checks four exact rendered trunks, seven unchanged controls,
double disposal and actual fetch abort, 5000ms timeout and cancellation.
Its eight ordered camera/pose records must match native0 versus author1.
PNG and source hashes, raw arrays, camera hashes and warmups accompany reports.
Only whole-crown timing is measured, not sustained flight FPS.

Background Blender inspection is optional and never executes asset scripts:

```sh
/Users/liu/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/authorlod11/jacaranda_tree_1k.blend --python tools/jacaranda-material-inspect.py -- /absolute/output/author-materials.json
```

Local evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/leafcost12/result.md`.
Integrity reproduction, using that evidence root:
`python3 tools/jacaranda-leafcost-integrity.py /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/leafcost12`.

## One bounded alternative lead

Kenney **Nature Kit**, a coherent 330-asset production game-art kit:

- Official author/distribution: https://kenney.nl/assets/nature-kit
- License: CC0, https://creativecommons.org/publicdomain/zero/1.0/
- Official free download entry: https://kenney.nl/assets/nature-kit#inline-download
- Official preview: https://kenney.nl/media/pages/assets/nature-kit/2d81fc716e-1677698893/preview.png
- Official scene sample: https://kenney.nl/media/pages/assets/nature-kit/656a90532f-1677698896/sample.png

The maintained official distribution is available; its page lists version 1.0
released in 2020, not a recent-update claim. Donation is optional. This is a
discovery lead, not an acquired or game-validated replacement and not a CG
award. No archive URL, compatibility, visual acceptance or GPU cost is invented.
This bounded run does not begin another asset acquisition/forest trial.

## Gates retained

Parent2038's CURRENT exact12 fold 0/0 is not the archived historical392/373
expectedFAIL. Broader fold coverage remains bounded. Original multi-trunk
south-lane failures remain archived failures; isolated trunk checks do not close
them. Parent2108's landing>=21.9m (22m), dense3268/artpass28/build PASS and flight
membrane29/124blocked FAIL remain unchanged. No CG acceptance is awarded.
