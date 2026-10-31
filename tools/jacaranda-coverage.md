# Jacaranda MSAA coverage trial: rejected

This is an **off-by-default, development-only rejected experiment**, not a
quality fix or an approved forest asset. The original alpha mask, complete
authored LOD1 geometry, all transforms and collision ownership remain intact.
`native0`, `author1` and `author-material` without the new selector are unchanged.

## One concrete trial

Actual installed Three 0.180.0 and actual headless game context were inspected
before implementation: antialias enabled, four samples, one sample buffer,
maximum eight samples. The renderer directly renders to its canvas.

Select the maintained coverage path instead of hash, leaving `alphaTest=0`:

`http://127.0.0.1:5226/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author-material&jacarandaAA=coverage`

Remove `jacarandaAA` to restore the immutable hash reference. No new shader,
cutoff, mask, leaf density, geometry, population, camera, light or renderer
pipeline change. Coverage requires real multisampling; this rejected experiment
is not approved for unsupported contexts.

Three's WebGLState enables SAMPLE_ALPHA_TO_COVERAGE. WebGLPrograms omits OPAQUE
for this material, allowing original continuous alpha to reach sample coverage.
Importantly, r180 creates an alpha-enabled context even for renderer
`alpha:false`, which controls clear alpha. The installed TAARenderPass explicitly
has no motion reprojection and assumes a still scene for accumulation. It was
read, not integrated or claimed to be flight-safe.

## Measured decision

Six serialized, alternating actual-game brackets at 1600x900, each with five
valid warmups and twenty non-disjoint GPU samples:

| Mode | Median GPU ms |
| --- | ---: |
| Original alpha hash | 10.4594365 |
| Coverage | 9.6882285 |
| Original alpha hash repeat | 10.4324165 |
| Coverage repeat | 9.6799160 |
| Original alpha hash final | 10.6463330 |
| Coverage final | 9.8756245 |

Coverage costs less in this one-view experiment, but actual pixels reject it:
the crown becomes conspicuously pale/washed out, particularly against the sea.
It does not establish preserved leaf appearance or a viable asset. Partial-alpha
canvas compositing is a plausible contributor, not an experimentally isolated
root-cause claim. No further shader/pipeline experiments were added.

Whole, coast, backlit, wide, held, four ordered crown-camera-motion and four
ordered flight PNGs have exactly matched before/after state hashes. Two held
views are pixel-identical across repeated renders. This distinguishes stable
spatial hash grain from unprompted temporal noise. Ordered frame differences
and contact sheets are provided. No TAA history was introduced; no general
ghosting or sustained-flight-FPS claim is made.

## Exact local reproduction

Trusted local base `9d41af66500caea1e53e239de919380c6e378153`,
branch `cg/alphamotion14-20261031`. No remote, fetch or installation required.
From this repository:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5226 --strictPort
```

In a second shell, choose an unused absolute output directory:

```sh
node tools/jacaranda-coverage-trial.mjs /absolute/output/trial
python3 tools/jacaranda-coverage-pixels.py /absolute/output/trial
python3 tools/jacaranda-coverage-integrity.py /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/alphamotion14
npm run build
git diff --check
```

The reused alpha harness retains its eight-minute stale and twenty-minute total
watchdogs. It records source/PNG/state hashes, ordered GPU intervals, warmups,
disjoint flags and CPU submission separately. It reuses the existing exact
rendered-trunk, passable foliage, actual alpha-fetch abort, 5000ms timeout,
cancellation and double-disposal checks. All passed, including exactly-once
disposal of 52 resources and collider restoration. These technical passes do
not override the visual rejection.

Expected-FAIL negative control, missing coverage selector:

```sh
COVERAGE_MISSING_CONTROL=1 node tools/jacaranda-coverage-trial.mjs /absolute/output/negative
```

Detailed original evidence and decision:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/alphamotion14/result.md`.

## Retained gates

Parent2038 CURRENT exact12 fold0/0 remains verified, distinct from archived
historical392/373 expectedFAIL. Broader fold coverage remains bounded.
Original multi-trunk south-lane failures remain failures; these isolated trunk
checks do not close them. Parent2108 landing>=21.9m now22m,
dense3268/artpass28/build PASS and exact flight membrane29/124blocked FAIL
remain unchanged. No thresholds changed, no CG self-award, no forest repetition.
