#84small coastal tree realtime feasibility proof

Prepared base b1e6065c83fe902f82b721d290a74b829797b8a5. DefaultOFF `woodland84:true`, inspector coastal84. Parent alone accepts/integrates/publishes; no workers/downloads/settings/purchases/messages/remote actions.79–83and full source retained.

Failed premise: the native5.027m coastal tree was assigned the14.078m fir role at(28.5,579), removing its tall crown at1.6Mtriangle cost.84retains that exact fir and all other208baseline trees, adding just one native-scale smaller tree at(14,607), yaw1.1. Total209trees,200background+8near firs+1small coastal tree;192+48ferns unchanged. Addition happens after79composition, so floor anchors and fern transforms remain exact. No stretch, root warp/burial, clast rings, terrain/light/dragon/collision edits.

## Installed pipeline

Inspected local source/cached official format inventory first: only original Island Tree glTF/GLB LOD0 is acquired; no local authored lowerLOD/Blend. No acquisition allowed or performed. Node meshoptimizer/@gltf-transform and gltfpack CLI unavailable. Installed Blender5.2.3Decimate modifier API inspected; used maintained COLLAPSE, not a custom decimator.

Original root primitive34787triangles kept byte-identical, including indices/positions/normals/UV. Branches504584→50000; leaves1060032→110000. Complete three-material candidate194787triangles versus1599403original. Sampled nearest-source surface displacement maximum4.30mm branches/13.50mm leaves; not a proof of canopy coverage. Generated normals finite/unit within1.6e-7, finite UVs, original nine image/alpha bytes and all PBR material/texture-transform JSON exact. Normals/UV at collapsed vertices are Blender-interpolated, not claimed source-byte-identical.

Local candidate16644180bytes SHA256a7deae61208400703848584e0e76283023d0766bba65f02876f1e3e4b269fab5. Source66597592bytes SHA256788467f95c17b56da0b48d0ce94bef5197dfde4c9f16fec6a35f13a48b69bf8f retained. Native height5.027m, scale1. Static/no rig. PolyHaven Island Tree01, Rob Tuytel/Rico Cilliers, CC0-1.0: https://polyhaven.com/a/island_tree_01 and https://polyhaven.com/license . All original download URL/MD5/SHA256 and derivative method under public/woodland84/PROVENANCE.json. No runtime hotlinks.

## Actual static and motion evidence

OUT `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1808/B`.

matched84-first contains the first simplified four1600×900actual game-canvas originals, finished before400s. Inspected them; dragon clipping justified one bounded framing correction only. matched84 contains final four originals with small tree and full warm dragon visible together, same camera/time/hero/body/lights/terrain/collision per pair. Original83views retained in prior attempt for continuity; not substituted for84proof.

Visual verdict remains FAILED/not accepted: small tree role and retained fir crown are now explicit; original gnarled trunk/alpha remain recognizable, but reduced crown reads sparse/noisy, pale scan-base edge still exposes the root/grass transition. Meeting200ktriangles does not demonstrate source silhouette fidelity or solve material coherence. Preserve original and this rejected feasibility candidate; do not globally replicate/promote it.

motion84 contains four initial ordered orbit originals but its genuine-flight gate FAILED because inspection was paused. That failure is retained. motion84-corrected explicitly resumes only during a0.1s genuine game advance before each of three ordered camera views, then pauses again. Site proof records exact tree bounds, closest baseline root, rock/hero AABB exclusions, original collision count and local-route clearance. The x38local flight route is24m lateral from the x14tree. Unregistered/passable visual tree still has collider mismatch, an explicit release blocker, regardless of local clearance.

Resident trial12600975triangles versus12406188baseline(+194787). Candidate attributes8927712+indices1828722=10756434bytes. Nine extra1k maps,36MiB RGBA8base/48MiB full-mip estimate, not measured GPU allocation. Supplied matched views add3drawcalls and194787submitted triangles. Renderer counters are not nativeGPU/FPS acceptance.

## Reproduction and checks

```sh
node tools/woodland84-capture.mjs "$OUT/matched84"
node tools/woodland84-motion.mjs "$OUT/motion84-corrected"
node tools/woodland84-lifecycle.mjs "$OUT/lifecycle84"
node tools/woodland84-failures.mjs "$OUT/failures84"
node tools/woodland84-integrity.mjs "$OUT"
```

LOD command and exact settings are in decimation.log/source-pack.log and tools/woodland84-lod.py/woodland84-pack.py. All Blender operations background/CPU; game evidence is headless Chrome ANGLE SwiftShader, not nativeGPU.

Final receipts record2matched-state gates,14affected lifecycle gates,4new-source defaultOFF/HTTP/decode/unchanged5s-timeout gates; source normals/UV/material/alpha/root checks, exact208baseline actors/240ferns and1240baseline files outside3owners byte-identical. Ordered motion/site behavior gates are separate from static equality. Unrelated suites reused, not rerun; mutator unavailable. One final build, existing chunk warning. Cleanup/browser-done and final outcomes/timing in completion.json/result.md.
