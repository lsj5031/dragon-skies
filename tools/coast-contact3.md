# Coastal contact material

`coastal-material.js` reuses the acquired CC0 `rock_face_03` PBR set and the
terrain's packed height texture. A 256² material mask projects the actual placed
scan triangles above the unchanged ground and measures outward distance.
An 8–10 m mineral apron, restrained contact darkening, and a 2.8 m basal pigment
blend connect stone to ground. The scan keeps its fracture maps, gains the
previously unwired packed AO channel, and loses most of its orange cast.

This is a material approximation, not new geometry, a shadow map, or a collision
surface. Projected overhangs can broaden the apron. The mask adds 256 KiB without
mips, uses existing shared PBR textures, and is disposed by the coast owner.
This change does not reduce the scan/collision budget or claim sustained FPS.

Run from this checkout, with existing dependencies:

```sh
node tools/coastal-material-test.mjs
ORIGIN='http://[::1]:5197' node tools/asset-env2-checks.mjs /absolute/evidence
node tools/coast-contact3.mjs /absolute/new-evidence before
# Apply candidate, keeping the same game, camera, lighting and time.
node tools/coast-contact3.mjs /absolute/new-evidence after
npm run build
# Stop this checkout's dev server first. This starts and closes its own server.
node tools/coast-production-smoke.mjs /absolute/new-evidence
```

The capture harness is headless Chrome/Metal, 1600×900, fixed simulation time
4.5 s, full real game and HUD. `before` must run against the actual base sources,
not `?coast=0`. All paired scene objects/transforms, camera, lights and collision
counts are asserted equal. `before-sun` / `after-sun` capture only the opposing-sun
view. The earlier `backlit` filename is historical: that view is an ocean-facing
orbit, not aligned with the primary sun. Use `sun-backlit` for backlight evidence.
The initial four-view originals remain intact in the task evidence directory.

The behavioral checks are not aesthetic acceptance. The independent review's
travel-pose issue, foot-contact limits and broader asset budget remain outside
this material-only change.
