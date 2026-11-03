# Restore omitted acquired forest-floor layers

The original `main_terrain` shader blends `forest_leaves_04`,
`forest_ground_04` and `rocky_trail` using authored `path` and `river`
attributes. Its mapping scales are150,22and20. The existing glTF retained
only the20-scale rocky-trail fallback, making the forest a rocky blanket.
Original read-only Blender graph inspection is retained in1808/B.

This optional acquired-material package restores the two omitted albedo,
normal and roughness layers plus authored masks. Leaf relief drives a
nonuniform material transition, not displacement. A4m contact-derived material
apron merges narrow green gaps; the original2m geometric field is unchanged.
Coverage returns to zero at the existing outer footprint with a2m boundary
fade. No positions, indices, normals, collision inputs, plant matrices, tint,
shadow settings or default-OFF configuration are changed.

This is a bounded2D source-UV PBR integration, not an exact Cycles Generated
coordinate/displacement/BSDF port. Plain green exterior and a visible material
boundary remain; this is not overall CG acceptance.

## Licensed package and activation

All inputs are the already acquired CC0 Pine Forest source. No download or
dependency installation. The exporter records each original/derivative SHA256,
license URL and original archive hash. Original Blender/texture files are never
saved. New derivative images stay outside Git/public.

Run:

`python3 tools/forestscene-ground-export.py SOURCE_DIRECTORY OUTPUT_DIRECTORY BLENDER_EXECUTABLE`

Append `OUTPUT_DIRECTORY` as the final argument after GROVE to the existing
`tools/forestscene-serve.mjs BASE 5351 PROXY RENDER PINEMASK GROVE` command.
For the measured result use the absolute
`parent-20261103-1808/B/ground-material-final` directory, **not**
`ground-material`, whose16-bit height derivative was invalid.
Without this optional package the previous trial remains available unchanged.

The runtime verifies every derivative SHA256 before upload. Six owned textures
use original sRGB/linear roles and authored scales. Normal RGB/roughness alpha
packing bounds sampler use. Pending loads settle and ownership handles
cancellation/late bitmaps; retained textures release through the existing owner.

## Checks and evidence

- New material CPU checks8PASS: every previous terrain attribute/index remains
  bit-identical, bounded coverage, source scales/masks and shader bindings.
- Existing affected ground checks8PASS. Build PASS, existing chunk warning.
- New texture checks verify all six source/derivative receipts and16-bit channel
  normalization. Final leaf relief range1–253; roughness/height means match
  normalized originals within quantization.
- Actual game uses the existing three-view harness, seam/49collision checks,
  full camera/rig/exposure/cascade proofs and double-disposal resource checks.
  Raw parent BEFORE and final AFTER images are retained in1808/B.

Run `node tools/nativebank-ground-material-checks.mjs OUTPUT_JSON` and
`python3 tools/nativebank-ground-texture-checks.py OUTPUT_DIRECTORY`.

The first capture under `after/` passes runtime checks but is not final material
acceptance: the first exporter clipped16-bit height into near-white8-bit.
The exporter now normalizes16-bit channels before resizing/packing; final data
and captures are separate and the invalid evidence is retained.

CPUstrictFAILED/fullrigOPEN/nativeGPUunknown/CGunaccepted remain.
