# Rejected branch-only Jacaranda LOD trial

Poly Haven **Jacaranda Tree**, by Rico Cilliers (All), Rob Tuytel (guidance).
Source: https://polyhaven.com/a/jacaranda_tree
License: **CC0-1.0**, https://polyhaven.com/license

This is a local meshoptimizer derivative, **not a supplier-authored LOD**.
The official metadata advertises LODs, but its four glTF texture resolutions
share the same LOD0 binary. Blender/export tools were unavailable locally.

All native leaves, trunk, materials, textures and height are preserved.
Only branches are simplified with locked borders, component anchors and
2 mm absolute attribute-aware error. No triangle cap or disconnected leaf
removal is used. Textures remain in the complete original sibling directory.

**Reject as a useful optimization:** only 406 triangles and 13,804 geometry
bytes saved. This does not solve the prior material or mixed-scene rejection.
Opt-in development evidence only: add `jacarandaLOD=branches` to the existing
`canopy=jacaranda&vegetation=mature` game URL. Native LOD0 remains the control.
No release approval or CG award follows from passing integrity tests.

Exact hashes and provenance are in `provenance.json`. Detailed actual-game
evidence is in the task's `B/canopy10/result.md`.
