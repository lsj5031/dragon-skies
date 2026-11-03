# Bounded adjoining woodland ground

Baseline: `3fd4c878e0fa0ca5ca24c52c52d10bf874407350`.

The failed premise was material ownership of only the imported patch. The
joined terrain already contains the existing world exterior. This change
removes the patch-only `groveCoverage` assignment, not another apron study.

The same acquired leaf/soil/rock PBR capability now continues over the
adjoining woodland, centred on the existing grove at world `(23,588)`.
Eligible ground receives full coverage through 32 m and returns to the maintained world material
by 48 m, at most 7,238 square metres. Submerged ground and steep cliffs retain
the original material. No new surface, subdivision, tint, noise, shadow,
geometry height or collision is introduced. Existing2m geometric contact
field and its weights are unchanged.

Actual source-triangle UV lookup includes the adjoining existing vertices.
The two sides of the former patch boundary share source phase and original
150/22/20texture scales. The bounded context remains within the acquired
source terrain domain; it does not replace the world globally.

## Activation and provenance

Default composed-scene activation remains OFF. Use the existing source
server command with this final argument:

```
/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-1808/B/ground-material-final
```

Do not use the rejected `ground-material` package. No new texture, download,
dependency, license or derivative was introduced here. The package's
`ground-material.json` records exact original and derivative SHA256 values,
Poly Haven Pine Forest collection/archive provenance and CC0-1.0:
<https://polyhaven.com/collections/pine_forest>,
<https://polyhaven.com/license>. Original source is the acquired
`0738/B/source/polyhaven_pine_fir_forest.blend`, with its adjacent textures.
Layer recovery remains the documented bounded UV PBR approximation, not a
full Cycles/displacement port.

## Evidence and checks

New evidence: `parent-20261103-1838/B`.

- `material-context-cpu.json`: updated8focused checks, including exterior
  capability outside the old patch, bounded eligibility, unchanged
  non-material geometry/collision inputs and continuous old-seam UV phase.
- Existing ground checks8PASS and production buildPASS.
- `before/`: unchanged copies of the parent's fresh1838independent actual
  baseline PNGs/checks, not a synthesized before state.
- `baseline-code.json`: exact committed baseline modules. Optional third
  argument to `nativebank-ground-support-game-checks.mjs` uses them to
  hash actual scene geometry against the baseline implementation. Only
  material UV/removed coverage attributes are excluded. Historical shader
  modules are not rendered for this CPU byte comparison.
- `final/`: retained failed first capture, bare-import test-loading error.
- `final-retry/`: retained failed baseline call with a mesh instead of geometry.
- `final-verified/`: retained failed comparison against the historical legacy
  toggle topology. This was the wrong baseline for the current source patch.
- `final-source-baseline/`: authoritative PASS, 98.679 s, with raw
  whole/root/oblique PNGs. `comparison.json` and paired PNGs prove exact
  camera, projection, complete rig, exposure and cascade parity.
  Actual position/index/normal/color/original-UV/contact-weight buffers
  match the committed implementation byte for byte. Only material UVs and
  removed coverage assignment differ. There are 4,467 patch vertices,
  515 seam edges with zero cracks, and 49 collision/render probes with
  maximum discrepancy 2.380318e-13 m.
- Final ownership: 448/448 resources released, zero live, 73 images closed;
  three additional geometry-comparison resources disposed.

Recovery evidence and repeated focused checks/build are in
`parent-20261103-1908/B`. The 1838 attempt reached its hard budget before
commit/report sealing. All failed captures remain unchanged. The static
result removes plain foreground locally, but a bounded material-context
edge and broader asset/world style mismatch remain. CG is unaccepted.

Implementation sealed in `d3839b9105d3ce15cb46f767ca4bd1f1cc33f6e5`.
The subsequent single native normal-keyboard flight passed 14 checks;
ordered raw images, camera/full-rig/shadow/input and disposal evidence are
in `1908/B/flight`. See `nativebank-shadow-flight-handoff.md` for the exact
bounded command, initial-placement distinction and SwiftShader limits.

No overall CG, CPU strict, native GPU, full-rig landing or performance claim
is made. Browser rendering uses the maintained SwiftShader harness.
