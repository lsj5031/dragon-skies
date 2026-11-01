# Shadowfootprint47

**Rejected candidate, default-off developer fixture only. Not CG acceptance.**

Prepared checkout `/Users/liu/Code/wingsoffire-cg-shadowfootprint47-20261101`,
branch `cg/shadowfootprint47-20261101`, verified HEAD
`b816bfddec7f739578fa66a42b4364d8cc11aaab`. No remote, fetch, push, install,
asset acquisition, publication, native desktop or additional executor was used.
All existing tracked source, assets, assertions and prior experiments remain intact.

## Premise and implementation

Groundshadow46 reduced depth/normal offsets but left a 15 mm foot gap sampled
by 112.305 mm shadow texels. One light owns that imbalance across the fixture's
464 real caster/receiver meshes. This experiment removes its hard-coded XY
assignment, not another bias adjustment.

First inspected the installed Three r180 `DirectionalLightShadow`, `LightShadow`,
`examples/jsm/csm/CSM.js` and the project's `rendering/coast-shadows.js`.
DirectionalLightShadow does not offer an arbitrary-object auto-fit API.
The maintained CSM fitter fits eye-frustum cascades, creates lights and modifies
materials. Installing that system would violate this single existing-pass trial.
Use Three's precise `Box3.setFromObject`, light shadow `updateMatrices`,
orthographic projection update, and the same light-space floor-to-texel snapping
used by `CSM.update()`, locally, without installing CSM or changing any shader.

`shadowfootprint47.html` imports the intact groundshadow46 entry.
Both sides explicitly use `atriumLight=trial&groundshadow=trial`.
The existing elevated atrium light, warm colors, fill, tone mapping, shadow
flags and groundshadow46 one-millimetre offsets are identical on both sides.
This is not comparison against the ordinary no-atrium-light game.

The owner measures every visible mesh currently marked cast/receive across
the actual scene. Current posed world vertex bounds are conservatively
transformed into the unchanged light camera's space. Include the complete
authored receiver and architecture, not just the animal's own caster box:
no upstream wall, roof, pillar or other meaningful real caster is silently
discarded to obtain a smaller number. This is an intentionally conservative
**whole bounded fixture** fit, not a tight triangle-clipped local floor patch.
The world-AABB-to-light-AABB transform can overestimate rotated geometry.

Add 10% geometry-derived padding per side, snap the center to its texel grid,
and keep those bounds fixed for the owner's lifetime, including disable/re-enable.
No per-frame fit pumping. Before each actual render, check all current real
caster/receiver bounds, including depth. An escape restores the original
frustum and marks the owner unavailable rather than silently cutting a shadow.
The grid and original light transforms are fixed within this fixture.
Moving/reorienting the light, arbitrary newly attached meshes configured by
another render wrapper, global travel and unlimited motion are not proven.

Only four orthographic XY fields change. Near/far remain 1/550; map remains
2048² PCFSoft; offsets, light, targets, anatomy, body, feet and materials stay
unchanged. No blob, overlay, new pass, dependency or GPU resource is created.
Default-off even preserves renderer function identity. Disable, context loss,
actual courtyard removal and dispose restore exactly. Duplicate light owners
are rejected; independent instances remain independent.

## Results

| | Before | Candidate |
|---|---:|---:|
| X texel, mm | 112.305 | 104.135 |
| Y texel, mm | 112.305 | 131.000 |
| Frustum width, m | 230 | 213.269 |
| Frustum height, m | 230 | 268.288 |
| Draw calls at perch | 359 | 359 |
| Rendered triangles, including shadows | 3,343,936 | 3,343,936 |
| Uploaded geometries / textures / programs | 637 / 35 / 65 | 637 / 35 / 65 |

**Reject:** Y sampling worsens, while both axes remain far coarser than the
unchanged 15 mm gap. Preserving the whole fixture's meaningful occluders
prevents this conservative bounding strategy from delivering a small contact
footprint. No padding/size/bias sweep or second candidate was attempted.
The capture harness's X improvement assertion is only an observed transport
check, not an acceptance gate; the independent verifier explicitly rejects
the Y regression.

All 79,088 visible dragon triangles and all four 15 mm minima match at perch.
Root clearance remains 1.2530040831984017 m: exact historical **3.39 m FAIL**.
The 2048² RGBA8 shadow color storage estimate remains 16 MiB plus
driver-dependent depth storage. Counters are real renderer observations;
this is not total GPU-memory, sustained performance or FPS evidence.
Headless Chrome uses SwiftShader, **not GPU/FPS**.

## Evidence and visual limits

