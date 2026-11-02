# Foreground transmission-band correction

Starting commit82693c9 retained the authored river and translated missing source water semantics, but its foreground sampled beyond the screen. Three's transmission code projects a refracted exit point and samples a clamped screen texture. Out-of-view coordinates repeat edge texels into long vertical streaks. This is not a missing water texture, wrong scene scale or camera problem.

`forestscene-water-refraction.js` adds a screen-validity confidence to the existing normal and dispersion branches. It blends **radiance**, not UV coordinates, to the unbent surface sample when the refracted point leaves the viewport or falls behind the camera. The fade spans12transmission texels. Valid interior refraction is unchanged. Offscreen content cannot be reconstructed by screen-space transmission; the fallback explicitly trades that missing refraction for a coherent image.

No camera/light/time/dragon/IOR/roughness/geometry/depth/shorefade changes. Original exported material remains available through the existing OFF/reference toggle. No added render targets, images, geometry or scene passes. The shader adds one filtered transmission sample per water fragment, roughly another8texture reads in Three's existing bicubic/mip implementation; actual timing is not a native-GPU measurement.

## Matched originals

Evidence root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0938/B`.

Compare the **translated-water** stages, not the opaque reference:

- `distortion-before/water0938-before-{ground,orbit,above}-after.png`
- `distortion-after/water0938-after-{ground,orbit,above}-after.png`

All six1600×900 original PNGs were personally reviewed by434.43s, before the500s bound. Ground foreground streaking is removed. Regular ripples remain; overhead water/bed separation, sparse canopy and detached dragon remain poor. No CG acceptance.

`comparison.json` verifies exact cross-run camera/quaternion/projection/target/FOV, dragon matrix/time, lights and volume state, plus unchanged geometry and texture inventories. All three image hashes differ. Ground differences occupy `[0,624,1600,900]`; its upper400rows are pixel-identical. Do not claim orbit/above byte parity merely because the visible change is subtle.

## Verification and preserved failures

Both existing focused water harness runs passed6checks with zero page/console errors. Six new CPU shader/boundary checks cover normal/dispersion call replacement, offscreen edges, valid interior, behind-camera fallback,12texel fade and viewport scaling. The existing15check lifecycle suite passed without lengthening its inherited bounds. Build ran once and passed495ms, with the existing >500kB chunk warning.

The previous0908 worker hard1200s exit143 and incomplete final capture remain recorded. Recovery receipts are in0908/B/result.json and final.md. Parent independently verified the committed final water harness6checksPASS. Previous20s context-recovery FAIL then60sPASS remains a latency/root-cause concern, not a bug fixed by this shader change.

The final full-runtime regression receipt is `runtime/checks.json`. Source-semantic mapping and baseline resource ownership remain documented in `forestscene-water-handoff.md`. No source asset or licensing change.

The next run must implement an actual native-bank playable game trial, not further static-only water tuning. Exact transform, measured terrain mismatch, collision interface hazards, candidate actor manifest and an implementation/play checklist are in `forestscene-game-integration-handoff.md`.
