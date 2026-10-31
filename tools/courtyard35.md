# Courtyard35: one coherent stone setting, development trial only

**Integration retained for review, not accepted: the strict floor-support
gate FAILS.** Build, integrity and the seven-mode load/lifecycle suite pass.
The production solid policy is unchanged; the failed support assertion is
retained rather than relaxed.

## Trust, scope and acquisition

Verified `/Users/liu/Code/wingsoffire-cg-courtyard35-20261101`,
`cg/courtyard35-20261101`, start
`c7b169296af74fe50e7c8f9274e3d57245385030` before edits.
The authorized local base replaces remote Git. No remote Git, recursive agent,
publication, installation, spend, configuration or scheduler change was used.
Only assigned port **5268** is used. Existing `node_modules` is untouched.

Scene31's acquisition log was inspected first. Its Khronos Sponza attempt
stopped at the per-model CryEngine terms, not a network failure. No existing
Sponza mesh was found locally. Khronos's package was not downloaded.

Selected ONE architectural scene: the **McGuire Computer Graphics Archive
Crytek Sponza** distribution. Its exact archive entry explicitly labels
**CC BY 3.0**, credits **Frank Meinl / Crytek, 2010**, and describes
Morgan McGuire's corrections. This is not a claim that Khronos's separate
PBR texture package has that license. No Khronos mesh or texture is used.

- License evidence: https://casual-effects.com/data/
- Exact archive: https://casual-effects.com/g3d/data10/common/model/crytek_sponza/sponza.zip
- Successful anonymous URL: same URL with `?download=1`.
- License: https://creativecommons.org/licenses/by/3.0/

The bare archive URL returned HTTP 406 twice. The explicit download URL worked
without authentication, agreement acceptance or payment. Tinyfish **search**
was used, never its agent/browser commands; its version notice was not acted
on. Read-only page retrieval supplied the license record.

`public/courtyard35/` retains the complete acquired ZIP, original copyright,
OBJ, MTL and all original textures. `ARCHIVE-LICENSE-EVIDENCE.md` preserves
the archive's specific license label; CC legal text and attribution accompany
the files. `PROVENANCE.json` records every original and derived file hash,
material/texture references and conversion changes. The archive supplies no
independent published checksum: these are acquisition-time SHA-256 integrity
records, not a claim that a publisher checksum was verified before download.

## Implementation and reproduction

Default/release entry is unchanged. The separate development entry is:

`http://127.0.0.1:5268/src/assettrial/courtyard35.html?q=high`

Use **Fly over courtyard** to move the original dragon above the setting and
resume the existing playable flight/camera/input loop. Append `&courtyard=0`
for the exact original baseline. No dragon anatomy, shader, production camera,
world solid policy, terrain, tree instance or release placement is edited.

The maintained Three.js OBJLoader converts all **262,267** author triangles,
381 meshes and 25 materials to local core glTF. Runtime uses the existing
GLTFLoader. The 24 base-color textures are retained at source resolution.
MTL diffuse colors map to base color, with metallic 0 and roughness 0.9.
The source bump/specular images remain archived but are not wired to core glTF,
which has no direct equivalent for those MTL channels. This is a documented
material conversion limitation, not newly authored shading.

An integrity test caught that the archive's chain image did **not** contain
the packed alpha described by its overview. The conversion now explicitly
combines each of the three original `map_d` masks with its source color image.
The derived RGBA images retain both coverage classes; originals are unchanged.
No substitute asset or procedural architecture is used.

The whole building is normalized uniformly to 70m maximum horizontal extent,
centered at x=-425, z=400. Its height is about 29.27m. Its floor sits above the
highest sampled unchanged terrain footprint. Eight exact boundary-support
triangles join the low authored floor edges into that terrain. No square
platform, flattened terrain or oversized collision proxy is added.

