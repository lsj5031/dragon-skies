# Warm coast53: real asset-backed scene, honest partial

**Not accepted as a completed landing/art result.** The original warm dragon
is retained, with a complete acquired coastal scan, turquoise water and real
cast shadows. The actual landing reaches `perched`, but the rendered paws
remain **2.1709–2.1835 m above the scan**, failing the unchanged 0–30 mm contact
band. No stance/collision bypass, anatomy rebuild or rejected-rig tuning hides
this failure. Parent alone integrates/publishes.

## Trust and scope

Verified before edits: `/Users/liu/Code/wingsoffire-cg-warmcoast53-20261101`,
branch `cg/warmcoast53-20261101`, local base
`000b544f6c5882bfc5cf0d587cfdad107c2f717e`.
No remote Git, agents/messages, research, acquisition, installation, login,
agreement acceptance, spend, configuration, scheduler, publication or native GUI.
Ports5175/5178 and primary/annotated1.0 are untouched. Only port5307 was used.
Collector-owned outputs and wrapper-owned exit.json are untouched.

Only the isolated development insertion in main changes pre-existing tracked
code. **949 other tracked files remain unchanged**, including all dragon,
flight, collision, stance, camera, prior variants and asset files.

## Reproduce

```sh
cd /Users/liu/Code/wingsoffire-cg-warmcoast53-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5307 --strictPort
```

Open `http://127.0.0.1:5307/?q=high&sceneAsset=warmcoast53`, then click
**Warm coast study: enter clearing**. Use the existing E landing/takeoff and
A/D turn controls. Do not combine this scene selector with an imported-dragon
selector. No query means no variant or optional scan request.

The production build excludes the selector, module, globals and optional scan.
No additional dependencies or assets were introduced.

## Asset and scene provenance

Read assetreplacement52 and prior courtyard35/atriumlight37 provenance first.
The rejected blue unlit rig and all earlier art variants remain intact.
No further dragon search or acquisition was attempted.

Selected existing asset: **Poly Haven Coast Rocks 02**, by **Rob Tuytel and
Rico Cilliers**, CC0-1.0:
https://polyhaven.com/a/coast_rocks_02
https://polyhaven.com/license
https://creativecommons.org/publicdomain/zero/1.0/

The exact five original files, source URLs, sizes and SHA256 values remain in
`public/asset-trial-env1/PROVENANCE.json` and are independently rechecked by
`warmcoast53-integrity.mjs`. Original glTF, binary and matching 2K diffuse,
normal and packed maps are reused, not downloaded or repainted.

The maintained existing landform loader imports the complete **1,260,423**
triangles, 648,187 vertices, at native scale1. The whole scan is moved 20 m
inland from the earlier trial, to the x=-380, z=460 clearing. Its inherited
source base Y is about7.50449; the `origin` field in the lighting adapter is
the light target's terrain reference, not a source-transform measurement.
No vertices, UVs, author materials, colors or texture bytes change.

After translation, the existing collision factory rebuilds the actual complete
source registration before the variant is enabled. Empty/partial registration
falls back rather than exposing the scan. Original collision descriptors return
when disabled/disposed. Original terrain and forest remain visible and intact;
no global object clearing, proxy platform or painted shadow overlay is added.

The existing finite atrium lighting facility supplies Reinhard/exposure1.3,
hemisphere fill and a real 2048 PCFSoft directional shadow. The coast light
uses offset(-95,150,65), a 130m shadow span, and the actual terrain receiver.
The original solar contribution is replaced, not doubled. Only the old painted
dragon blob is suppressed while active. Ocean vector uniforms receive linear
RGB values for a softer turquoise palette. All changes restore on removal,
normal disposal or real context loss.

