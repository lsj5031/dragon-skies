# Woodland88

Opt-in `/src/assettrial/canopysource64.html`, **Load contiguous woodland ground88**, then Show. DefaultOFF; no87 tree in88. Retains208 baseline trees and240 ferns at exact previous transforms, terrain positions/normals/indices and collision. Previous experiments remain accessible.

The rejected shared premise was that changing one self-contained tree on uniform lawn could repair scene coherence.88 instead replaces four79 transparent floor overlays with one continuous soil/grass material on the original terrain under the eight near firs. No extra tree, ground mesh, disk/ring, root warp, extra burial or collision change.

Existing licensed maps, native scale: ambientCGGrass0011.4m and PolyHavenGrassPath2, RobTuytel,1m. Unmodified diffuse/normal/ARM. Two source phases, one35degree rotation, share the actual map-derived phase blend and corresponding derivative normal frames. Grove boundary follows the near-tree convex hull, softly blended using the source grass map. No diffuse tint/saturation adjustment. Source URLs, CC0 and local hashes: `/woodland88/PROVENANCE.json`.

Physical contact uses the original solar light unchanged, ThreePCFSoftShadowMap2048, fitted to the bounded grove. Owned flags/settings/target restore exactly on hide/dispose/context loss. No camera, flight, global solver, tone mapping or light-direction/color/intensity change.

## Evidence and limits
Parent2008/B: final88 whole/ground and root88 closeup,6 unmodified1600x900 originals,3same-state gates. Rejected orange ForestFloor and aligned single-phase soil captures retained in capture88/soil88.

Actual closeups show coherent soil beneath the retained root spread and real trunk/fern/rock shadows. Whole-scene boundary remains too regular; distant woodland and coarse-rock fidelity mismatch remains. This is a concrete environment-composition delivery, not complete aesthetic/release acceptance.

## Costs/checks
- Resident triangles12406188→12387032, minus19156overlay triangles.
- Remove four masks16MiB and three unused ForestFloor maps12MiB RGBA8 base/16MiB mip estimate. No extra source image/geometry.
- One2048 shadow target16MiB color plus approximately12–16MiB depth; implementation-dependent estimate.
- Whole all-pass rendering454→548calls,14497944→17197175triangles, including shadow pass. NativeGPU/FPS unmeasured.
- Focused lifecycle16PASS: exact208/240matrices, terrain/collision restoration, actual nonempty depth target, unchanged sun, show/hide/reshow/dispose/context loss/404/decode/5s timeout/cancel. Existing86owner and global collision module unchanged.
- Repro tools: woodland88-capture.mjs OUTPUT [--root], woodland88-lifecycle.mjs OUTPUT, woodland88-integrity.py B.
- One final production build only. Mutator unavailable; unrelated suites not run.

First matched images before400s. Local facility investigation exceeded90s by approximately2s; report this failure, not a relaxed gate. Parent alone integrates/publishes/notifies.
