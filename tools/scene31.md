# Scene31: complete licensed scene trial, not release acceptance

## Scope and source

Verified before edits: `/Users/liu/Code/wingsoffire-cg-scene31-20261101`,
branch `cg/scene31-20261101`, start
`e2a62f9788579ad8b2eacfef7568b6e01a909fe0`.
The authorized local source replaces a remote. No remote Git operation,
installation, spend, scheduler, native GUI or publication was used.
The existing untracked `node_modules` symlink is untouched.

Existing Poly Haven CC0 trees/rocks, the Kenney trial and the acquired forest
preview board were inspected first. The board contains previews, not acquired
meshes; blocked marketplace previews are not an implementation route.
None of those three previously rejected pages was retried.

Khronos's exact per-model Sponza README identifies Crytek and the **CryEngine
Limited License Agreement**, not the repository's general license:
https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Sponza/README.md
Its license reference points to CryEngine terms. That did not establish the
required unrestricted, anonymous redistribution route for this Three.js game,
so no Sponza model or texture was downloaded. This is a bounded suitability
decision, not a general legal judgment about every Sponza distribution.

The selected maintained Three.js example distribution is **Littlest Tokyo**,
by **Glen Fox / glenatron**. Its actual GLB embeds the author's original URL
and **CC-BY-4.0**. The r180 example independently credits Glen Fox and CC
Attribution. The license expressly allows sharing and adaptation, including
commercially, subject to credit, license link and change indication.

- Original: https://sketchfab.com/models/94b24a60dc1b48248de50bf087c0f042
- Direct download:
  https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/models/gltf/LittlestTokyo.glb
- Independent credit:
  https://github.com/mrdoob/three.js/blob/r180/examples/webgl_animation_keyframes.html
- License: https://creativecommons.org/licenses/by/4.0/

This is a complete authored street diorama, not a forest or a modular kit.
The 4,133,072-byte GLB contains 71 meshes, 214 nodes, one skin, one animation,
141,802 source triangles, and four embedded images: 4096² base color, 1024²
alpha base color, 1024² metallic/roughness and 512² interiors. Material wiring,
each image's hash and every acquired file hash are in
`public/scene31-tokyo/PROVENANCE.json`. Local attribution, CC legal code and
Apache-2.0 Draco license accompany it. The decoder is copied from the existing
Three.js 0.180.0 installation, not a new dependency or a remote runtime CDN.

## Actual game implementation

Development-only, **default off**:
`http://127.0.0.1:5260/?q=high&sceneAsset=tokyo`.
Only assigned port 5260 was used. The task server is stopped at handoff;
the parent may restart it explicitly. The existing production build script
excludes this public trial bundle and the DEV-only import.

The scene is centered at **x=-425, z=400**, on a naturally open coastal
hillside. The nearest original forest instance center is about 174m away.
No tree instance, terrain vertex, landmark, original texture, ocean, dragon,
light, gameplay, camera algorithm or collision algorithm is changed.

The author does not provide a reliable game-meter scale. Uniformly normalizing
the scene to 45m maximum horizontal extent gives about 35.4m author-scene
height. A small fitted foundation follows the actual low upward-facing road
boundaries down into the unchanged ground. It is not a square collision box
or a hidden terrain flattening. Its exact rendered triangles are also indexed.
The road sits 0.03m above the highest sampled footprint terrain.

Eight author primitives are skinned. Registering their raw buffers does **not**
register their actual posed surfaces. The trial freezes their authored pose
using `getVertexPosition`, removes skin attributes, recomputes those normals,
and leaves the animation stopped. Downloaded bytes and author textures are
unchanged. Playing the train/cat animation without dynamic re-registration
would violate the static solid contract, so it is deliberately not enabled.

Visibility stays false until the release coast successfully loads and the
existing exact-triangle collision index includes the entire scene. Empty
registration rejects the trial. The same existing grid/bounds/topology cache
facilities serve these meshes. Original collision descriptors are restored on
removal or WebGL context loss; scene geometries/materials/textures are disposed
once, attribution is removed, and late timed-out loads cannot reappear.

