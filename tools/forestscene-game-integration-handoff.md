# Next run: an actual default-OFF native-bank game trial

No more static-only water iterations. This run fixes the foreground refraction band and measures insertion feasibility. It does **not** insert the native scene into gameplay. The next run must implement and exercise the playable insertion, or return its tested concrete blocker.

## Measured coordinate contract

Source geometry is already glTF/Three Y-up. Blender `(x,y,z)` became `(x,z,-y)` during export. Do not rotate the imported scene a second time. Preserve native scale **1**, yaw **0**, all relative actor matrices and original geometry/materials.

Source camera: `[23.155473709106445, .9223032593727112, 47.55979919433594]`.
Its actual terrain triangle anchor: `[23.155473709106445, -.756565442025817, 47.55979919433594]`.
Actual existing-game terrain anchor: `[23, 9.249708660377925, 588]`.

Use one parent translation:

```text
T = translation(-.1554737091064453, 10.006274102403742, 540.4402008056641)
pGame = T * pGLTF
instanceGame = T * C * instanceBlender * inverse(C)
C maps (x,y,z) to (x,z,-y)
```

Both existing terrain world matrices are identity. River world matrix is identity plus Y translation `-.647075891494751`. The river is a sloping authored mesh, not a new horizontal plane. Its complete geometry has 483,328 triangles; original terrain has 131,072.

`tools/forestscene-game-feasibility.mjs OUT BASE_GLB PROVENANCE_JSON` reads only required existing geometry, no image decoding or source writes, then boots the **actual existing107 game** on5351 to sample rendered terrain triangles. Its final report and per-actor manifest are in `parent-20261103-0938/B/game-feasibility-final/feasibility.json`.

The first `game-feasibility/` report only loaded107 without showing it. It is retained as an incomplete activation measurement, not represented as an active-collision pass. The corrected final probe explicitly shows107, snapshots its state by value, hides it, and checks collision identity/count restoration.

## Smallest surveyed coherent insertion

The report surveys original actor-origin radii8/12/16/22m. **8m** is the smallest surveyed native stream-bank slice containing medium trees, ferns, moss and ground cover:

- 161 original actors:56cover,43fern,51moss,6medium trees,3grass,2small trees.
- **6,688,768 logical vegetation triangles**. Native medium trees are expensive. This is not a production budget or native-GPU performance pass.
- Retain whole selected actors and exact matrices. Include matching authored terrain and river triangles from the same16×16m source rectangle, plus a4m boundary transition ring.
- This has no large-tree canopy completeness claim. Requiring large trees expands the surveyed choice to12m/457actors/8,990,815triangles, almost the full existing slice.
- Existing files total roughly510MB transferred if loaded unchanged. Runtime filtering does not reduce transfer/decode costs. Reuse those files for the first bounded local trial; do not call that a deployable asset budget.

The manifest records exact actor names, source materials, matrices, family and triangle counts. Triangle-overlap counts are in the final receipt; they are planning counts, not a clipped/stiched mesh export. Whole-actor crowns can extend beyond the origin selection radius.

## Terrain and collision are the insertion boundary

Nine measured12m-anchor samples in the initial probe differ by **-.80537 to +.94109m** between translated native terrain and existing game terrain. Even matching the center does not align the banks. The final8m probe records its own nine heights. An overlay would bury some native ground/water and float other portions. Do not reseat individual native plants to hide this.

Implement one terrain lease that replaces the matching game terrain triangles with the transformed native patch and a conforming transition ring. Preserve exact original geometry/index and restore them on OFF/dispose. Keep one visible terrain surface; source river is visual water, not a second terrain collider. Reuse the conforming shared-edge approach in `canopysource95-terrain.js`, but its old .035m visual-only displacement is **not** sufficient for this bank replacement.

Exact interfaces:

- `__world.map.terrain`: rendered terrain Mesh. `triangleSampler97` samples its actual indexed triangles. `map.heightAt`/`__ground` are not equivalent, with measured differences at sample points.
- `createCollision({terrain,sources,radius:3.4,iterations:12})`: the ground envelope is baked at construction. Changing a height callback or visible mesh alone does not update it.
- `collisionOwner107` in `canopysource107-rocks.js`: one complete prepared replacement index, descriptor ownership guard, same collision object identity, atomic show/hide and exact restoration.
- `createCanopy64` prepares107 after `world.collision.assetsReady`; its existing context-loss handler disposes the trial.
- `FlightDynamics._groundAt` first calls `collision.contactHeight`, then its captured `ground` callback. Updating the complete collision envelope reaches player/NPC flight without replacing the collision object. `actions.js` and other captured ground callbacks still need explicit review; assigning only `map.heightAt` does not rewrite captured functions.

Do **not** stack a second independent descriptor-swapping owner on active107. Extend/combine its prepared owner to include the joined native/game terrain and native solid sources. Save the old descriptor set before activation; reject foreign changes. Retired render roots and their collider triangles must leave together. Preserve107's existing outside rocks/marks and optional trunk ownership exactly once.

Collision baking in `collision.js` traverses every Mesh, does not filter foliage/water by transparency, and does not expand `InstancedMesh` instance matrices. Therefore:

1. Pass an explicit **solid-only** group of ordinary collider Mesh views with the correct per-actor world matrices. Share original source geometry, do not render duplicate collider meshes.
2. Exclude river, needles, fern, moss and grass. Do not bake57 render batches as57 untransformed objects.
3. Identify native trunk/rock primitives from source material/mesh provenance. If a native mesh cannot separate trunk from foliage, record that blocker rather than treating its entire canopy as solid or silently pass-through.
4. Build the combined terrain envelope from the same joined triangles the renderer uses, including the seam ring.

## Smallest implementation and actual play proof

Add a separate explicit **native bank game trial** control/factory to the existing default-OFF `canopysource64.html` / `canopysource64-game.js` dev entry. No production boot request. Prepare resources while hidden; source decoding, clipping, instancing and collision baking must finish before atomic activation. Keep current107 as the reversible reference, not a claimed artistic success.

Reuse `instanceAuthoredRenderScene` for render-only native actors. Reuse the corrected river translation on the original river triangles. Its fixed probe, sampled bed depth and analytic ripples remain approximations. Its cached transmission-target disposal currently assumes the isolated renderer has no other transmissive owner: check the game materials and give shared targets a safe owner before using that cleanup policy in-game.

Required next-run proof is **gameplay**, not another orbit board:

- Real player input through the bank at native scale, with existing game lights/camera controls and warm dragon. Do not move the camera, lights or dragon just for screenshots.
- Cross bank and transition boundaries, graze trunk/rock surfaces, then land/take off where supported. Confirm visible solid/collider fit and retired-surface absence.
- Exercise show/hide, load failure, cancellation during real parse, context loss, repeated disposal and OFF reference restoration. No late resources or foreign collision owner.
- Retain the existing radius/iteration/tolerance contract. A3.4m sphere crossing is not continuous full-rig/wing clearance proof.
- Measure actual draw/triangle/resource deltas and frame timings. Native GPU remains unknown until actually measured.

If the heavy actor set, source trunk separation, or coherent terrain/collision seam prevents a bounded playable trial, finish the safe subset and report that exact blocker. Do not substitute another static render or CG self-award.

## Source and delivery constraints

Source is the already acquired Poly Haven Pine Forest, CC0-1.0, Rob(insiderrr) linked project and published component artists. Official/license URLs and immutable archive/render-slice hashes are copied into each feasibility receipt from the existing provenance. No new assets/downloads, source overwrites, dependencies, camera/light retuning or deploy were used here.

Parent remains sole integrator/publication owner; collector owns delivery. CPUstrictFAILED / strictOutsideOPEN / fullrigOPEN / nativeGPUunknown remain.
