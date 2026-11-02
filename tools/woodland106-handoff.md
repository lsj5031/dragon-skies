#106: remove atlas charts from large-rock sampling

105is technicalPASS/CGREJECT/defaultOFF;104rejection and103preserved. Failed premise removed: average Texture.repeat makes a tileable set seamless across two unrelated large-rock atlas charts.106calls103directly, never105mapping, and samples world positions instead. All646ferns/26native small rocks/other plants and collidable geometry remain untouched.

## Facility/source review

Read shared engineering instructions and inspected existing96mapping, installed Three0.180.0 `TriplanarTextures.js`, WebGL normal/AO chunks and examples/materials before implementation. Maintained triplanar is TSL/NodeMaterial only, not a drop-in for this WebGL MeshStandardMaterial renderer. A renderer/dependency replacement is unnecessary scope.106uses a minimal guarded WebGL shader-hook adapter of its XYZ/abs-normal blending and **reuses the installed maintained derivative tangent-frame function**, rather than copying an unrelated bespoke normal algorithm.

Same acquired **RockFace03**, Dario Barresi/Rico Cilliers, official https://polyhaven.com/a/rock_face_03 , CC0 https://polyhaven.com/license . Three source JPEGs2,867,111bytes unchanged; exact download URLs/MD5/SHA256 in `public/woodland105/PROVENANCE.json`,106mapping attribution in `public/woodland106/PROVENANCE.json`. No downloads/spend/dependencies/assets substituted; native27m physical scale unchanged.

## Mapping and ownership

World positions after modelMatrix, divided by27, give yz/zx/xy projections. Absolute normalized world surface normal weights follow installed Three. Diffuse and ARM use identical coordinates/weights. Each original OpenGL normal sample is transformed with Three's derivative TBN **for that projected plane** into the same view-space basis, with native double-sided handling; only then blend/normalize. Atlas normals/tangents do not orient the new samples. Standard roughness/AO/specular-occlusion and PBR lighting remain; no tint, count, displacement or light edit.

Original indexed geometry identity, all attribute/index/UV bytes, matrices, visibility and depth stay exact. Only two in-parcel materials change while shown; one shared trial material/3textures replaces105's2materials/6texture objects, still3GPUimages. Third/outside root and26small native rock materials remain untouched. Restore originals before disposal/context/fault/cancel resource freeing.105source-loader extraction retains105behavior; prior mapping still selectable and defaultOFF.

Triplanar removes atlas UV cuts, not every possible artifact. Axis crossfades can soften/ghost cracks. Existing hard geometry normals, shape, ground contact and overall composition remain. Actual game images decide gain; nativeGPUunknown/unmeasured, no GPU or CG promotion from tests.

## Proof

New CPU/source tests verify original MD5/SHA256, world-space shader hooks/native AO, maintained frame,18signed-face/camera basis cases, no geometry/UV/matrix edits, two inside shared/one outside original, idempotent restoration and4owned resources. Existing105CPU tests rerun after loader extraction. Production build separately from actual inspection fixture.

Reused actual-game harnesses compare105vs106 whole/ground/root with identical camera/time/hero/body/lights/terrain/collision. Lifecycle snapshots all3coast meshes/attributes/index/UV/matrices/visibility/depth and original materials, checks compiled world and normal-basis shader, then changes each trial texture's repeat/offset/rotation: actual whole PNG must stay byte-exact. Restores transforms and proves normal/context/HTTP/decode/hold/pending-cancel restoration and4once-disposals. Native small11primitives/PBR/depth and103placements stay exact.

Integrity requires six actual1600×900 originals, three before105 exact both0538proof and current0608parent, changed after pixels, finalwholebyte parity, source/placement equality and rawGL105→106→105 baseline return/zero leftovers.

Current0608B `result.md`/`final.json` holds final verdict/checks/cleanup/local commit. No107, workers, Hermes, external publication, remotes, push or deploy. Only5351/5352after current parent marker/PID listener checks;5175/5178untouched. Preserve annotated1.0/canonicalmain and all earlier failures. Wrapper owns exit.json and existing collector delivers. CPUstrictFAILED retained; continuousfullrig/strictoutsideOPEN.

## Final result

Technical PASS: CPU18signed-face/camera basis cases/source3MD5+SHA256/105regression; final runtime-source build489ms (existing chunk warning).16lifecycle gates,11native small primitives/PBR/private depth, all103cover/contact placements, all coastal geometry/UV/index/matrices/visibility/depth/outside material and4once-disposed resources exact. HTTP3573/decode3474/hold5017msfallback, no owner attached. Actual compiled projection/derivative-basis shader and whole-image invariance to repeat/offset/rotation changes PASS.

Six1600×900 original whole/ground/root PNGs and3camera/time/hero/body/light/terrain/collision comparisons PASS. All3before105exact both prior0538and current0608parent originals, all after106changed, finalwholebyte parity PASS.904,380logical/689,720alpha triangles unchanged;0new geometry. RawGL105→106→105263/263/263geometries and45/45/45textures;after243/10,zero trialtextures.106has4owned resources rather than105's8; triplanar uses9texture samples instead of3, not a performance claim.

All3commands/browsers naturally0; owned server143. Cleanup540.214s:5exact owned PIDs42654/42655/42678/42679/42680absent,5351/5352refused, ownership150.913s;5175/5178untouched. First tangible artifact178.140s<240. Integrity584.415sPASS. No new failed run; previous105black-PNG/cleanup and104mapping failures remain untouched.

Personally inspected all6matched originals. **CG REJECT/no convincing net visual gain:** world sampling removes the unrelated-chart assignment and changes stretched crack placement, but linear axis blending softens/ghosts detail, broad block/slab faces remain dominant and root-view rock/crack readability is not convincingly better. Large silhouette/contact/bare uniform soil and small-rock/log grounding are unchanged. Correct coordinate/basis tests are not art acceptance.106defaultOFF,105and103preserved; no extra repeat/tint/density edit or107.