## Evidence and checks

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/warmcoast53`.

Authoritative current-source capture set: **inland-final/**.
It contains **18 original uncropped 1600x900 PNGs**, nine exact-state pairs:
whole, close, coast, landing, contact and four ordered takeoff/turn samples.
One additional original caster-off PNG makes **19 originals** in total.
Each has SHA256, camera/root/control/time state and source provenance.
Simulation advances through the unchanged actual game, not a studio or posed
substitute. E takeoff uses a browser key; the short turn uses the existing
development key hook. The turn is subtle, not an aggressive banking demo.

All19 originals were actually opened and inspected. The scene provides a
readable warm/cool silhouette, authored rock detail and a real projected shadow.
However, the scan still reads as a finite gravel patch against the simplified
terrain. Faceted cliffs/conifers remain visible. The hero is small in coast
context, the close shot intentionally crops wings, and the landing feet hover.
These are remaining art/contact gaps, not an aesthetic pass.

`evidence.json` reports **11 infrastructure checks PASS**, not contact or CG
acceptance. Source registration samples80 actual vertices at distance0; all80
are absent at the same tolerance when the source registration is disabled.
The native-scale triangle count is exact. Normal disposal restores collision,
renderer/material identity and all five owned resources exactly once.
The recorded contact-band result is explicitly **false**.

`lifecycle/lifecycle.json`: actual HTTP failure, cancel during loading and real
WebGL loss/restoration **3/3 PASS**. No late visible model; exact original
collision/render/tone/shadow/material/water return. The context case disposes
five source resources and its actual shadow target once, with GL error0.
Default pages in these cases request no optional scan.

`shadow-pixels.json`: disabling only the original hero's castShadow flags at a
paused contact state changes25,513 pixels over2 byte levels. A manually inspected
floor-only rectangle below the hero contains19,090 changed pixels, mean
luminance109.40 with caster /136.46 without. The whole-image difference also
includes self-shadow; it is not an automatic outside-geometry exclusion gate.
This proves projected shadow contribution, **not ground contact**.

```sh
node tools/warmcoast53-trial.mjs /absolute/new-output
node tools/warmcoast53-lifecycle.mjs /absolute/new-lifecycle
npm run build
node tools/warmcoast53-integrity.mjs /absolute/completed-output
node tools/contact-controller-regression.mjs
node tools/shellsupport36-regression.mjs
node tools/atriumlight37-regression.mjs
git diff --check
```

New checks are the three warmcoast53 tools. Existing production build,
four controller contact cases, twelve open-shell support cases and three finite
lighting ownership cases pass. Build retains the existing large-chunk warning.
Integrity passes all five source hashes,19 PNG hashes/dimensions, exact isolated
main insertion, 949 unchanged tracked files and production exclusion.
The browser helper prewarms only existing local release coast assets before
the unchanged five-second coast gate. This is not cold-load reliability proof.
Main capture/lifecycle harnesses have an eight-minute stale / twenty-minute
total watchdog; the external wrapper independently owns the overall budget.

## Retained intermediate failures and remaining gap

- `first/` contains the original real pairs, including a black-water bug caused
  by copying a Color into Vector3 uniforms. Fixed by assigning linear RGB
  components, not by altering the ocean renderer or shaders.
- `final/` contains corrected water but the earlier seaward placement, which
  exposed the thin scan rim. The entire source was moved inland and re-registered
  for `inland-final/`. Intermediate source hashes differ and are not final proof.
- One evidence launch failed on a nonexistent rig.js provenance path before
  browser launch. The actual source is anatomy.js.
- The first integrity check accidentally matched the worktree's absolute name
  rather than relative build paths. Corrected to test only paths within dist.
  No release gate was relaxed.
- First paired after PNG:116.829s after wrapper start. First corrected-water
  paired after PNG:308.787s, both under eight minutes (`artifact-timing.json`).

**Exact remaining functional gap:** four observed lowest toe/claw points are
2.170855,2.178699,2.180483,2.183456m above their actual source ray hits.
The controller says perched, but that does not satisfy rendered foot contact.
Resolving this needs separately authorized stance/support integration and
corresponding strict tests; this scene task does not modify those cores.
The scan/terrain edge, material-family mismatch and stronger playable-camera
composition also remain unfinished. No CG self-award or release acceptance.

Current exact12-phase fold0/0 remains distinct from historical392/373
expectedFAIL. Neither is rerun or closed here. Original strictoutside7/max1,
membrane, dense244 occlusion, prior imported-mesh safety and other historical
negatives remain **OPEN**. Headless Chrome/SwiftShader only, no native GPU/FPS,
performance or complete flight/landing-safety claim.