Alpha-masked author surfaces are conservatively indexed as their triangles.
Open shells are not magically watertight volumes. These checks establish
registration, sampled posed-surface queries and a body response, not universal
full-rig clearance through every alley or a new collision algorithm.

## Reproduce and evidence

From this worktree, using only port 5260:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5260 --strictPort
node tools/scene31-trial.mjs /absolute/evidence/output
node tools/scene31-safety.mjs /absolute/evidence/safety-output
```

The first script uses actual 1600×900 Chrome screenshots. It records three
original views and five ordered fixed-step flight/orbit frames for both the
default world and trial. Dragon pose, controls, camera and lights must have
identical hashes at every matched view. This is deterministic real-game
simulation in headless SwiftShader, not a native-input recording or GPU/FPS
benchmark. PNG hashes, state, source hashes, draw/resource costs and progress
are written beside the originals.

It also checks model abort, malformed GLB, timeout, removal during load,
idempotent disposal, and real WebGL context loss/restoration. The second script
queries actual `getVertexPosition` surfaces and tests body contact, then
injects two browser-only negative controls: missing solid registration must
stay hidden, and bypassing the skin freeze must fail the posed-surface gate.
Neither negative control edits source on disk.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/scene31`.
All initial acquisitions, rejected placements, failed and partial runs are
preserved. `final/` contains the final matched capture run; `safety-final/`
contains the posed-surface and negative-control run.

Final checks passed all seven load/lifecycle modes and all three safety modes.
The 16 PNG originals are 1600×900. Eight matched state hashes agree exactly;
release instance matrices/visibility and terrain position hashes also agree.
All 101 owned resources emit exactly one disposal event on removal and on
context loss. Release collision triangle count returns to 340,933.

Measured final cost (headless software renderer, not display performance):

| Measurement | Default | Trial |
| --- | ---: | ---: |
| Whole-view draw calls | 305 | 384 |
| Whole-view submitted triangles | 3,262,063 | 3,409,006 |
| Compiled programs | 52 | 64 |
| Registered solid triangles | 340,933 | 487,306 |

The trial retains 141,802 source triangles plus 4,574 fitted-foundation
triangles. The unchanged index excludes three zero-area source triangles,
giving 146,373 registered additional triangles. Synchronous registration took
about 93ms in the capture run and 96ms in the safety run. This is an added CPU
setup cost, not an optimization or GPU/FPS claim.

Actual posed-surface sampling: 1,489 samples, zero misses, maximum distance
about 4e-13m. The sampled embedded body was pushed 3.73m to a clear position.
Removing registration produced zero added triangles and hidden fallback.
Bypassing the skin freeze reproduced six surface misses and failed the strict
posed-surface gate. These are bounded tests, not all-flight contact guarantees.

Cold 1600×900 SwiftShader runs reproduced the existing release boulder's
five-second load timeout. Runs 1–3 retain those failures. The tests now
prewarm the **unchanged actual release files** and decode their images before
creating the expensive software-rendered game context. No response fixture,
timeout increase, hidden fallback or weakened release-success assertion is
used. The trial itself refuses visibility if the release coast falls back.
Prewarmed evidence is not a cold-load reliability claim.

## Visual decision

The coherent authored architecture gives windows, tiled roofs, shop interiors,
signage, cables, a tram, rooftop planting and layered silhouettes that the
procedural landmark/kit studies did not supply. The original warm dragon and
coastal world remain visible under identical lighting.

This is still a conspicuous, finite **modern Japanese street diorama** in a
fantasy coastal world. The cat sign, road markings, utility poles and tram
are not approved Wings of Fire art direction. The fitted foundation has a
visible raised edge on the slope; the street does not continue into a larger
authored neighborhood. Original procedural forests and terrain remain visibly
less detailed. Static author animation and conservative transparent-surface
collision are explicit limitations.

**Complete scene acquisition/integration proof only. No forest acceptance,
CG self-award, release acceptance, native GPU result or FPS claim.**
