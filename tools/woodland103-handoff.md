# Woodland103: Pine Forest contact rocks and decode recovery

This is an opt-in art trial, not a CG or gameplay release. 101 and 102 remain selectable. Default OFF remains unchanged.

## Assignment and source

The rejected premise was that vegetation placement alone could reconcile the uniform floor, exposed coastal rock feet and pine-root contacts. The imbalance involved one floor material, eight near roots, two in-parcel coastal boulders and 11 actual Karoo shrubs.

103 removes the 11-shrub assignment and its 356,161 triangles. It uses the official **Rock Moss Set 02**, Kless Gyzen, from Poly Haven's `pine_forest` collection:

- Source: https://polyhaven.com/a/rock_moss_set_02
- Official file inventory: https://api.polyhaven.com/files/rock_moss_set_02
- CC0 rights: https://polyhaven.com/license and https://creativecommons.org/publicdomain/zero/1.0/
- Exact five-file inventory, supplier MD5, local SHA-256 and byte sizes: `public/woodland103/rock_moss_set_02/PROVENANCE.json`.
- Total source bytes: 1,942,240. Seven intact forms total 57,647 source triangles. No protected or purchased assets, new dependencies, geometry/UV/PBR edits, tint or authored-source re-export.

The contact assembly uses actual indexed-terrain rock-contour samples and three asymmetric root-flank sites. Each intact rock receives uniform width scaling/yaw and intentional burial of 18% of source height, capped at 16 cm. Every accepted rock has original vertices above and below the actual terrain; maximum exposed height is limited to 1.05 m. This proves geometric crossing, not broad support, natural silhouettes or full-perimeter contact.

The 102 fern plan is not refilled, rerolled or densified. Only three candidates intersecting new contact footprints are removed. Original 96 floor, 208 trees, 240 baseline ferns, supported log, terrain/collision, lights, camera and warm dragon remain unchanged. Rocks are pass-through inspection art, not new gameplay colliders.

## Failure and recovery

`parent-20261103-0408/B/lifecycle103/lifecycle.json` retains the original failure. The first 13 lifecycle checks passed, then a corrupted rough-map JPEG produced `loaded` instead of `fallback`. GLTFLoader can return an asset after a texture decode fails.

The root fix validates decoded diffuse, normal and roughness images at the asset boundary, after resource ownership is registered and before installing the assembly. Missing maps reject the asset through the existing cleanup/fallback path. No test or fallback requirement was relaxed.

The current recovery is in `parent-20261103-0438/B`. The parent froze/captured 103 first and released its browser at 1793634145.089233. A is CPU-only and is not a browser dependency. Source edits afterward only correct stale metadata, extend the default-OFF request check to 103, and make integrity compare current/prior evidence roots. No new visual iteration occurred.

## Checks

Existing harnesses are reused: Vite production build, the 16-gate lifecycle suite, matched whole/ground/root canvas captures and raw WebGL resource cycle. New 103 assertions check the five source files, seven real source geometries on sloped terrain, 11 native primitive attribute/PBR/private-depth partitions, physical terrain crossing, exact 102 fern subset, source cost and six current-parent/prior original PNG matches. No mutation score is claimed; a mutator tool is not exposed in this session.

Recovery passes all 16 lifecycle checks with no page/shader errors and 11 source-exact primitive attribute/PBR/private-depth partitions. Rough-map HTTP failure returned fallback in 1,721 ms; corrupt-JPEG decode returned fallback in 1,659 ms with the new complete-PBR error; held request timed out to fallback in 5,006 ms. Cancellation, context loss, hide/reshow and exactly-once disposal pass. The actual 2048² shadow target contains 775,943 non-clear pixels, not a performance measurement.

Actual composition: 646 ferns and 26 contact rocks, 67 batches. Added logical triangles are 904,380 (147,053 fewer than 102): 689,720 alpha fern triangles and 214,660 opaque rock triangles. Fern source card area is 313.54778705467265 m², not projected overdraw. Fern contact gap is at most 4.75669638788645e−7 m and height above actual terrain at most 0.6932964575527567 m. Rock maximum exposure is 0.8471718119309699 m. Every fern placement is an exact 102 subset in x/z/y/yaw/scale/variant.

Six new original 1600×900 matched whole/ground/root PNGs pass three camera/time/hero/body/light/terrain/collision comparisons. All six are byte-exact to both the retained 0408 originals and current 0438 independent parent originals. The three before102 images also match the earlier 102 proof. The final lifecycle whole image is identical to the direct after103 whole image.

Raw WebGL 102→103→102 memory: geometries 266→263→266, textures 43→42→43. After disposal: 243 geometries/10 textures, no live trial textures. All three commands and browsers exited naturally with code 0. Only the owned server was terminated (143). At 420.671 s all five owned PIDs were absent and ports 5351/5352 refused connection; ownership lasted 144.546 s. Ports 5175/5178 were untouched.

Final-source production build passes in 496 ms with 35 modules and the existing chunk-size warning. The inspection fixture is exercised by the actual browser, not covered by the production bundle alone. Integrity, CPU, formatting and protected-reference checks pass. The 1.0 tag/object and local main remain unchanged.

Reproduce integrity from the repository with:

```sh
python3 tools/woodland103-integrity.py \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0438/B \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-0408/B
```

The final local commit is recorded in the durable result and `final.json`. The earlier failed lifecycle report is not overwritten. No remote, push, publication, deployment or external notification occurred.

## Visual verdict

CG **rejected** by both independent parent review and personal inspection of all three after103 originals. Whole/ground change is small. Root rocks add intermediate scale, but two look placed/floating despite vertex crossings. Small yellowgreen mossy-rock textures conflict with the cold, coarse large rocks. Broad bare soil and hard root/log/rock joins remain.

The failed premise is now that small native scatter automatically grounds the environment: 26 stone actors, including three root-flank stones, against one floor and two large in-parcel boulders. This handoff does not authorize an automatic 104 placement/count cycle.

Native-GPU performance, projected alpha overdraw, continuous full-rig and strict-outside validation remain open. Preserve `CPUstrictFAILED`; source/lifecycle success does not promote those gates.
