# Characterlook41: original-dragon material study

Trusted continuation: `cg/characterlook41-20261101`, starting SHA
`323c4dd6028cafb6c529864e81ec39f3ceb80bf7`, verified before edits.
No remote Git, publication, installation, configuration, scheduler, account,
purchase, native GUI or subagent action.

## Opt-in and scope

On the assigned development server only:

`http://127.0.0.1:5281/src/assettrial/characterlook41.html?q=high&look=trial`

Remove `&look=trial` for the original materials. The dedicated entry itself
defaults **off**. It imports the unchanged corrected-UV atrium/framing39 entry.
The primary entry, annotated1.0, anatomy, animation, geometry, collision,
controller, lighting, exposure and camera implementation are unchanged.

The hook clones only the original body-hide, cranial-hide and membrane
materials. Original shader callbacks and shared-material relationships remain
intact. Hide gains small irregular, antialiased pebble relief with correlated
matte roughness, using the existing height-gradient normal facility. Original
warm vertex paint and head/neck seam fade remain. No clearcoat is added.

The membrane retains the existing UV-locked veins/fibres with reduced relief
and a rougher response. A smoothly varying thickness field modulates reflected
warm colour and directional thin-sheet backlight. The previous constant
front/back glow is removed, not layered with more glow. This is an approximate
shader model, not measured physical transmission or a new optical simulation.
No bloom, mesh subdivision, contact-shadow substitute or framework is added.

## Local facilities and asset provenance

Inspected `src/dragon/cg-materials.js`, the original material assignments and
existing local texture provenance before implementation. The local Poly Haven
`rock_face_03` normal/ARM textures are CC0, credited to Dario Barresi and Rico
Cilliers in `src/rendering/assets/PROVENANCE.json`; they are authored rock,
not ready skin, and were deliberately **not** applied to the dragon.
The existing procedural shader facilities are sufficient. There is **no new
asset, asset download, texture copy or remote research**. Runtime source is
the original local shader plus `characterlook41-materials.js`; exact source
and courtyard provenance-file hashes accompany the capture report.

## Reproduction and ownership

From this worktree:

```sh
node tools/characterlook41-materials.mjs
node tools/characterlook41-trial.mjs /absolute/evidence/complete
ORIGIN=http://127.0.0.1:5281 node tools/fold-fixture-regression.mjs /absolute/evidence/fold-current
ORIGIN=http://127.0.0.1:5281 node tools/fold-fixture-regression.mjs /absolute/evidence/fold-historical --historical
npm run build
node tools/characterlook41-integrity.mjs /absolute/evidence/complete
node tools/contact-controller-regression.mjs
```

The historical command must exit **1**, after reproducing 392/373. It is not
converted to green. Current exact twelve-phase intersections remain 0/0.

The new Node test checks actual Three.js material/shader composition,
default-off allocation, shared identities, unrelated-material preservation,
candidate-only disposal, loss/restoration handling and terminal disposal.
The real-browser check additionally uses actual `WEBGL_lose_context` loss and
restoration. Turning off restores exact original material objects; context
loss releases clones, restoration recreates them if still requested; dispose
is idempotent, removes both listeners and cannot be re-enabled.
This checks restoration of the owned material hook, not recovery of the
entire atrium: the existing courtyard trial deliberately disposes itself
on context loss, and that policy is unchanged.

The capture harness uses headless SwiftShader and fixed simulation steps.
It warms real coast files and awaits the unchanged coast load before shader
compilation, as earlier atrium harnesses do. The original 5s/15s load gates
are unchanged. This is not cold-load, native-input, GPU or FPS evidence.
The eight ordered flight frames use the actual unchanged framing39 chase rig,
not a new camera or a synthetic flap sequence. Close inspection uses existing
developer `__view` hooks only. Every before/after pair shares the exact same
camera, lights, exposure, controls, actor transform and indexed vertex data,
with state and SHA-256 checks. Every pair must visibly change its PNG hash.

The existing framing39 regression is tied to port5276; its initial invocation
without that origin failed the origin assertion. It was not weakened,
redirected around its gate or run on an unauthorized listener. Existing
contact-controller and exact fold fixtures are the in-scope regressions.
The production build retains the existing large-chunk warning.