The trial remains hidden until the unchanged release coast loads and its
262,274 nondegenerate rendered/support triangles are in the existing solid
index. Original collision descriptors return on removal/context loss.
Owned resources are disposed once; credit/button are removed. Fetch abort,
decode failure, timeout and removal cannot expose late models. Resource blobs
are created only after all fetches succeed, avoiding late partial-fetch leaks.

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5268 --strictPort
node tools/courtyard35-masks.mjs
node tools/courtyard35-convert.mjs
npm run build
node tools/courtyard35-integrity.mjs /absolute/integrity.json
node tools/courtyard35-trial.mjs /absolute/capture-output
node tools/courtyard35-safety.mjs /absolute/safety-output
node tools/courtyard35-interior.mjs /absolute/interior-output
```

Run the browser suites serially. They prewarm only the unchanged actual release
boulder files and decode their images before the expensive 1600x900 software
context. The original five-second timeout and coast-success gate are unchanged.
This is not evidence of cold-load reliability.

## Evidence and limits

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/courtyard35`.

`run1/` retains the initial full exterior/flight capture and its cancellation
test failure. That failure was a test wait accidentally awaiting the ready
promise before removing the loading group. The wait now checks promise
existence as a boolean; the disposed-state assertion was not relaxed.
`safety1/` retains the parallel-run coast timeout and actual-surface results.
The first integrity failure exposed the missing chain alpha and was fixed in
the converter rather than weakening the alpha gate. Initial close framing
hit an exterior wall. Those original PNGs remain archived honestly.

`final/` contains corrected matched whole, atrium, original-dragon hero/head
and five ordered fixed-step flight views, with original 1600x900 PNGs,
SHA-256, state, camera/light match hashes, source hashes and draw/resource costs.
These are actual game renders with deterministic simulation, not native input
or a GPU/FPS benchmark. The safety suite queries actual rendered triangle
centroids, body response, floor support and a missing-registration negative.

Actual image inspection found useful authored masonry/roof/cloth detail,
but the finite exterior reads as a large rectangular shell. One interior
camera is obstructed by the authored floor/overhang. The roof can make a busy
background behind the warm original silhouette; the head view faces the sea.
These are integration/art-direction limitations, not an aesthetic pass.

Final load/lifecycle result: PASS, all seven modes, 18 original PNGs and nine
identical camera/light/dragon state matches. Removal and real context loss
each dispose all 444 owned resources exactly once and restore 340,933 original
solid triangles. Release terrain and instance/visibility hashes match exactly.
The whole-view measured draw count is 293 original / 687 trial; submitted
triangles are 3,257,810 / 3,520,085. These are software-renderer resource counts,
not frame-rate or GPU measurements.

Actual surface sampling finds 2,801 centroids, zero misses, maximum distance
about 1.3e-13m. An embedded body moves 5.44m to a clear sampled position.
However, the stricter central floor support sample reports initial normal
y=-1, despite a 5.47m upward displacement and zero final vertical speed.
Its assertion requiring an upward support normal FAILS in
`safety-final/report.json`. Exact surface registration is not sufficient to
claim correct traversal/support inside this multi-level enclosed shell.
No inside-volume heuristic, release collision policy or gate was changed to
hide that failure. This new **courtyard support negative remains OPEN**.

The integrity checker passes 63 archive/original/derived hashes, all 24 texture
dimensions, three RGBA alpha-material requirements and release-bundle exclusion.
The existing production build passes with its existing chunk-size warning.
Scoped source diff checks pass; a whole-asset whitespace check reports trailing
whitespace in the verbatim original OBJ/MTL, which is retained to preserve the
licensed source hashes.

**No CG self-award or release acceptance.** Original five-second coast-load
negative remains **OPEN**. Original strictoutside **7/max1**, membrane and
dense244 occlusion negatives remain **OPEN**. Current exact 12-phase fold
**0/0** is distinct from historical **392/373 expected FAIL**. No headless
timing is reported as native GPU or FPS performance. Parent alone integrates.
