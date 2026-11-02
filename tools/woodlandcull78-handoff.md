# Native woodland spatial culling78

Default-OFF `#cull` / `{woodland78:true}` reuses77without changing its floor.74–77 remain separate. No new tree, fern, camera, lighting, shader, collision or gameplay assignment.

## Cost diagnosis

Complete native authored B LOD2 is54,927triangles per tree: bark8,088; trunk24,789; twigs17,920; dead branches4,130. The200actor parcel therefore has10,985,400resident native-tree triangles, not200draw calls. Its four source-material InstancedMesh batches each have one parcel-wide bound. Three.js submits every instance in a batch when that aggregate bound intersects the view.

Completed77whole cost15,854,395submitted triangles comprises12,389,464trial triangles and3,464,931other scene triangles. The resident trial contains10,985,400background tree triangles,1,027,712for eight nearLOD1trees,74,784for the inherited48ferns,299,136for192additional ferns and2,432floor triangles. Instancing reduces calls, not triangles per instance.

Existing licensed assets are Poly Haven Fir Tree01, Rico Cilliers/Rob Tuytel, CC0. Native B LOD2 GLB29,160,868bytes, geometry buffer views3,465,530bytes, SHA256 `1df7c43e3bb13cc08e11807cef2c52051f0459b2480a3928425916a08ceaeafb`. B LOD1 is128,464triangles, so it is not a cheaper distance fallback. No established lower complete authored B runtime asset is available. The acquired author inventory reports A/B/C LOD0/1/2; a stripped/decimated C variant is not a faithful B LOD3. No download or arbitrary simplification.

## One bounded implementation

Partition the four native batches by existing actor world X/Z into64m cells.18occupied cells produce72batch objects. All800primitive instances retain exact float32 matrices, geometry/material identity and51,200matrix bytes. Resident geometry/triangles remain unchanged. Old four instance buffers are disposed once and removed from owned resources; new buffers are owned and disposed once.

This reuses the static cell/InstancedMesh/computeBoundingSphere pattern in `src/rendering/coast-shadows.js` and Three's ordinary per-pass frustum culling. No new per-frame callback, distance switching, fade, visibility override or renderer patch. Native castShadow/receiveShadow flags are copied, not globally changed. Current native source batches do not cast shadows; no shadow gain is claimed.

Expected tradeoff is fewer submitted triangles for outside-view cells, with more draw calls and batch objects. It is not occlusion culling: obscured trees in camera-intersecting cells remain submitted. No memory/FPS claim.

## Focused evidence

Fresh root `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1508/B`.

- `risk.md`, initial `result.md` / `completion.json` written during CPU-only window, before600s.
- `cpu.json` / `cpu.log`: exact GLB topology/resource evidence, exact actor matrices and shared source objects, every member sphere enclosed by its cell sphere, zero false culls using eight reused77camera states,1197baseline tracked files outside four trial owners byte-identical. These CPU camera checks are not represented as newly traveled frames.
- `run-owned.mjs`: evidence-local bounded orchestrator. No browser/server before720s, A closed-ownership marker and absence of another headless parent capture. Unused loopback5351required. Actual browser watchdog905s, child bound910s, build/cleanup/final report before950s even if proof fails.
- `browser/browser.json`: actual1600x900whole/ground77/78originals and strict bit-identical SHA gate; original hero/body/light/floor/actor/fern state; real trusted24step turn, M/Scarlet atlas,12resumed advances; eight ordered states compared with completed77route. Every stepped camera checks conservative actor/cell bounds and exact canonical matrices, not only endpoints. Render calls/triangles reported separately from resident geometry.
- Actual OFF/dispose checks retain original terrain/forest/collision identities; new cell batch resources dispose exactly once.
- `completion.json`, `browser-done.json`, `owned-run.log`, `build.log`: measured outcome, any failed/incomplete proof and exact cleanup. No broad test matrices or unrelated reruns.

Commands:

```sh
node tools/woodlandcull78-cpu.mjs "$OUT"
node "$OUT/run-owned.mjs"
```

The orchestrator runs the sole actual browser proof with `tools/woodlandcull78-browser.mjs "$OUT/browser"` and one final production build. Existing77route states are reused explicitly, not rerendered as a second travel run. A missing/occupied release blocks new browser work, rather than contending.

Acceptance is conditional on completed actual browser proof. CPU bounds alone do not establish rendered fidelity or no popping. Even if all bounded checks pass, no general shimmer/CG/native-GPU/FPS acceptance is claimed. Historical75/76/77report timing failures and prior visual negatives stay intact. Parent remains sole integrator/notifier.
