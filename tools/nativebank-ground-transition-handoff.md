# Contact-backed grove ground transition

This replaces the grove's square native/game material assignment with one
continuous ground owner. It stays inside `x=[1,45],z=[566,610]`.
The normal game and eight-meter bank remain unchanged by default. The grove
itself remains a default-OFF inspection trial.

`nativebank-ground-transition.js` builds a compact support field from the1670
existing authored actor contacts, with1.2m tree support pads,0.65m understory
pads and2m smooth falloff. The union follows the existing occupied distribution;
there is no noise, new placement, vegetation redistribution or density change.
All support lies inside the current outer footprint.

The same field controls actual ground height and the interpolated
`groveWeight` material attribute. Original height/colors/normals come from
barycentric sampling of the actual original terrain triangles, not the flight
controller's analytic ground. Tree support pads preserve original native
grounding. Outside support, the original surface and its attributes return.
The rendered joined geometry is the very geometry used by the collision owner.
No overlay, invisible collision skirt or giant seam-hiding props are used.

The single material clones the maintained scene terrain shader, reusing its
world-space tangent-frame facility. Inside support it samples the existing
source terrain albedo, normal, roughness, metalness and AO textures with their
existing UV transforms. Source plane UVs are projected from their actual
world/UV coordinates. The adapter uses the scene's standard PBR transport,
not an exact translation of the original Blender/Cycles ground shader.
Source tree geometry, occupied matrices, PBR materials and density are untouched.
No source textures are downloaded, replaced, tinted or newly owned from the game.

`trial.setGroundTransition(false/true)` atomically switches between the previous
d476480 terrain/index/material and the new transition for matched inspection.
The previous variant is retained only for truthful A/B proof. Both variants'
owned geometry and the new material release on disposal; borrowed original
materials/textures are never disposed. Hide/dispose still restore the exact
original terrain/material/collision descriptors and forest matrices.

## Verification and evidence

Evidence is `parent-20261103-1438/B`.
`game/checks.json` contains the full actual-game seven-check run, PASS in
161.614s, including the ordered real S-key route. It saves the actual previous
whole/near/oblique views as `d476480-before-*.png`, paired with
`grove-after-*.png`; view/time/complete dragon rig/light/environment/exposure
proofs match exactly.49boundary render/collision probes have maximum error
1.865e-13m. All55tree ground supports agree within6.907e-6m.

That first visual pass exposed an angular green rim: recomputing normals changed
lighting even at zero transition weight. The final correction restores original
sampled normals at zero weight and blends to the computed transition normals.
The failing first-pass images are retained. The focused final run is
`boundary-final/checks.json`; it repeats matched three-view, boundary/wood,
restoration and genuine-leak-control checks without repeating the already
passing route, since the correction changes normals only, not geometry/collision.

New `tools/nativebank-ground-transition-checks.mjs` has8focused CPU checks:
bounded continuous contact field, original/native source immutability, one
material group, source PBR map binding, render/collision agreement, source
support, outside preservation and exact zero-weight original normals.
The existing14terrain checks and production build also pass.
The inherited CPUstrict failure, strict-outside and continuous full-rig open
gates are not replaced by these focused checks.

Run the existing source server with the same base/proxy/render/pine-mask/grove
absolute arguments as in `nativebank-grove-handoff.md`, then:

`node tools/nativebank-grove-game-checks.mjs /absolute/evidence/game --ground-transition`

Use `--boundary-only` only for a focused material/normal correction after a
passing route. Each run has230s soft/239s hard close and one exclusive browser.
The capture clock now tracks the actual dev hook's returned time without
invoking an extra hidden render for every screenshot.

## Visual limit

The hard brown rectangle is replaced by softer, contact-shaped ground regions.
This is a bounded transition result, **not overall CG acceptance**. Sparse dark
crowns, separated brown/green regions and scanned-rock/low-poly/dragon fidelity
mismatch remain visible. The warm dragon identity is unchanged. The original
large scanned slabs and their pre-existing clipped edge treatment are not
remodeled here. Independent final-image acceptance belongs to the parent;
the originals/proofs are provided, and no independent approval is invented.
No subsequent tint/translucency/density loop or speculative remodel is included.
SwiftShader evidence makes no native-GPU performance or memory claim.
