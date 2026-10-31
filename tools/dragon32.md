# Dragon32: actual CC0 mesh acquisition and default-off comparison

## Outcome

Downloaded the actual official **Cethiel's Dragon 3D** archive, not another
preview. The textured, skinned mesh and all four supplied ground actions now
render in Three.js. **Acquisition succeeds; reject as a CG/gameplay replacement.**
The detailed LasquetiSpice/Haupt editions remain unacquired in the preserved
prior evidence. This is a ready, legally redistributable alternative, not a
claim that its quality equals those previews or the original warm dragon.

Trusted continuation verified before editing:
`/Users/liu/Code/wingsoffire-cg-dragon32-20261101`,
`cg/dragon32-20261101`,
`fc5b2e27f06cce64f911023bfaf9bcde7b37ec73`.
No remote exists or was used. Existing untracked `node_modules` is untouched.

## Exact acquisition and provenance

- Authors: **Cethiel** (design), **Drummyfish** (3D model/texture/rig/actions).
- Official author post: <https://opengameart.org/content/cethiels-dragon-3d>.
- Exact anonymous archive:
  <https://opengameart.org/sites/default/files/dragon_oga.zip>.
- License: **CC0 1.0 Universal**, $0, no account, gated agreement or payment.
  <https://creativecommons.org/publicdomain/zero/1.0/>.
  The post explicitly releases the 3D model/texture under CC0 and makes credit
  optional. Voluntary source/author/license credit is included.
- Archive SHA-256:
  `f6a8c25dd3b2abdb1e7830b0b88f9083052c0750e710e6439eceb320783a57c1`.
- All eleven exact archive members and the original ZIP are retained unchanged.
  `public/dragon32-cethiel/PROVENANCE.json` records per-file source, author,
  license, cost, format, textures, rig, animation, compatibility, bytes and hash.
  The official Tinyfish response is retained in the evidence root.
- Actual browser inventory: **1 skinned mesh, 1,262 triangles, 32 bones,
  one UV set**, supplied 472×420 orange diffuse PNG. The second black texture,
  OBJ/MTL and Blender 2.79b/2.80 sources are preserved, not substituted or
  claimed locally tested. No normal/roughness maps or flight action exist.

Research used Tinyfish search/fetch only. The CLI's upgrade notice did not
prevent results; no installation or upgrade occurred. Binary acquisition used
the exact author-linked public archive. Earlier boards/rejections and acquire30
were read first; inaccessible Sketchfab pages were not scraped or bypassed.

## Actual developer comparison

Start explicitly, using only the assigned port:

```sh
cd /Users/liu/Code/wingsoffire-cg-dragon32-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5262 --strictPort
```

Open `http://127.0.0.1:5262/?q=high&dragonAsset=cethiel`.
No query means no trial import or asset request. Production excludes the
module, loader, globals and complete acquired directory.

The visible credit panel toggles **original/candidate** and selects
**idle/walk/attack/die/static**. Original controller, procedural anatomy, actions,
collision envelope, camera, lights, environment, Tokyo proof and all gameplay
sources remain unchanged. The candidate follows the original root transform
for comparison only. Its shape is **not** a registered gameplay envelope.
No landing, flight, fire socket, controller adapter or safety acceptance claim.

The action DAEs contain only animated skeletons, not textured character meshes.
Every authored track binds by exact source node name to a UUID in the author's
complete `dragon.dae` skeleton; no tracks are dropped or invented:

| Action | Duration (seconds, rounded) | Tracks |
| --- | ---: | ---: |
| idle | 4.25 | 84 |
| walk | 1.666667 | 93 |
| attack | 1.708333 | 96 |
| die | 2.5 | 93 |
| static | 0 | 0 |

Static stops the mixer and restores the unanimated authored pose. It is
explicitly labeled static. No ground action is renamed flight.

Collada's Z-up conversion, one uniform nose-to-tail normalization and centering
are applied at runtime. No geometry, texture colors or lighting are polished.
The exact sole diffuse binding is resolved to an explicitly fetched/decoded
owned sRGB texture. ColladaLoader does not honor texture handlers; suppressing
its duplicate image request in the in-memory XML avoids an unawaited missing
image and makes cancellation and ownership explicit. Original files are intact.

