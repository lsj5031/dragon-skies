# Kenney Nature Kit, native-scale development study

Opt in at `http://127.0.0.1:5243/?q=high&sceneAsset=nature-kit`.
Default OFF. The production build excludes the loader, selector and entire kit.
The existing rejected `sceneAsset=landform` trial remains unchanged.

The current official page, https://kenney.nl/assets/nature-kit, obtains fresh
download URLs through its public `download-link/6173736574732f6e61747572652d6b6974`
GET. An older guessed static archive URL returning HTML did not mean the kit
was unavailable. Exact actual download URL, response headers, ZIP magic and
SHA256 are retained in `public/asset-trial-kit23/PROVENANCE.json`.
Fresh signed links expire; the original acquired archive remains locally.

Kenney's complete original ZIP is preserved, including 329 GLBs, matching
OBJ/MTL, FBX, DAE and STL models, previews, and the original CC0 license.
All 329 GLBs are also extracted and individually hashed. The archive's
`License.txt` identifies Nature Kit 2.1, while the web page advertises 1.0
and 330 objects. These are source discrepancies, not invented extra assets.
The separate license text has LF/trailing-whitespace normalization only;
its byte-exact original is retained inside the unchanged official ZIP.
No purchase, agreement, install, mesh conversion or new dependency is needed.

Seven original GLBs compose one modular coast study at the already naturally
open `(-380,480)` location: matching cliff blocks, grass/path ground, autumn
oaks, rounded pines and rocks. Materials, embedded palette images, vertex data,
UVs and native scale1 remain authored. Instances are only translated/rotated.
Cliff support tops sit below the path's original0.05m depression so they
do not compete with its faces in the depth buffer. Source meshes are intact.
No release forest clearing, terrain/texture boundary tuning, camera/dragon
solver changes or release object removal is involved.

All rendered kit meshes join the existing shared collision object before
visibility. Failed fetch/decode, 5s timeout, pending-load cancellation,
removal, repeated disposal and WebGL context loss clean up owned resources.
Concurrent loads settle before cleanup. Source-sharing clones dispose once.
Optional acquisition starts only after release assets settle, so it cannot
compete with the existing coast's unchanged 5s loading deadline.
This is a static modular kit, not an authored full scene or animated rig.

```sh
cd /Users/liu/Code/wingsoffire-cg-kit23-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5243 --strictPort
# In another shell, use a fresh absolute evidence root:
node tools/nature-kit-trial.mjs /absolute/output/evidence
node tools/nature-kit-lifecycle.mjs /absolute/output/lifecycle
npm run build
node tools/collision-index-regression.mjs
node tools/nature-kit-integrity.mjs /absolute/output
```

The new headless tests retain real 1600x900 before/after whole, close, orbit
and ordered flight originals. They assert identical camera/time/dragon/control/
light state per pair, unchanged release buffers and exact rendered collision
registration. A missing-registration mutation must be rejected. These are
bounded behavioral checks, not aesthetic acceptance or GPU/FPS measurements.

Historical negatives stay negative: outside7/max1 strict FAIL at threshold0;
original expanded membrane failure; continuity21 dense244 finds original102
and glade54 blocked steps, worst124/124 and284/284, despite glade's four
isolated states remaining0/0/0/0. CURRENT exact12phase fold0/0 is distinct
from historical392/373 expectedFAIL. Nothing here closes those gates.
