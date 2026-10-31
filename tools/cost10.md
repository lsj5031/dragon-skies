# Exact collision cost check

Use the already installed Chrome, Puppeteer, Three.js and Vite. No new packages.
Run from the repository, with the owned server on `127.0.0.1:5197`:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5197 --strictPort
node tools/cost10-profile.mjs /absolute/new/profile-output
node tools/cost10-geometry.mjs /absolute/new/geometry-output
node tools/collision-index-regression.mjs
node tools/terrain-envelope-regression.mjs
node tools/contact-controller-regression.mjs
```

For comparison, set `BASELINE=/absolute/original-collision.js` on either browser
command. This intercepts only the collider module with that original source,
keeping the integrated game, assets, rig, lights and camera intact. Use a new
output directory for every run. Both tools close their own headless browser.

The profile saves a Chrome CPU profile, GC-collected heap/backing-store sizes,
per-call timings, actual fixed-step boulder flight, settled flat/slope support
and matched screenshots. These are CPU measurements, not display FPS.

The geometry check independently indexes the actual rendered terrain and scan
triangles. It tests every visible dragon triangle for bidirectional edge
crossings and checks every triangle vertex against rendered terrain. It
deliberately aligns a posed membrane with a scan face while the body query is
clear, then checks the unchanged bounded solver's **settled** result. That is
an explicit contact/recovery exercise, not a naturally encountered wing strike
or a continuous nonlinear-animation proof. It also exercises body contact,
flat/slope support, timeout fallback and shared-resource disposal. Reverse
views expose the feet without deleting foreground trees.

The optimization keeps the existing spatial grid rather than replacing the
solver. Sparse meshes keep 6 m buckets; meshes over 50,000 triangles use 1 m
buckets (at the default 24 m coarse cell size). Both grids participate in every
small nearest/containment query. Large recovery/camera queries retain the
coarse index. The density cutoff selects storage only, never collision
coverage. Exact Float64 records omit four redundant XZ bound values.
Terrain queries reject disjoint disk/sweep bounds before exact narrow phase.
All margins, iterations, cover sizes, recovery bounds and asset lifecycle
contracts remain unchanged.

Installed Three.js's Octree has sphere/capsule pushout and nearest ray hit,
but is not a drop-in replacement for this winding-independent nearest-surface
and per-shell containment contract. No new dependency or tree was introduced.

The index regression compares 120 queries against an independent full scan of
56,908 transformed triangles, including both grids, negative coordinates,
cell boundaries and the coarse recovery path. Existing terrain/contact tests
retain their original thresholds. Neither tests nor pixel equality constitute
aesthetic acceptance.