The 15-second load timeout covers all trial fetch/decode work. Abort, invalid
XML, timeout, disposal while loading, group removal and actual WebGL context
loss restore the original. Disposal stops/uncaches actions, disposes owned
geometry/material/texture/skeleton resources, closes the ImageBitmap, removes
the panel/listener and cancels pending requests. No release-loader gate changes.

## Real images and technical validation

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/dragon32`.

New focused checks:

```sh
node tools/dragon32-trial.mjs /absolute/evidence/output
npm run build
node tools/dragon32-integrity.mjs
```

The capture harness owns an 8-minute stale / 20-minute total browser watchdog.
It closes its own browser in `finally`. Originals are **1600×900**, not
upscaled, composited or annotated: three matched whole/head/wing views per
subject, five ordered orbit frames per subject with actual authored idle
animation, plus walk/attack/die/static, **20 PNGs**. Each capture records actual
camera, light, fog, renderer, original controls/geometry, skin state and source
hashes. Matching compares those actual states, not filenames. Idle also changes
sampled skinned vertices. Real button and select events are exercised.

`trial-final/report.json` **passes all 16 checks**, with 20 original PNGs and
zero uncaught browser errors. This includes explicit decoded 472×420 texture
and bone-texture disposal assertions. `capture-manifest.json` records every
original PNG's size, dimensions and SHA-256. `trial-sixth/` also passes the
earlier complete lifecycle run.
Both runs use the existing Scene31 explicit release-file prewarm, retaining the
unchanged five-second release coast gate and requiring a loaded coast for the
comparison. This does not establish cold-load reliability.

Original matched whole/head/wing, candidate whole/head/wing, ordered first/last
idle orbit, walk and static PNGs were opened and inspected:

- The candidate is visibly textured dark brown, with painted scales, a long
  neck and very angular spiked silhouette. It is not a black missing-image
  proxy in the accepted acquisition evidence.
- At the same camera its wings are short/folded; it cannot supply the original
  broad membrane composition. The standing pose rides high and crops in the
  original head camera. The matched framing is preserved rather than changing
  the camera to hide that mismatch.
- Ordered idle shows genuine tail/neck pose change. Walk/static remain ground
  poses suspended at the original flight root, clearly comparison-only.
- The low-resolution diffuse texture and 1,262-triangle silhouette do not meet
  the requested close-up CG direction. No CG award or replacement approval.

Existing controller regression passed **4/4**; existing collision-bounds
regression passed **32,634 comparisons**. Existing production build passes,
retaining its large-chunk warning. New integrity check verifies all 12 acquired
file hashes, eight protected source/dependency files against the prepared base,
and absence of the trial in production. No dependency was added.

Failed/partial evidence is retained, not overwritten:
`trial-first`/`trial-second` attempted navigation to a downloadable MTL;
`trial-third` used RAF-based readiness while RAF was intentionally disabled;
`trial-fourth` correctly rejected treating skeleton-only action files as complete
textured characters; `trial-fifth` caught missing texture resource ownership.
The missing-image fifth-run screenshots are **not** valid textured-asset proof.
These failures caused root fixes, not weaker thresholds.
The first two download navigations also stalled Chrome's close protocol.
Their exact owned headless Chrome children were proven by parent PID/command
and worktree cwd before TERM, not by broad process matching. Teardown now
has a five-second guard signaling only the Chrome child returned by its own
launch. The existing captures predate that harness-only teardown guard.

Current exact12phase fold0/0 remains distinct from historical392/373
expectedFAIL. Original strictoutside7/max1, membrane and dense244 occlusion
negatives remain **OPEN**. No broad negative-suite rerun or closure claim:
their protected sources are unchanged. Headless SwiftShader establishes no
GPU performance or FPS.

Parent alone integrates/publishes. No remote git operations, publication,
agents/messages, account login, paid spend, config/scheduler change or native
GUI. Collector-owned `result.md`, `progress.jsonl` and exit files are untouched;
wrapper alone owns `exit.json`. The actual port5262 listener child was **78518**,
parent **78516**; exact command and trusted cwd were verified before TERM.
Subsequent listener inspection confirms port5262 closed. Ports5175/5178 and all
other workstreams were untouched.
