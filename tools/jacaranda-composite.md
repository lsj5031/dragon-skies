# Jacaranda canvas boundary experiment

Authorized local base `a1769cdd9e3c9f1967b9fb3a920bfc064e4071a2`, branch
`cg/composite15-20261031`. No remote or installation is needed.

Three r180 requests an alpha-enabled WebGL context even with renderer
`alpha:false`. The game has `scene.background=null`, clear alpha 1, a transparent
canvas over a lavender body, and premultiplied canvas compositing. Maintained
alpha-to-coverage writes partial framebuffer alpha despite the opaque clear.
Setting clear alpha 1 again is not a fix.

The optional development-only `jacarandaComposite=opaque-context` selector,
requiring the existing `jacarandaLOD=author-material&jacarandaAA=coverage`,
supplies an actual `alpha:false` WebGL2 context through Three's supported
`context` constructor option. It does not change materials, masks, shaders,
geometry, density, transforms, camera or lights. Unsupported context creation
falls back to the existing renderer construction. Original alphaHash and the
rejected uncorrected coverage selector remain unchanged and default OFF.

Context attributes are immutable for a canvas. Remove the selector and perform
a full navigation to restore the normal context. No clear state is changed by
the selector; the probe restores the clear alpha in `finally`. It tests actual
scene-material release, renderer double disposal, context loss and default restoration
after navigation. It adds no render target or temporal history.

## Exact reproduction, headless port 5228 only

```sh
cd /Users/liu/Code/wingsoffire-cg-composite15-20261031
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5228 --strictPort
```

In a second shell, use unused absolute evidence directories:

```sh
cd /Users/liu/Code/wingsoffire-cg-composite15-20261031
node tools/jacaranda-composite-probe.mjs /absolute/output/inspection
node tools/jacaranda-composite-trial.mjs /absolute/output/trial
python3 tools/jacaranda-composite-pixels.py /absolute/output/trial
python3 tools/jacaranda-composite-integrity.py /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/composite15
npm run build
git diff --check
```

Do not overlap GPU runners. Nine ordered hash/coverage/opaque brackets each
require 20 valid GPU intervals and five warmups, with the existing 8-minute
stale/20-minute total watchdogs and unchanged geometry/lifecycle gates.
The optional `COMPOSITE_MISSING_CONTROL=1` trial is expected to FAIL when
the actual opaque-context assertion is reached, not pass by settings alone.
Actual PNG hashes, state hashes, ordered flight and crown motion, framebuffer
histograms and GPU arrays live in `trial/report.json`. Pixel high-pass and
color values are diagnostic measures, not invented quality thresholds.

Retain Parent2038 CURRENT exact12 fold0/0, archived historical392/373
expectedFAIL, and bounded broader coverage. Original south-lane multi-trunk
failed attempts remain failures; isolated trunk passes do not close them.
Parent2108 landing>=21.9m now22m, dense3268/artpass28/build PASS and exact
flight membrane29/124blocked FAIL remain unchanged. No CG self-award or forest
repetition. The durable task `result.md` records the measured decision.
