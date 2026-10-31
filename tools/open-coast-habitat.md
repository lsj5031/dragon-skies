# One naturally open coast habitat, default off

Trusted local continuation: `5e8f0e27b22618a621592569b3202c63b56d3b6e`,
branch `cg/habitat21-20261101`. No remote or asset search.

`?habitat=open-coast` is a separate development-only selector. One bounded
cluster at `(-380,480)` uses the complete acquired Jacaranda authored LOD1 at
native scale1, two acquired Namaqualand rocks (8m/5m scale multipliers on the
meter-scale source), and the unchanged maintained Grass001 terrain blend.
The natural tree-root clearance is about114m. No release vegetation, rock,
terrain vertex, camera, renderer or anatomy changes. Default parameters for
earlier samples are preserved. No repeated forest or triangle optimization.

All components must load before visibility and registration. Actual rendered
trunk and rock triangles enter the existing shared collision object through
its existing factory. Crown and branch cards retain the existing passable
policy. This is not a fix for the archived multi-trunk south-lane failures.
Removal, cancellation, asset failure, timeout and WebGL context loss restore
the original terrain and collision index. Owned resources are disposed once.
The selector and optional assets are excluded from the production bundle.

## Reproduction

```sh
cd /Users/liu/Code/wingsoffire-cg-habitat21-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5240 --strictPort
# Another shell, fresh absolute evidence directory:
OUT=/absolute/new/evidence
node tools/open-coast-habitat-trial.mjs "$OUT/final"
HABITAT_MUTATION=old-patch node tools/open-coast-habitat-trial.mjs "$OUT/negative"
# Expected exit1: naturally cone-free patch assertion.
npm run build
node tools/open-coast-habitat-integrity.mjs "$OUT"
git diff --check
```

Chrome is headless1600×900, software SwiftShader, with no native GUI/GPU.
The harness warms local resources without changing the existing5s asset
timeout, then requires loaded release rocks in both states. It captures
14 original PNGs: matched whole/base/orbit and ordered flight0–3.
Camera, time, dragon pose and light hashes must match for all seven pairs.
An8minute stale/20minute total watchdog is built in. It tests real collision
registration and response, exact release instance buffers and terrain,
abort/decode/timeout/cancel fallback, repeated disposal, reload and actual
WebGL loss/restoration. These are bounded checks, not CG or speed acceptance.

Keep all prior negatives: archived biome20 strict outside-pixel FAIL7/max1
with unchanged zero tolerance, rejected same-place composition, original
multi-trunk south-lane attempts, flight membrane29/124blocked FAIL, and
triangle-only no-speedup evidence. Current parent-verified exact12phase
fold0/0 is distinct from historical expectedFAIL392/373. Broader fold
coverage remains bounded. Parent alone integrates/publishes.

Evidence and pixel inspection:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/habitat21/result.md`.
The initial cold-cache unmatched-release failure is retained in `verified/`.
`matched/` retains the intermediate passing lifecycle run with an invalid
below-sea flight fixture. `final/` corrects the fixture, requires an above-sea
in-frame flight subject and records controls as well as root/camera/light state.
Neither earlier run replaces final flight evidence. No CG self-award.
