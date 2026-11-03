# Native grove, maintained scene shadows

The native grove button now requests the maintained `createCoastShadows` scene solar replacement (2 cascades,2048 each), not a second local light or contact/AO overlay. The inspection iframe remains `/?q=high`; the original game and native factory defaults remain unchanged until the optional grove is shown. Factory `nativeGroveShadows:false` preserves the true unshadowed baseline; `setSceneShadows(true/false)` provides reversible A/B.

Diagnosis: the real native before state has authored cast/receive flags, but no active CSM owner and `renderer.shadowMap.enabled=false`. Main only enables that owner for `shadows=trial`. Enabling receivers/casters alone could never produce occlusion.

`nativebank-scene-shadows.js` creates the existing scene owner only while the grove is shown. Its scene `onBeforeRender` hook calls the maintained updater with the actual game camera before shadow rendering, composing/restoring the exact previous descriptor. Hide/dispose tears down CSM before the native terrain/collision/forest is restored. All original lights retain their color/intensity/position; CSM hides/replaces the original solar contribution, not adds another sun. The existing facility restores material descriptors, flags, legacy blob, original forest visibility, renderer state and original sun, and deletes its own targets/batches. No source maps/PBR values, tree transforms/geometry/density, dragon shading, or assets were changed.

Shared owner interaction is deliberately exclusive, not silently borrowed: if `__coastShadows` is already active, acquisition throws before creating anything. The maintained scene WeakMap and shadow-casting-light guard also reject duplicate ownership. This optional grove integration does NOT support sharing a live independently owned CSM instance; it must not dispose or retain that owner's native material registrations. The normal iframe has no such owner. Do not claim transparent coexistence with `/?shadows=trial`.

## Reproduction

Use the preserved external source server on5351 with the same immutable source/grove files as the previous grove handoff. No assets were added/downloaded.

```
node tools/nativebank-scene-shadow-checks.mjs /absolute/evidence
ORIGIN=http://127.0.0.1:5351 node tools/csm-trial.mjs /absolute/csm-evidence --swiftshader --lifecycle-only
node tools/nativebank-ground-transition-checks.mjs
node tools/nativebank-terrain-checks.mjs
npm run build
```

The new actual-game browser check captures four matched unshadowed/shadowed views (whole,near,root,oblique), preserves complete dragon matrices/camera/projection/exposure/environment/original-light properties, reads both real shadow framebuffer targets, saves normalized depth previews, disables real native tree caster flags *after* the maintained updater (which otherwise restores casting), and confirms receiver pixels lighten while geometry/materials/lights/camera remain unchanged. Caster-negative hooks/flags are restored immediately afterward.

Current evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-1508/B`. Grove PASS198.637s,118927 changed/darker-positive pixels; depth occupied859344/459902 of4194304 pixels. Both owned GPU framebuffer handles become invalid on release. All saved material hook/key/defines descriptors,meshflags, original light identities/sun state, renderer shadow flags, render hook restore.441/441 native resources released/live0,67closed image bitmaps; original terrain/material/collision descriptor values and forest matrices restore. No runtime/shader errors. This new test does not assert full original renderer-cache UUID/count equality or continuous full-rig gameplay safety; prior unshadowed proof remains separate.

Existing ground8/terrain14 checks and build PASS (existing bundle-size warning). The full historical CSM comparison was run first, but its historical old-owner phase exhausted the239s browser bound before current CSM/lifecycle, so it is NOT a pass. Failure evidence is retained. Focused existing CSM10checks PASS, Chrome lifetime43.923s: late hook composition, preserved terrain shader uniforms, solar energy/color, duplicate-owner rejection/global chunks unchanged, nondefault exact restoration/double disposal, prior GPU target preservation/owned GPU target deletion, FOV/reentry/forest-matrix/color parity and bounded reentry memory/programs. `--lifecycle-only` reuses these existing assertions without historical flight/cost captures; it is not a replacement full historical visual/flight acceptance. All browsers use SwiftShader; the old report's literal Metal measurement label is stale for the newly selected launcher, not evidence of native GPU execution.

Visual reading: root/ground occlusion and long coherent tree/rock shadows are now observable, including beyond the grove. It does not fix the weak native crowns, blended green ground transition, or scan/low-poly style mismatch. No overall CG acceptance, native-GPU performance, strict outside/continuous full-rig or CPUstrict claims.
