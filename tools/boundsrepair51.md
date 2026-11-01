# Boundsrepair51: bounded registration repair, original gate still OPEN

The unchanged `contact9-bounds-regression.mjs` remains **FAIL** at line63→28.
This is not a green release or CG acceptance result.

## Two distinct findings

1. The original test changes only one duplicated pole/seam vertex of an
   indexed sphere. That tears its welded boundary (four unbalanced directed
   edges). Historical `6efe47e4` infers containment anyway; trusted base
   `fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b` rejects containment for open
   components. Fresh geometry and fresh caches reproduce the same difference.
   Nearest-surface distances agree. Geometry-only mutation reproduces it;
   transform-only mutation does not. No original assertion has been changed,
   skipped, relabelled or made expected-pass.
2. A genuine registration invalidation defect exists independently: registering
   a mesh/subtree after an unrendered ancestor transform uses the ancestor's
   stale `matrixWorld`. `updateMatrixWorld(true)` updates descendants but not
   ancestors. The two owning bake sites now use `updateWorldMatrix`: terrain
   updates ancestors and itself, solid subtree baking also updates descendants.

The index remains an immutable registration snapshot. Editing a live source
does not magically refresh an existing index. Existing lifecycle writers,
including coastal vegetation, rebuild through `createCollision` and copy its
public descriptors onto the shared collision owner. The repair fixes that
existing registration boundary, not arbitrary dynamic-solid swept motion.

Geometry stamps already include attribute/data/array identity and version,
counts and index identity/version. Solid stamps also include world matrix,
cell size and component offset. Topology is geometry-versioned. Bucket bounds
are keyed by immutable bucket arrays; merged arrays replace rather than extend
cached arrays. No bound, component, triangle, cover, support threshold or
containment rule was removed.

## Reproduce

Run from this trusted worktree:

```sh
node tools/boundsrepair51-diagnose.mjs
node tools/boundsrepair51-regression.mjs
node tools/contact9-bounds-regression.mjs # still FAIL, original gate retained
```

The new regression pins trusted-base red/current green for parent movement
with and without simultaneous complete closed-geometry edits, for both solid
and finite terrain registration. Old immutable indexes remain negative.
Closed geometry-only edits match a fresh-geometry reference for containment,
nearest and projected sphere displacement. A deliberately version-blind cache
is killed. Open finite surfaces still collide without acquiring containment
or support outside their footprint.

For actual-game evidence, serve only `127.0.0.1:5302` with strict port binding:

```sh
node tools/boundsrepair51-game.mjs /absolute/evidence/game
node tools/boundsrepair51-verify.mjs /absolute/evidence/game
```

The browser-only fixture adds one opaque finite box to the scene, registers
the actual mesh, warms its index, moves its parent48m without rendering, and
rebuilds using the existing descriptor-replacement lifecycle. The actual
player/controller and all original world sources remain active. No actor
teleport, abort, production camera/main/dragon/material edit, hidden solid,
or collision exemption is used. The fixture's own test material and inspection
camera are not production source changes.

The browser compares trusted-base and candidate registrations at the changed
solid's real centre, then runs the actual fixed-step controller and trusted A
input. Five original1600×900 captures retain full poses, world transforms,
sorted per-mesh witnesses, source hashes, image hashes and camera state.
The independent verifier clips all79,088 actor triangles against the finite
60×80×2 box for each saved pose. It also shifts the saved complete contact pose
2m toward that box as an explicit red control. These are discrete observations,
not proof of every intermediate pose or dynamic-solid continuous collision.

## Retained limits

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/boundsrepair51`.
`game/` retains the first numerically passing but visually obstructed captures.
`game-v2/` retains a failed Unicode data-URL adapter attempt, with no captures.
`game-v3/` is the final visible capture set and finite verification.

The original release gate remains red because its oracle crosses the later
open-shell containment contract, not because the bounds cache is stale. A
decision about that contradictory historical oracle is left to the parent;
this change does not weaken it to manufacture a green result.

Current exact12 fold0/0 remains distinct from historical392/373 expectedFAIL.
Original strictoutside7max1, membrane and dense244 occlusion negatives, and
tight slope contact remain OPEN. No slope study was repeated. Headless Chrome
SwiftShader is not native GPU/FPS evidence. Source remains uncommitted;
the parent alone integrates and publishes.
