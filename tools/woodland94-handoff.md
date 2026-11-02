# Woodland94 source-height soil

Opt-in `woodland94:true`, defaultOFF. Parent alone integrates/publishes/notifies.
Direct baseline93, initial55546796f3fb6d75959fe196afd8cc349985d516.

Failed premise removed: above-ground wood/canopy components do not supply a forest floor.
The two92bark fragments were removed93;94removes all320green leaves/six batches,
their six geometries/instance buffers/shared material/three maps exactly once.
Supported92log,208trees/240ferns/hero/camera/light/original terrain/collision remain exact.

One new coherent source: **Forest Ground03**, **Rob Tuytel**, **PolyHavenCC0**.
https://polyhaven.com/a/forrest_ground_03 and https://polyhaven.com/license.
Exact original5files/URLs/upstreamMD5/localSHA256 in public/woodland94/forrest_ground_03/PROVENANCE.json.
Original diffuse/GLnormal/ARM unchanged. Pine-needle litter and compact soil, not broadleaf humus.
Already-acquired eye-candy ForestFloor considered/rejected for warm sandy/autumn appearance;
no third candidate or green fallback. Official acquisition completed84.922s, within180s.

OriginalBlend Displacement Scale=.035m, Midlevel=.32; not an invented amplitude.
Original16bit PNG sampled129x129 nearest original pixels, native2m UV,15.625mm spacing.
Sampled source relief19.154mm. Runtime triangulation follows only inside one irregular root polygon.
Source-height minimum translated to original ground+1.5mm;14cm smooth geometric edge taper
ends at that seam. No displacement shader, tint, texture-only fake relief, global terrain warp,
extra woody props, terrain/camera/light edits, or arbitrary triangle budget target.
Generated normals follow actual geometry, original normal map retains finer needle detail.
The geometric connection is real; material boundary may still be visible and requires image judgment.

Collision consequences: original gameplay terrain/collision identities/functions/count340933 unchanged.
Visual soil rises at most20.654mm above the old gameplay ground. Patch is passable art, not a new
collider. Retained log passability/fullrig safety remain explicit pre-release blockers.
No nativeGPU performance assertion. More triangles are not automatically higher quality.

Reproduction:
`Blender --disable-autoexec --background --python tools/woodland94-source.py -- SOURCE OUTPUT`
(headless existing Blender, no autoexecution from sourceBlend).
Use existing source fixture5351 only after parent/A release and clear ownerports.
Run tools/woodland94-{capture,lifecycle,resources}.mjs with separate evidence output paths;
then `python3 tools/woodland94-integrity.py OUTPUT` and one final affected `npm run build`.
Independent stdlib PNG16 decoder verifies all16641samples exactly, separate from Blender.
Capture3matched original1600×900whole/ground/rootpairs,16affected lifecycle/failure/cleanup gates,
rawGL93→94→93 trace, exact baseline93images and lifecycle finalwhole parity.

All6actual93→94original images inspected: rootview shows an objectionable reddish polygon;
whole/ground improvement negligible. **Visual trial rejected**, no believable root/soil contact pass.
Native authored geometry alone does not hide a separately assigned material edge.
Next evidence-based option: reuse this source on a single terrain-owned visual surface with
shared boundary vertices and continuous native-source-to-existing-soil material connection,
not more triangles, amplified height, green canopy fallback or another woody prop.
Candidate is defaultOFF evidence only, no CG/release self-award.
