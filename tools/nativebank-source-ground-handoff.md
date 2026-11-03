# Bounded authored ground patch

The visible target is the long diagonal slope in the actual oblique game view.
The old ring joined distant perimeter vertices with long earcut faces. The
rejected premise was to preserve every old sewn segment while repeatedly
refining toward an incompatible nonlinear target. This change does not retry it.
The earlier analytical counterfactual is not used as proof of a visible defect.

## Structural correction

For the default-OFF grove only, clip the existing authored terrain triangles to
the same outer22m square. Preserve the original exterior and conform both sides
to the union of original/authored outer boundary cut points. Original terrain
owns outer seam heights. There is no earcut annulus in the new variant, adaptive
iteration, unrelated grid subdivision, extra barrier or new asset.

The unchanged contact field blends original height with actual authored height
at each final stored world XZ. Sampling after Float32 coordinate storage avoids
a measured13.35micrometre height discrepancy. UVs/material parameters, tree
geometry/matrices, arrangement, shadows and default-OFF configuration are not
retuned. Normals follow the changed physical surface through the existing path.

The actual visible terrain is used to build its collision index. The original
exterior slabs keep their existing subtraction/restoration behavior.
The historical old joined geometry/index remains available through
`setGroundTransition(false)`. Re-enabling restores the new geometry, index and
its own topology report, rather than accidentally reporting the old baseline.
The temporary source-patch input is owned and released, not leaked.

## Verification

Evidence: `parent-20261103-1738/B`.

- New `nativebank-source-ground-checks.mjs`:8PASS.6400m² covered, zero cracks,
  original/source buffers unchanged, exterior/root-centre/render-collision
  errors zero. Maximum patch edge1.414m versus40.20m old ring edge.
- Existing affected terrain checks14PASS. Production build PASS, existing
  large-chunk warning.
- Actual scene checks reconstruct the source-patch vertex contract, verify
  finite results, count both sides of the shared seam and query49actual terrain
  ray/collision heights. No synthetic analytic-height claim substitutes for this.
- Raw parent BEFORE images remain unchanged. Matching whole/root/oblique AFTER
  captures and comparison hashes are retained in this attempt directory.

The first `after/` run is **invalid contract acceptance**: a stale topology
report selected the old formula, and serialized NaN became null. The finite
assertion now rejects that. `after-retry/` correctly rejected the13.35micrometre
coordinate-baking discrepancy. Neither run is presented as final acceptance.
The final run is under `final/`.

Run `node tools/nativebank-source-ground-checks.mjs OUTPUT_JSON`.
Run the existing exclusive5351source server, then
`node tools/nativebank-ground-support-game-checks.mjs OUTPUT_DIRECTORY`.
Each browser is hard-bounded239s.

The straight slope is visibly improved, not overall CG accepted. Sparse crowns,
soft contact patches, individual root shapes and original-scene/source style
mismatch remain. CPUstrictFAILED; fullrigOPEN; nativeGPUunknown; CGunaccepted.
