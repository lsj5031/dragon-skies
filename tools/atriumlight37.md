# Atrium lighting 37, default-off integration trial

Trusted local continuation: worktree
`/Users/liu/Code/wingsoffire-cg-atriumlight37-20261101`, branch
`cg/atriumlight37-20261101`, starting SHA
`69d9041bc7f68816ff5112a0145242243afd5f59`, verified before edits.
No remote Git, publication, agents, installation, downloads, configuration,
scheduler changes, spending or native GUI. Parent alone integrates/publishes.
Collector-owned result/progress/exit files and wrapper-owned exit.json are untouched.

## Reproduce

```sh
cd /Users/liu/Code/wingsoffire-cg-atriumlight37-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5272 --strictPort
```

Original lighting:
`http://127.0.0.1:5272/src/assettrial/atrium36.html?q=high`

Opt-in lighting:
`http://127.0.0.1:5272/src/assettrial/atrium36.html?q=high&atriumLight=trial`

Only the developer atrium entry imports the trial. The release entry, renderer,
dragon, camera, collision, world and existing asset bytes are unchanged.
No trial assets/modules ship in the production build. Existing coast 5s and
Sponza 15s gates are unchanged.

## Diagnosis and intentional delta

The renderer already uses sRGB output. GLTFLoader marks base-color textures as
sRGB. There was no reason to change color space or gamma again.
All 25 authored Sponza materials are nonmetallic, roughness 0.9; original texture,
normal, UV, alpha-mask, side and geometry data remain untouched.
Dragon materials, shaders and warm colors also remain untouched.

The original renderer has shadow maps disabled and NoToneMapping. Its sun
direction is normalized (-0.78, 0.30, 0.42), about 18.7 degrees elevation.
That low sun encounters retained architecture in a deep atrium.

The finite scene trial:

- Replaces, rather than adds to, the original solar contribution. Original sun
  object/shadow/targets are never mutated or disposed, except visible is
  temporarily false.
- Keeps solar azimuth, warm color #ffe2b4 and intensity 2.85, deliberately raises
  elevation to 75 degrees. Target is atrium origin plus 24m Y.
- Uses a real 2048-square directional PCFSoft shadow map, orthographic
  [-115,115] X/Y, near 1, far 550, bias -0.00008, normalBias 0.035.
  Only retained courtyard and original dragon meshes cast/receive these shadows.
- Raises existing hemisphere intensity 1.5 to 1.9, lower hemisphere
  #b3a894 to #e3d4bd. Original sky hemisphere color, bounce and rim are unchanged.
- Uses ReinhardToneMapping, exposure 1.3, preserving sRGB output. This avoids
  the deep-black crushing observed in the initial ACES variant while rolling
  off pale membrane highlights.
- Suppresses the existing painted dragon blob while active. Adds no proxy,
  hidden occluder, painted shadow, geometry or shader.

This is a local lighting study, not a new camera solver or sky/time-of-day system.
The unchanged painted sky still represents the original low-sun world.

## Evidence and checks