Root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shadowfootprint47`.

- `pair/`: first exercised real pair, before PNG timestamp
  2026-11-01 03:20:45 UTC, 145 seconds after first tool-log completion.
  This is not wrapper-launch timing. Source was still being edited during
  this early run; do not treat its startup source manifest as final integrity.
- `final/`: complete original 1600×900 static pair/restore and ten ordered
  motion PNGs, with executed source snapshots and hashes. This first motion
  attempt keeps the close perch inspection camera fixed; the animal clips
  left by 0.35 s and exits later. Those are genuine framing failures, retained.
  Its source snapshots preserve the exact earlier harness version.
- `framed/`: focused correction of that capture limitation only: restore
  the maintained original tracking camera before the identical E/D motion.
  Same candidate and static view; no scene or pose edits.
- `lifecycle/`: first context-loss/restore and actual fallback pass.
- `lifecycle-final/`: retained failed duplicate-owner test. The test imported
  a second Vite module identity after an edit instead of the executed
  timestamped dependency, creating another module-local WeakMap. No owner
  assertion was relaxed. The next check imports the exact loaded resource URL.
- `lifecycle-identity/`: exact module identity, actual context/fallback,
  duplicate ownership, disable/render identity and real courtyard removal.

Static originals were actually inspected at 1600×900. The feet still read as
small upcurled claws below rounded, unsupported-looking legs. The diffuse
ground shadow changes slightly but does not create a convincing support patch.
No obvious new broad acne outbreak appears in the static view. The first
ordered sequence reveals a real capture-camera cutoff, not shadow-frustum
loss: all 464 caster/receiver bounds remain inside the exact fixed grid.
Off-screen anatomy cannot establish acne-free motion. Thin/fragmented folded
membranes and historical dense244/membrane/open negatives remain untouched.

Final framed-image inspection and final command outcomes are recorded in
the root handoff. Final `framed/` acquisition and combined integrity/lifecycle
verification PASS, with explicit rejected verdict, not an acceptance.
Inspected .35/.7/1.2 s before/after originals: the complete animal remains in
frame, its soft shadow moves with ascent, and retained architecture shows no
obvious new shadow cutoff or broad acne. Early thin rib-led unfolding is
unchanged. The real modest held-D turn changes heading about 6.7 degrees
while the root rises 5.29 m. Tracking-view draw calls vary
414/415/413/410/407, identically within each pair; resources remain
637 geometries / 35 textures / 65 programs throughout.
Sparse ordered samples cannot prove absence of sub-frame
popping or acne. This is bounded fixture evidence, never a global dynamic
shadow guarantee.

## Exact reproduction

From the prepared checkout, only assigned strict IPv4 port **5293**:

```sh
cd /Users/liu/Code/wingsoffire-cg-shadowfootprint47-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5293 --strictPort
ORIGIN=http://127.0.0.1:5293 node tools/shadowfootprint47-trial.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shadowfootprint47/framed
ORIGIN=http://127.0.0.1:5293 node tools/shadowfootprint47-browser-lifecycle.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shadowfootprint47/lifecycle-identity
node tools/shadowfootprint47-verify.mjs /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shadowfootprint47/framed /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shadowfootprint47/lifecycle-identity
node tools/shadowfootprint47-lifecycle.mjs
node tools/groundshadow46-lifecycle.mjs
npm run build
git diff --check
```

Choose fresh evidence directories when replaying; preserve these originals.
The maintained browser launch and warm-real-coast-before-compile transport
sequencing are inherited intact. `transport-main.js` records that served
source. Production source/deadlines are unchanged. No cold-load claim.
Trusted keyboard E initiates natural landing; the existing fixed clock
advances 1200 steps with only rendering suppressed. E then held D produces
ordered samples at 0/.12/.35/.7/1.2 seconds. Every before/after pair asserts
identical geometry hash, root, controls, camera, time, floor and feet.
Disable restores byte-identical static pixels.

Existing groundshadow46 lifecycle and production build are focused existing
checks. New owner-unit, actual-browser, capture and integrity checks are
experiment-specific. No broad suite or historical negative was rerun or
renamed as passing. Build retains its existing >500 kB chunk warning.

Leave all changes uncommitted. Parent is sole integrator/publisher. The enabled
halfhour collector `fa2b4824-f17d-415d-8923-30102f3f4683` owns completion;
no scheduler, collector, wrapper limits, credentials or `exit.json` was touched.
Owned listener PID26786 was terminated, then no listener and an independent
127.0.0.1:5293 ECONNREFUSED check confirmed closure. No running browser remains.
