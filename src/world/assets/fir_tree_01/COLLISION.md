# Development collision sample

Only the rendered `fir_tree_01_trunk_c` primitive is solid: 12,000 triangles,
with the same node, root inset, meter scale, yaw and world transform as the
visible mesh. No capsule, crown hull, footprint barrier or replacement geometry.
The bark branches, dead branches and alpha foliage remain passable.
The supplied simplified trunk has 168 boundary edges after the collision
factory's 1e-5-meter welding, with no nonmanifold edges. It is not claimed to
be a watertight volume. Surface pushout and the engine's existing winding-based
containment policy are preserved, not replaced by an invisible closed hull.

The existing immutable collision factory builds the index. Development map
glue waits for the world's existing solid assets, then rebuilds that index
with the trunk added, preserving the collision object's identity. Disposal
rebuilds it without the owned trunk before releasing its resources. Rebuilds
reset the factory's private pose histories only at asset lifecycle boundaries.
No flight, collision engine, renderer or production policy is changed.

Loading, failed fetch, timeout and cancellation never register an unsettled
asset. The mature tree stays hidden until registration. Disposal is idempotent.
The non-opt-in forest and earlier saplings are unchanged.

The source trunk's absent UV channel and its original materials are retained.
This closes the development trunk collision obligation, not visual acceptance,
forest-wide readiness, sustained performance or a production-release claim.
