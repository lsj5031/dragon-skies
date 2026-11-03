# Exact authored ground UVs, bounded runtime correction

The rejected premise was that repeated adaptive edge refinement could preserve
every old sewn segment while converging to a new nonlinear support target.
It chased incompatible constraints and slivers. That helper is archived at
`parent-20261103-1638/B/rejected-refinement-attempt.js.txt`, not shipped or wired.

## Height-contract check

The existing join clips actual native core triangles and original exterior
triangles, then joins their boundary polylines with a constrained ring.
The transition blends **already-joined** height with original height at each
vertex and interpolates those values over the unchanged triangles.
Existing tests establish contacts, outside vertices and collision parity.

The earlier audit instead evaluated an analytical contact field and authored
source height at every interior sample. Its4.581529m maximum,0.772608m RMS,
0.575428m root-foot difference and projected96.8/199.4pixel displacements are
counterfactual comparisons, not proof of a visible geometry defect. The old
handoff's broad “outside support returns original surface” statement is only
established at vertices, not pointwise across long ring triangles. Whether the
desired surface should change remains open. Do not treat the current
implementation as proof that every intended support condition is satisfied.

The independent actual-scene reconstruction checked3362patch vertices:
height and contact-weight contract errors were exactly zero; outer boundary
height error was4.694e-7m. No height correction or root-foot fix is claimed here.

## Runtime change

`createSourceGroundSampler` indexes the actual source triangles in world XZ and
barycentrically samples their actual UVs. The transition uses it inside the
existing patch instead of extrapolating a global affine map from three source
vertices. Clipped source-core UV interpolation is retained. The ring still uses
its existing triangle interpolation, not a newly tessellated UV surface.

The old finite affine coordinates remain outside the zero-weight patch, where
the shader still needs a nondegenerate tangent frame. No positions, normals,
indices, contact weights, material parameters, textures, shadows, placements,
collision geometry, ownership or default-OFF settings change.

## Evidence and checks

Evidence: `parent-20261103-1708/B`.

- New CPU regression fails before the change with non-affine UV error0.215889;
  afterward8checks pass with max UV error2.980e-8. Independent raycaster/source
  sampler UV and height errors are zero. All six non-UV buffer hashes match.
- Existing affected ground checks:8PASS, render/collision error zero.
- Actual composed scene: PASS100.509s;3362UV vertices agree within2.956e-8.
  No shader/page errors; double disposal releases441/441resources, live0.
- Three real before/after whole/root/oblique captures have bit-identical complete
  camera/projection/dragon-rig/exposure proofs and cascade matrices/map sizes.
  BEFORE is the parent's unchanged capture, retained in `before/`; AFTER is
  `after/`. `comparison.json` records hashes and image differences.
- The same analytic-field-weighted XZ UV diagnostic drops from7.411712 to
  0.500806texels. This is not a screen-pixel displacement metric.
- Build PASS, with the existing large-chunk warning.

Run `node tools/nativebank-ground-support-checks.mjs OUTPUT_JSON [BEFORE_JSON]`.
The optional before report additionally checks exact non-UV buffer hashes.
Run the existing source server on5351, then
`node tools/nativebank-ground-support-game-checks.mjs OUTPUT_DIRECTORY`.
Each browser is hard-bounded239s. Use exclusive ownership of5351.

Visual review: texture alignment changes, especially in the root view, but the
soft patches, straight/stretched slope, sparse crowns and overall style mismatch
remain. This is not CG acceptance, a geometry-support correction, native-GPU
certification or continuous full-rig proof. CPUstrict remains FAILED;
strict-outside/full-rig OPEN, nativeGPU unknown, CG unaccepted.
