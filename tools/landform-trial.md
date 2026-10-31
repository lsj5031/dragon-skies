# Acquired authored landform, default off

Base `317f5098bf92629f4eb4c32a552463a737f61c88`, authorized trusted local
continuation, no canonical remote. Only `?sceneAsset=landform` in development
loads the complete already-acquired Poly Haven Coast Rocks 02 scan at native
scale, at `(-380, heightAt(-380,480), 480)`. No ground replacement, tree patch,
geometry decimation, renderer/camera/anatomy changes or release object clearing.
The original authored mesh, materials, UVs and three matching 2K maps remain.
Existing GLTFLoader and exact collision factory register the rendered scan.

Official source: https://polyhaven.com/a/coast_rocks_02
Authors: Rob Tuytel and Rico Cilliers. CC0-1.0, zero cost, redistribution allowed:
https://polyhaven.com/license and https://creativecommons.org/publicdomain/zero/1.0/
The original source URLs and SHA256s remain in
`public/asset-trial-env1/PROVENANCE.json`. No duplicate asset download.
Author preview renders are evidence only, never shipped as CC0 model content.

Bounded discovery considered only Kenney Nature Kit, Coast Land Rocks 04 and
Coast Rocks 05. The official Kenney scene preview was inspected; the attempted
archive returned HTML, not a ZIP. The latter two are isolated coastal scans,
not complete environments. The permitted fallback is one substantive game
trial of the closest acquired landform, not another status-only candidate list.
Exact discovery/acquisition records and the pixel decision are in
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/sceneasset22/result.md`.

## Reproduction

```sh
cd /Users/liu/Code/wingsoffire-cg-sceneasset22-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5242 --strictPort
# Separate shell; use a fresh absolute output directory:
node tools/landform-trial.mjs /absolute/output/evidence
node tools/landform-lifecycle.mjs /absolute/output/lifecycle
npm run build
node tools/landform-integrity.mjs /absolute/output
git diff --check
```

Headless installed Chrome, SwiftShader, 1600x900. No native GPU or performance
claim. Four ordered flight PNGs plus whole/base/orbit, matched in camera,
time, root pose, controls and lights before/after. Test state is paused and
advanced deterministically through the actual game, not a studio/proxy scene.
Five-second loading deadline is unchanged. Failure/cancellation/removal/context
loss preserve the original world and dispose the owned scan resources.
Production build excludes the selector, loader and optional asset directory.

Keep strict outside7/max1 FAIL at zero tolerance, rejected prior habitat
composition, original multi-trunk south-lane failures and membrane29/124blocked
FAIL. Current parent-verified exact12 fold0/0 is separate from archived original
392/373 expectedFAIL. Broader fold coverage stays bounded. Triangle reductions
alone did not improve Jacaranda actual GPU cost; no new optimization claim.
No CG self-award. Parent alone integrates and publishes.