## Evidence and actual image critique

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/characterlook41`

`complete/` is the final capture run: original 1600×900 face/body/wing/full-flight/
perch before/after PNGs, eight ordered flight pairs, state, topology/vertex,
camera/light/exposure and source/PNG hashes. `integrity.json` independently
checks the captures, production exclusion, protected-source preservation and
current/historical fold evidence.

Personally inspected actual original PNGs. The original wings read as very
bright cream paper, and the original face is almost uniformly smooth.
The candidate preserves the orange/brown identity and dark slit eye. Small
grain is now visible across the cranial planes, and the membranes show warmer,
nonuniform amber/copper regions and visible vein structure rather than flat
white emission. The refined version removes the first version's regular
forehead bead rows and reduces shiny raised vein lines.

Limitations remain: this is procedural grain, not individually authored
anatomical scales; much of the body is hidden behind the near wing in the
side close-up, and the far torso remains smooth at gameplay distance. Broad
wing variation can still read as patterned cloth. The close wing view crops
the opposite tip intentionally; full-flight evidence is separate. None of
this establishes CG acceptance or fixes existing anatomy/contact/occlusion
issues.
The inspected perch view still leaves the feet small and overlapped; it is
not contact-quality evidence or a fix for the retained contact negatives.

Filesystem creation times record the first worktree-verification log at
00:21:28 UTC, first actual baseline at 00:24:11, and first actual candidate
at 00:25:23 on 2026-11-01 (candidate within four minutes).

Failed/intermediate evidence is retained, not replaced:

- `render1/`: real baseline image, then shader-boundary error. The shader
  composition now uses a stable Three.js include marker rather than a comment
  removed from the dependency's optimized shader string.
- `render2/`: first candidate, regular grain and excessively shiny vein
  relief; an inspection-orbit flight fixture eventually puts the camera
  behind architecture. The equal-PNG gate correctly fails at phase05.
- `final/`: refined material, same rejected inspection-orbit sequence. Also
  fails at phase05. The final harness returns to the existing real chase rig
  before the ordered sequence. No camera implementation or gate was changed.
- `verified/`: all 26 matched captures complete, then immediate context
  restoration times out. The corrected harness schedules the restore request
  100ms after the loss event, matching the existing atrium lifecycle fixture.
  The same 20-second restoration gate is retained. The markdown warmup
  document's unrelated automatic favicon request is answered with HTTP204,
  rather than retaining its 404 as a game error. No game asset is substituted.

Strictoutside7max1, membrane and dense244 occlusion negatives remain **OPEN**.
No CG self-award, release integration or performance claim. Parent is the sole
integrator/publisher. Collector-owned `result.md`/`progress.jsonl`/exit and
wrapper-owned `exit.json` are untouched. Ports5175/5178 are untouched.

## Final validation and shutdown

- New real browser suite: **PASS**, all 26 matched original captures, eight
  distinct ordered flap phases, actual E perch, zero page/console errors.
- New material/shader ownership test: **PASS**, nine focused cases.
- Real context restoration: **PASS**; 25 mesh bindings to seven originals,
  all 126 candidate material creations released after toggles/loss/dispose.
- New integrity check: **PASS**, source hashes, exact indexed vertex parity,
  all PNG hashes/dimensions, protected source/assets and 14 production files.
- Existing contact-controller regression: **4/4 PASS**.
- Existing exact fold fixture: **12/12 phases, 0/0**. Historical fixture:
  **expected FAIL**, exact 392/373 retained.
- Production build and staged whitespace check: **PASS**. Existing chunk-size
  warning remains. The port5276-only framing suite was not run successfully,
  as described above; no gate was relaxed.

Actual final originals were inspected for full flight, face, body, wing,
last ordered phase and perch. The limitations above remain the image critique,
not a CG acceptance claim.

The actual listener child **70442** (wrapper70440) was proven with PID/PPID,
command, cwd and TCP5281 ownership, then received SIGTERM. Closure is verified:
child absent, no TCP listener and connection refused. See
`listener-closure.json` in the evidence root. No other listener was stopped.
