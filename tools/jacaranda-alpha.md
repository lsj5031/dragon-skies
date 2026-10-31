# Jacaranda original-alpha candidate

Off by default, development-only. Select the complete, unchanged authored LOD1
with its original leaf alpha and Three r180's maintained hashed transparency:

`http://127.0.0.1:5224/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author-material`

`jacarandaLOD=native0` and `jacarandaLOD=author1` remain unchanged references.
No mesh simplification, leaf deletion, opaque JPEG substitution, guessed clip
threshold, forest repetition, camera/dragon/lighting/layout/physics change.

The trusted Blender source uses `HASHED` / `DITHERED`, not `CLIP`. Its dormant
`alpha_threshold=0.5` is not used as a cutoff. The leaf node explicitly connects
the original external alpha to Principled Alpha. Three's `alphaHash` provides
the corresponding maintained path; the linear alphaMap uses glTF's `flipY=false`.
The existing glTF PBR color, normal, and ARM maps remain unchanged. This restores
authored alpha intent, not Blender's full procedural color/translucency shader.

Official API/page and downloaded original URLs, authors, CC0 license, MD5 and
SHA256 are in `src/world/assets/jacaranda_tree_author_material/PROVENANCE.json`.
The official API has no separate branch alpha. The author branch shader Alpha
is unlinked 1.0, and the original branch diffuse PNG is RGB16, no alpha channel.
That 5,223,386-byte PNG is retained only as evidence, not as an unused game asset.
Total official acquisition: 5,729,429 bytes, below the authorized 150MB cap.

## Reproduce

Trusted local start: `969a991d8ef1b74d1a182117d8ae2b53ddaeb946`,
branch `cg/alpha13-20261031`. No canonical remote exists or is required.
From this repository, without installation:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5224 --strictPort
```

In another shell, using an absolute unused output directory:

```sh
node tools/jacaranda-alpha-trial.mjs /absolute/output
python3 tools/jacaranda-alpha-integrity.py /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/alpha13
npm run build
git diff --check
```

The new focused real-game regression checks the reproduced missing-alpha defect:
original nonuniform mask, hash enabled, no guessed clip, unmodified geometry and
placements, exact rendered trunks, actual passable branch/foliage surface points,
double resource disposal, actual alpha fetch abort, 5000ms timeout and cancel.
It captures 1600x900 whole crown/coast/backlit/wide and ordered flight0→1→2→3
at matched camera/time/dragon/light state. It uses only installed headless Chrome
on Metal, never a studio or proxy scene.

Serialized actual GPU queries collect five valid warmups and 20 valid samples
for each native0, author1, candidate, author1-repeat, candidate-repeat,
author1-final bracket. Raw ordered arrays, CPU submission, disjoint attempts,
camera/state hashes, source hashes and PNG hashes are saved. Reference drift
invalidates any speedup claim; collection PASS is not performance/art acceptance.
These are single-view GPU costs, not sustained flight/display FPS.
Eight-minute stale and twenty-minute total watchdogs bound the harness.

Negative control, expected FAIL at the missing-mask assertion:

```sh
ALPHA_MISSING_CONTROL=1 node tools/jacaranda-alpha-trial.mjs /absolute/negative-output
```

Optional read-only trusted-source inspection, no GUI or asset scripts:

```sh
/Users/liu/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/authorlod11/jacaranda_tree_1k.blend --python tools/jacaranda-alpha-inspect.py -- /absolute/author-settings.json
```

Detailed result and original failed harness attempts:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/alpha13/result.md`.

## Gates retained

Parent2038 CURRENT exact12 fold0/0 is independently verified, distinct from
archived historical392/373 expectedFAIL. Broader fold coverage stays bounded.
Original multi-trunk south-lane failures remain archived failures; isolated
trunk passes do not close them. Parent2108 landing>=21.9m now22m,
dense3268/artpass28/build PASS and exact flight membrane29/124blocked FAIL
remain unchanged. No existing gates/thresholds were modified or reclassified.
No CG acceptance is awarded. No forest repetition is authorized by this trial.
