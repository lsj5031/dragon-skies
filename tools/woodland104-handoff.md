# Woodland104: shared native Pine Forest rock material

This default-OFF trial preserves103. It takes the user's collision-safe material fallback, not a hero-mesh replacement.

The failed premise was that unrelated cold coarse large rocks and warm small contact stones become coherent through fern-count/distribution cycles. The imbalance involved two collidable in-parcel boulders, 26 Pine Forest stones, one floor and646ferns. No actor is moved, added, removed or hidden in104.

## Collision and source decision

`coastal-boulders.js` places the original Namaqualand source at60/588,116/568 and10/560. `collision.js` bakes their actual world triangles before making them visible. Replacing a large scan with a smaller/different Pine Forest mesh while retaining that index would leave mismatched or invisible solids.104 therefore keeps every original rendered/collidable geometry, attribute, UV, matrix, visibility and collision function/index.

Only material references on the two in-parcel boulders change while104is shown. Both share the exact original `rock_moss_set_02` material already used by all26small rocks. The third/outside boulder retains its original material. Hide, disposal, context loss, failure and cancellation restore the original references. No original global material is mutated or disposed. No new shader, grading, tint, texture, draw object or geometry is introduced.

The existing source is **Rock Moss Set02**, **Kless Gyzen**, Poly Haven's `pine_forest` collection: https://polyhaven.com/a/rock_moss_set_02 . CC0: https://polyhaven.com/license / https://creativecommons.org/publicdomain/zero/1.0/ . All five original files remain byte-exact,1,942,240bytes; inventory/supplier MD5/local SHA256 are in `public/woodland103/rock_moss_set_02/PROVENANCE.json`. No new acquisition/dependency or source re-export.

Important limitation: the retained large coastal UVs and scale were not authored for the Pine Forest atlas. Shared native PBR removes the cold/coastal-versus-warm/contact material split, but does not supply a native Pine Forest hero silhouette, correct atlas correspondence or physical texel density. The large solid shape and prior contact/soil limitations remain. No CG or native-GPU claim follows from test success.

## Verification

Existing real-game capture/lifecycle/raw-WebGL harnesses are reused. New CPU tests exercise actual Three material ownership, two inside/one outside scope, unchanged geometry/UV/matrices, repeated show/hide/dispose/late-show and invalid-source rejection. Source bytes are independently hashed.

The104lifecycle snapshots all three original coastal meshes, complete geometry attributes/index/UV/world matrices/visibility/depth and original materials. It requires the two large and26small rocks to share one native material while shown, outside material to remain exact, and full restoration in normal, context-loss, HTTP/decode/hold and pending-cancel paths. It also retains the existing11native small-rock/fern PBR/depth/attribute proofs.

Integrity requires same646fern and26small-rock placements as103, no logical/alpha/resource additions, six actual1600×900 whole/ground/root before103/after104 originals, all three before images exact to both prior0438 and current0508parent originals, actual changed after pixels and final-whole parity. Original camera/time/hero/body/lights/terrain/collision state comparisons remain required.

Final checks, cleanup, visual inspection and local commit are recorded in current `parent-20261103-0508/B/result.md`, `integrity104.json` and `final.json`. First progress artifact missed300s and is explicitly retained as a timing failure. Parent browser release was read before source writes/browser ownership. Ports5175/5178remain untouched; no A marker dependency or external publication.

## Final result: technical pass, visual rejection

CPU/source,16lifecycle gates,11native small-rock/fern primitive attributes/PBR/depth, full coastal geometry/UV/matrix/visibility/depth retention and normal/context/fault/cancel restoration pass. HTTP/decode/hold fallback1730/1738/5020ms. All646fern and26small-rock placements remain exactly103;904,380logical/689,720alpha triangles are unchanged. Material assignment adds0geometry/texture/triangles.

All6original1600×900 game PNGs and3camera/time/hero/body/light/terrain/collision comparisons pass. All3before103 originals are exact both prior0438 and current0508parent originals; every after104 differs visibly and final lifecycle whole equals direct whole. RawGL103→104→103 remains263/263/263geometries and42/42/42textures;after243/10,zero live trialtextures. Production build499ms/35modules PASS with existing chunk-size warning.

All3commands/browsers exited0. Owned server143, all5ownedPIDs absent and5351/5352refused at709.953s; actual ownership140.385s (<300).5175/5178untouched.

Personally inspected all3current after104 originals. **CG REJECT, visible regression:** the model atlas falls across incompatible large-rock UV islands, producing conspicuous blue/faceted patches, giant stretched photograph details and discontinuous mineral/moss regions. Matching native material references did not create coherent visual geology. The large silhouette and bare soil/contact problems also remain. This is not a material fix suitable for release, despite passing ownership/collision/source tests.103remains intact and104is defaultOFF. No second material/shader/count iteration was performed.

NativeGPU/CG/continuousfullrig/strictoutside are not promoted. Preserve `CPUstrictFAILED` and all prior negative/failure artifacts. No105count/distribution iteration is authorized by this handoff.
