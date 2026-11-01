# From-start CPU adapter, partial

Run from the trusted worktree, with a new evidence directory:

```
node tools/fromstart73.mjs /absolute/new/evidence
node tools/fromstart73.mjs /absolute/new/route-evidence --route
node tools/fromstart73-regression.mjs /absolute/new/check-evidence
```

No browser, server, install, network asset download or production source change.
Uses the installed esbuild and Three.js. Bundles actual `src/main.js`, changing
only the presentation renderer constructor, local asset URL resolution and
transient observational exports/counters. The original `main.step` body calls
the real input, tour, world, flight, collision, rig, actions, audio, eggs and HUD.
The real asset loader reads local GLTF/bin/image bytes; original coastal
geometry loads, without replacing its gameplay owner or choosing its fallback.

The Node presentation platform does not implement WebGL compilation/drawing,
render-time environment/PMREM hooks, Canvas2D rasterization, decoded image
pixels, trusted browser events or audio hardware unlock. Image metadata is
enough for CPU GLTF geometry loading, not visual equivalence. Canvas drawing is
counted but not rasterized; image-derived rock material pixel reads return
zero-filled diagnostic buffers. No GPU, CG, FPS or browser equivalence claim.

The route uses the original `covertraversal68-game.mjs` setup, registration and
complete-triangle capture callbacks, extracted with checked anchors. It retains
all original world sources plus the four fixture triangles. It enables actual
posed transactions, contact-aware advancement, exact stance feedback and
compact fold owners. It performs the original uninterrupted step/input sequence,
starting from boot and the original entry teleport, not seven reconstructed
poses. Input events are explicitly untrusted.

Each segment keeps the original 180000ms bound; exceeding it is a failure, not
permission to run a longer second settle. Wall time is checked between complete
production steps, so failure can overshoot by the final in-flight step.
No cache/refit/triangle/sample/gate reductions.

## State boundary

`adapter.json` records hashes, exact owner counts, phase history, unsupported
owners and partial status. `*-pose.json` keeps every visible actor mesh position,
index and matrix, plus the original independent fixture/other-world observations.
`*-boundary.bin` is a Node V8 diagnostic graph: clocks, PRNG state, the complete
reachable dragon/flight/rig/membrane fields, collision previous/history/pending
transaction/exact support, persistent cover caches/tree source identities,
world grids and scene data. Cycles/shared identity and typed-array bytes survive.
Read it with `node:v8.deserialize`.

**This is not a complete, resumable checkpoint.** Functions become named owner
references, not restored executable closures. Missing entries include collision
`history.meshes` and each mesh's saved WeakMap, `supportPrisms`, module
terrain/topology/solid/bucketBounds weak caches, input's held-key Set, stance
nominal root/sole/revision and exact-support wanted/stop closure bindings, other
owner closures, DOM listeners and pending Promise continuations. These are
explicit unsupported restart owners, not empty equivalent state. From-start
replay keeps those real owners live; loading the binary does not.

## Checks and limits

The new focused regression runs two independent startup processes and compares
every visible vertex and mesh matrix exactly. It requires actual movement, all
production owner counts, 70 meshes/79088 triangles, loaded coast and 340933 world
triangles. It reads back the binary and checks data/reference relationships.
A zero-dt main-step mutant must fail despite retaining all function counters.
This is an explicit source mutant; no Mutator tool was available in this run.

The continuous run in `parent-20261102-1138/A/route` reached the retained second
approach with **118595 covers**. All seven retained checkpoints have exactly the
same root, flight controls and cover counts. Full mesh/index/matrix comparisons
are **not bit-exact**: 1–64 numeric components differ per checkpoint, with maximum
absolute difference 3.89e-16. Do not call that exact parity or synthetic
equivalence. See `retained-checkpoint-comparison.json`.

The original floor gate remains failed/not verified regardless of CPU timings.
Strictoutside7max1, membrane and dense244 remain open. This adapter does not
change those acceptance gates.

The single continuous attempt timed out after **234/480 second-settle steps**,
at 180706.226ms (the failed final step overshot the bound). Total observed calls:
955 main steps, 3824 flight updates, 3824 rig applications, 3044 collision
resolves, 956 begin-step calls and 1179 protection calls, including real nested
restoration calls. It did not run second-sustained or outside after that failure.
The route was launched before diagnostic status naming was refined, so its raw
receipt says `UNSUPPORTED_OWNER`; its error and segment status explicitly record
the 180000ms timeout. Current tooling names that case `CPU_ROUTE_TIMEOUT`.
The saved second-approach boundary is 291219218 bytes and retains all four
membrane state objects. That first binary predates the final serializer's fix
to preserve alias identity of unsupported weak-collection/function placeholders;
do not treat those placeholder aliases as exact in that historical binary.
