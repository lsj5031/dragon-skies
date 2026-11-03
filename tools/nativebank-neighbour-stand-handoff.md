# One bounded adjoining authored stand

Baseline `ffad7d838a4603c702958966971b4ae51996d32b`.
Original evidence `parent-20261103-2008/B`, preserved read-only.
Recovery/review evidence `parent-20261103-2038/B`.

`nativeNeighbourStand` is a separate default-false option on the existing
native-bank factory. Normal composed-scene activation remains OFF; the
existing native-grove button does not silently enable this candidate.

## Placement and source

The final target is **western cone408**, world centre
`(0.9451403022,9.8652296066,597.0514526367)`. Only cone408 retires.
Selection is the nearest compatible existing root to `(-5,600)` within
x[-25,8]/z[576,612], excluding5m-expanded original scanned-rock bounds.
With a camera, candidates must pass the existing camera frustum and
terrain/rock sightline tests. This selects a stand, not a new camera pose.
The selected index and world centre are recorded. Only roots within12m
of the selected centre retire under the existing forest-matrix lease.

The replacement is the existing acquired source neighbourhood within4m of
the mature-pine actor. It reuses the already loaded authored-grove geometry,
textures, PBR materials and matching foliage depth materials. Its relative
XZ placement, source species, yaw and scale remain intact under one shared
horizontal translation. Root Y is explicitly anchored to the unchanged
rendered terrain, two centimetres below it. Per-actor source/final matrices
and vertical offsets are recorded. Absolute source placements are NOT
claimed unchanged; original grove matrices remain unchanged.

No terrain, floor/apron, tint, shader, light or shadow tuning. No new asset,
download, dependency, geometry simplification, texture downgrade or geometry
buffer duplication. The existing direct embedded-image decode/missing-texture
rejection is retained.

Exact licensed source remains `1308/B/authored-grove.glb`, SHA256
`31b0e2ff743e9aa4c087e20abb76d53777a6b07be52c76b8fd5f0531b32c1e3a`,
derived from acquired CC0 Poly Haven Pine Forest. Original archive SHA256
`9d08c4883a0b0eac2bd001ef874795d5120889b59e97c52f482cf1da77e42c33`.
Original species/actor matrices are in its adjacent `grove-provenance.json`.
No new derivative or provenance substitution.

## Collision and lifetime

The original procedural forest is intentionally absent from the game's
solid collision sources. The replacement's ordinary rendered wood meshes,
not proxies or foliage, are added to both existing native collision indexes.
They use the same source buffers and final world transforms as rendering.
Foliage remains passable, with the existing alphaHash/depth policy.

The native owner still leases the same world collision identity/descriptors,
terrain/material and forest matrix array. Hide restores the original cone
instances and original collision. Show reuses the loaded stand; final
disposal uses the existing unique resource owner. All stand meshes share
already owned geometry/material/texture/depth resources.

The rainforest egg beam and G pickup semantics are untouched. All three
matched captures have identical beacon state and complete camera/rig/time
proofs. The beam remains visible in the inspected originals. No camera
reframing or intentional indicator deletion.

## Reproduction and checks

After the parent browser release, use the unchanged source server command
with `1808/B/ground-material-final` as its final argument, then a fresh output:

```
node tools/nativebank-shadow-flight-checks.mjs OUTPUT_DIRECTORY --native-only --low-pass --neighbour-stand
```

The existing normal keyboard/cinematic-camera flight harness adds actual
wood-triangle collision probes and keeps its loading, moving CSM, exact
hide/reentry restoration and final resource checks. Raw approach/turn/
departure frames retain the actual complete camera/rig/time proofs.

`tools/nativebank-neighbour-stand-checks.mjs` adds8focused source-sharing,
relative-placement, root anchoring, matching collision and matrix-lease
fixtures. Existing image ownership checks6PASS; production buildPASS.

Final candidate independently replayed by the parent:
`2038/independent-game/checks.json` PASS15/138.871s;20wood-triangle
collision probes, maximum error1.1542561166516583e-13m. Exact hide/reentry
restoration and448/448resource release, live0,73images closed.
Zero failed requests; only two attributed favicon404 responses.
`2038/independent-fixed/fixed-advancement.json` separately reports
`OPT_IN_CANONICAL_FIXED_ADVANCEMENT_PASS`, explicitly not continuous/fullrig
certification. Recovery reuses these accepted checks rather than rerunning
the browser for timing.

## Actual visual result and cost

Inspected all six original1600x900 images in `2008/B/before/` and
`2008/B/flight-retry/`, not just thumbnails or metrics.
`2008/B/comparison-retry.json` proves exact full camera/rig/time and beacon
state. Pixels changed over2 levels: approach241,336; turn0; departure0.
Approach replaces the opaque left-edge cone with a sparse leaning authored
pine and nearby fir sapling. The finer branch silhouette and exposed ground
are a local change. They do not establish a denser or more consistent
whole-scene forest. Turn and departure do not improve.

The two actors are `grove_0209_pine_04` and
`grove_0430_fir_sapling_medium_a`. Shared XZ translation is
`(-14.7986131310,13.9523277283)`; root Y offsets are
`0.2983669667` and `0.2718961652`m respectively.
**Added logical render triangles:7,653,441**, including120,638wood triangles.
No new geometry/image buffers, but additional ordinary draw calls,
triangle rasterization, shadow-pass work and CPU wood collision records.
Actual GPU triangle submissions depend on culling and passes. Shared
buffers are not a rendering-cost reduction or a native GPU/FPS result.

## Preserved failure and interruption

The earlier eastern target1091 near(60.440,554.764), also hiding1287,
passed mechanics but changed0pixels in all three views. It was rejected
as an invisible visual trial. Its `2008/B/flight/` and `comparison.json`
remain intact. They are not the final candidate.

The2008retry passed but the run was interrupted before a commit, leaving
the source preserved dirty. Its server5164 terminated with exit143
(requested SIGTERM); completion was recorded in the session, not as a
successful server exit. Commit/report900s and cleanup1050s targets were
missed; final server termination occurred at about1127s. Recovery verifies
the unchanged candidate, corrects this formerly stale handoff, and commits
it without rewriting the first attempt or its timing history.

No further art/performance edit is justified by this evidence alone.
The added actors occupy different world transforms, not demonstrated
coincident duplicate draws. Instancing would not remove their triangle
cost; deleting the source actor, lowering authored geometry, disabling
shadows or recolouring the world would change the accepted trial.
Next integration blocker is an accepted scene-wide art direction and
native-GPU frame budget for adding7.65million triangles to replace one
cone, including a measured optimization that preserves required appearance.
Keep the candidate OFF pending that decision and full-rig safety work.

SwiftShader/nonforeground. CPUstrictFAILED/fullrigOPEN/nativeGPUunknown/
CGunaccepted remain. Local approach detail is not overall CG acceptance.
