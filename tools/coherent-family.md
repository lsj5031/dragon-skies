# Coherent-family comparison, family29

Default OFF, development only:
`http://127.0.0.1:5255/?q=high&sceneAsset=coherent-family`.
The natural28 selector and rejection remain intact. This new selector replaces
the mixed-family assignment inside one bounded context, not in the release.
It does not claim CG acceptance.

## One family, original continuous terrain

Uses the already acquired complete Kenney Nature Kit 2.1, CC0-1.0:
https://kenney.nl/assets/nature-kit .
License: https://creativecommons.org/publicdomain/zero/1.0/ .
Local originals, all 329 GLBs, license, archive and acquisition provenance:
`public/asset-trial-kit23/`. Archive SHA256:
`fa7974a0d342bfe63c38664ba9f8ec1a4aab8ea25f099bdc56870e33588c4d9d`.
No acquisition, conversion, source geometry/material edit or dependency change.

Six oak/round-pine trees and five matching rocks use only four original GLBs.
Uniform per-instance scales are recorded, trees 9–14 and rocks 4–9. An oak at
scale12 is about14.7m tall. Uneven spacing, yaw and scale form two irregular
flanks rather than rows; the central approach is not re-solved for visibility.
Each transformed footprint samples the rendered original terrain at0.5m;
the lowest model point is buried0.12m below the lowest sampled support.
No ground patch, shader, new ground material, grass crown, sand gap, cliff,
platform or floating shelf is created.

The fixed context is the48m-radius circle centered at(22,594), selected solely
by existing object/instance origins. Original forest/outcrop instances inside
it receive zero-scale instance matrices, not a global hide or count change.
Original coast-rock nodes inside it are temporarily hidden. Outside matrices,
colors, counts and visibility stay unchanged. Background families outside the
context remain visible by design. This is an explicit local family replacement,
not a scene-clearing visibility repair or a new camera solver.

All nondegenerate rendered triangles of all new trees/crowns/rocks are solid.
The shared index retains exact outside instance geometry and retained coast,
landmark and sea-rock meshes. Removal, failure, cancellation or context loss
restores original collision descriptors and selected matrices/visibility.
Owned clones share source resources; sources dispose once. Original resources
are never disposed.

Measured loaded run:1,584 nondegenerate kit triangles registered exactly;
24 surface-contact samples, maximum nearest distance5.70e-14m. Three original
instance matrices are selected locally;1,762 outside instances remain byte
unchanged, plus two local coast-rock nodes selected by the same fixed circle.
Eighteen unique owned resources each dispose once. These are bounded tests,
not full-wing clearance or all-times contact guarantees. The first lifecycle
run found a failure-state bug (repeated dispose left the label`fallback`);
the state transition was fixed without changing any gate, and the failed report
is retained separately.
An intermediate context test was stopped after its immediate restore request
stalled. The harness now uses the established100ms restore-event sequence and
an explicit10s event deadline. It does not suppress or simulate context loss.
The corrected seven-mode lifecycle run received the original coast's existing
fallback state:1,751 outside instances and two locally selected instance
matrices. It preserves that exact input state and does not label it loaded.
The separate image comparison requires successfully loaded original coast;
its loaded path above has1,762 outside instances and three selected matrices.
Both source states and failed strict capture attempts remain recorded.

## Reproduction

Run browsers serially on the owned5255 server:

```sh
node tools/coherent-family-capture.mjs /absolute/evidence/matched
node tools/coherent-family-regression.mjs /absolute/evidence/regression
npm run build
node tools/collision-index-regression.mjs
node tools/contact-controller-regression.mjs
node tools/coherent-family-integrity.mjs /absolute/evidence/matched
git diff --check
```

The integrity tool optionally accepts the absolute regression JSON path as
its second argument when failed and corrected runs use separate directories.

Capture uses the actual game at1600×900, natural28 versus family29, unchanged
wide/close/orbit cameras and12 actual flight steps. Each requested0.1s advance
is clamped by the existing game to1/12s, one second total. Exact camera,
time, dragon and control state must match, and original loaded context hashes
must match. Original framing/HUD margins remain strict. Browser caches may be
primed locally before real scene construction; the release5s loading deadline
and loaded-state gate are not extended or bypassed. Earlier failed runs remain
in evidence. Matching recorded state is not a pixel-replay determinism claim.
Headless SwiftShader only; no native GUI, GPU or display FPS claim.

## Preserved negatives and next decision

**Visual decision: REJECT.** Personally inspected all30 original PNGs
(wide/close/orbit and12 ordered flight steps on each side). The local tree/rock
language is more consistent than natural28's scan/Jacaranda/cone mixture, but
the teal faceted crowns, orange trunks and authored grass caps on rocks remain
toy-like. The outside procedural forest and retained outside scan are visibly
different families; preserving them is intentional, not concealed by a camera
change or global hide. Kit rock grass is part of the original authored material,
not newly built platforms, but its green-top reading still fails the requested
natural appearance. No trees sit on rock crowns. No composition/ground polishing
follows this rejection.

Strict outside7/max1 FAIL at threshold0 and original membrane failure remain.
CURRENT exact12phase fold0/0 is distinct from historical392/373 expectedFAIL.
Continuity21 dense244 retains original102/glade54 membrane-blocked steps,
worst124/124 and284/284, despite four isolated glade states0/0/0/0.
No camera solver, membrane fix, tree-clearance tuning or texture-boundary
tuning is attempted, and those negatives are not rerun or closed.

If this kit remains visually inadequate, stop polishing it. A concrete
full-scene alternative for later authorized review is Blender Studio's
**Sprite Fright forest production scene**, not a new mixture of separate scans:
https://studio.blender.org/films/sprite-fright/ .
The official film page supplies the visual preview; production files are
published under Creative Commons Attribution4.0 (not CC0):
https://creativecommons.org/licenses/by/4.0/ .
This is an offline lead, not a newly verified download: no remote request,
account access, purchase or acquisition was attempted. Exact downloadable
scene availability/access and license packaging must be confirmed by the
parent before selecting it. Do not imply that the existing kit's CC0 license
covers this alternative.

The evidence-root result records the actual inspected visual decision and
checks. Only the parent integrates/publishes or grants acceptance.