Root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/atriumlight37`.

`final-evidence7/lighting-report.json` is the authoritative browser report.
Final browser suite PASS: 34 original matched PNGs, ordered flight and strict
framing/sightline gates, unchanged materials/geometry, exact normal-removal
restore and real context loss/restoration. Owned shadow target releases once
in each lifecycle case. Completed at 22:07:37 UTC within the 20-minute budget.
It records source SHA256 values, original PNG hashes, exact pose/time/camera
matches, intentional light/tone delta, architectural sightline hits and framing.
Default-camera moving samples are collected before any manual camera mutation.
Each pair toggles lighting in one paused actual scene, with no simulation-clock
reset or duplicate scene decode. The original whole/flight framing, clear
camera-to-root sightline and >20m ordered-flight gates remain enforced.
Whole, face, context, shadow and seven ordered flight captures follow.
Every capture is an original 1600x900 PNG, not a resized composite.
The dragon-only caster negative changes only dragon castShadow flags at a frozen
state, proving actual shadow contribution on receivers outside the animal.
The final negative passes: 48,438 changed pixels, including 8,584 outside the
projected dragon bounding rectangle. Actual root-to-sun and floor-to-sun
architectural rays are clear. Inspected the original final shadow PNG: the
floor shows the real projected wing/body shadow, without the retired blob.

```sh
ORIGIN=http://127.0.0.1:5272 node tools/atriumlight37-trial.mjs /absolute/output
node tools/atriumlight37-regression.mjs
npm run build
node tools/courtyard35-integrity.mjs /absolute/integrity.json
node tools/shellsupport36-regression.mjs
node tools/contact-controller-regression.mjs
ORIGIN=http://127.0.0.1:5272 node tools/fold-fixture-regression.mjs /absolute/fold-output
```

New CPU ownership checks exercise nondefault prior renderer/light/object flags,
prior shadow resources, explicit disposal, removal and context-loss callbacks.
The new real-browser checks exercise normal removal, double disposal, actual
WebGL context loss/restoration, owned shadow-target release once, unchanged
material JSON/geometry identity and renderer-method identity restoration.

Existing build and focused post-build asset integrity pass (63 files, 24
textures, 262267 source triangles, release exclusion). Build retains the
pre-existing large-chunk warning. Existing open-shell support regression passes
12 checks; contact-controller regression passes four cases.

**Unrelated retained failure:** `contact9-bounds-regression.mjs` fails at line
63, `insideAbove` equality after mutating one vertex of the dense sphere.
It compares current shell-containment behavior with historical
`6efe47e4cbd9097a288e87cd010167671ccb7b68` behavior. All inputs to this test and
the collision implementation are byte-unchanged from the authorized starting
base. No gate or collision code was changed to hide the failure.

## Actual image inspection and limits

The first coherent low-sun before/after captures are retained in
`paired-evidence`. Their source hash identifies the initial low-elevation
diagnostic, not the final raised-sun variant. That superseded run was stopped
during its default-camera series after retaining all initial whole/face/context
and seven ordered-flight pairs. `lighting-evidence` retains an
interrupted first harness run, stopped to correct independent simulation clocks;
its FAIL is not a product failure or acceptance evidence.
The first original before PNG was written at 21:49:42 UTC and the first complete
matched whole pair at 21:51:01 UTC, within three minutes of the 21:48:08 start.
`final-evidence` and `final-evidence2` retain actual unchanged coast-load
fallback failures, not successful Sponza evidence. `final-evidence3` retains the
60-degree/ACES negative: identical caster-on/off images at that diagnostic
camera. `final-evidence5` repeats this at 75 degrees. Actual inspection of its
shadow PNG revealed that the proposed diagonal diagnostic eye was inside the
retained side-balcony slab, looking at its top, not at the dragon or courtyard
floor. Those zero-pixel results do not prove absence of shadows elsewhere.
The final fixed diagnostic eye is raised within the actual open central atrium;
gameplay cameras remain unchanged. The >50 changed receiver-pixel gate is
unchanged.
`final-evidence6` establishes 44,687 caster-dependent pixels with both root and
floor solar rays clear, but its near-top-down view fails the stricter
outside-dragon-bounding-rectangle gate because the floor shadow overlaps that
coarse rectangle. The final raised central-lengthwise diagnostic separates
the floor projection from the hero. No pixel threshold or exclusion gate changed.
`final-evidence4` retains another original five-second coast fallback. No timeout,
fallback requirement or loaded-scene assertion was relaxed for the retry.

Inspected the actual before/after whole, face and context PNGs and the original
`sponza_arch_diff.png`. The diffuse texture itself has a near-black upper strip.
Stronger indirect light cannot recover stone detail that is not in this mapped
texel region. Texture repainting, UV editing, replacement normals, emissive
arches and material-opacity overrides were deliberately not attempted.
Pale membranes and the black arch bands remain visual-review concerns.
No CG acceptance is awarded.
All six actual default-camera samples in the final lighting setup were inspected
as original images: full projected dragon bounds fit and there are zero
courtyard camera-to-root hits in each. This does not make the framing good:
it is a rear chase composition dominated by pale wings, with little readable
face and a strong competing lion/cloth background. The default view also gives
poor floor-shadow inspection compared with an overhead diagnostic. No camera
solver or gameplay framing change was implemented.

All browser evidence is bounded headless testing, not native input, GPU timing
or display FPS. Strict outside7/max1, membrane and dense244 occlusion negatives,
six instantaneous/recovery negatives and other original open gates remain OPEN.
Current exact twelve-phase fold 0/0 must remain distinct from historical
392/373 expected FAIL; neither is a lighting-quality award.
The current fixture was rerun and passes all twelve phases, including exact
takeoff-mid fold 0.8394292560660658. Historical 392/373 is the supplied retained
expectation, not newly measured by this lighting task.
