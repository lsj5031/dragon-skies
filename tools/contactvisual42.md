# Contact visual 42, default-off combined entry

Trusted local continuation: `cg/contactvisual42-20261101` from
`3f036455b6a0556f8a7b6437943f4aa8a4ad8ae0`. No remote exists.
Only the new `contactvisual42` entry, tools and this document are owned here.
Production, existing camera/controls, dragon geometry/animation, collision,
assets and provenance are unchanged. No rollback of characterlook41.

## Entry

Run the existing Vite installation on the assigned port only:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5283 --strictPort
```

Open `/src/assettrial/contactvisual42.html?q=high&look=trial&contact=posed`.
Both material and posed contact are **off without their explicit opt-ins**.
The entry imports the exact characterlook41 hook, which imports framing39 and
the coherent Sponza atrium. The calibration switch calls the existing complete
posed-envelope API. No shader, anatomy, lighting or animation is retuned.

Ordinary E lands/takes off; A/D turns; C/H retain their existing views.
`__contactvisual42.perchView()` is a dedicated paused camera-only inspection,
available only after natural E landing. It does not change the root, pose,
lights or asset transforms. `restoreView()` restores the original camera.
The ordinary dynamic landing/takeoff continues to use framing39.

## Evidence and honest boundary

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/contactvisual42`.

- `combined/`: first concrete original render and initial combined run.
- `final/`: combined view, eight ordered full-flight phases, natural E perch,
  E takeoff, departure and actual D turn. Original 1600×900 PNGs, exact states,
  source and PNG hashes, independent calibration and fixed-step camera trace.
- `baseline/`: nominal-sphere calibration axis, same input/timing, material
  pairs, and exact comparison camera/light/time/exposure.
- `transition-verified/`: six additional actual entry/approach/landing/perch/takeoff/
  departure captures, including intermediate natural landing camera states.
- `fold-current-final/`: current exact 12-phase sequence, 0/0.
- `fold-historical/`: exact retained 392/373 expected assertion failure.
- `verification.json`: independent PNG/source/provenance/build-exclusion and
  comparison checks. No collector-owned result/progress/exit files are written.

Within each material pair, camera, light, exposure, time, pose, geometry and
visibility are identical; only the exact existing material hook changes.
Across the calibration axis, camera/light/time/exposure are held fixed.
Root height and support-dependent IK are **physical treatment results**, not
claimed identical poses. Both raw states remain available.
The fixed comparison camera intentionally stays fixed when the nominal sphere
raises the baseline actor by about 2 m. That baseline image crops its crown:
it is retained as a rejected baseline framing witness, not claimed a complete
actor portrait. The combined posed composition has conservative full-mesh
bounds inside the frame; its head, feet, tail and folded wings are not cropped.

The independent check traverses all **79,088 rendered triangles** and verifies
their containment in the observed complete covers. It measures signed physical
distance to the actual authored floor triangle, not the nominal collision
sphere. Forefoot gaps are approximately **54.377 mm**, hindfoot gaps
**37.850 mm**, with approximately **242.631 mm** non-limb floor clearance.
Baseline foot gaps exceed 2 m. Positive retained cover padding means this is
near-contact, not literal zero-gap contact. The original strict root clearance
gate is still incompatible with this trial and is not weakened.

Images were actually inspected. The first combined side composition includes
the entire head, body, folded wings, feet and tail without a foreground curtain
or frame crop. Nevertheless, the animal still reads suspended, with tucked,
short forelimbs, pitched-up neck/head and a narrow folded-wing silhouette.
This is **not a full-CG or grounded-pose award**. The next anatomical block is
the support-dependent limb/stance transaction: an actual planted four-paw
stance with floor-aligned paw/ankle orientation and weight-bearing forelimbs,
plus convincing folded-wing/body volume, not more material noise.
That requires geometry/animation ownership not granted in this worktree.

The real posed run retains conservative rejected sweeps (286 in the first
combined run). A clear endpoint does not erase them. The executable independent
animated-head/thin-wall negative still reports `solidSweepBlocked` and recovery;
root-only correction cannot rewind an independently crossing animation.
Pose-step rejection/rollback remains OPEN. Strictoutside7max1, membrane and
dense244 original occlusion negatives remain OPEN. No all-map, nonlinear
animation, GPU/FPS, release or CG acceptance is claimed.

## Validation

New tools:

```sh
node tools/contactvisual42-trial.mjs /absolute/evidence/final
CONTACT_AXIS=baseline COMPARISON_CAMERA=/absolute/evidence/final/contactvisual42.json \
  node tools/contactvisual42-trial.mjs /absolute/evidence/baseline
ORIGIN=http://127.0.0.1:5283 \
  node tools/contactvisual42-fold.mjs /absolute/evidence/fold-current-final
node tools/contactvisual42-verify.mjs /absolute/evidence
```

`contactvisual42-entrytest.mjs` additionally loads the real combined opt-in
URL and verifies independent material ownership, rejection of an in-flight
perch view, repeated contact toggles, nominal-envelope restoration and disposal.
`contactvisual42-landing.mjs` records the six intermediate transition witnesses
with real trusted E keyboard events and the same enabled combined entry.

The new fold runner retains the exact existing geometric assertions and phases,
but disables background RAF rendering and uses headless SwiftShader. The
original runner produced all 12 current zero rows, then timed out during
completion; the scoped rerun passes. The original historical runner exits 1,
as required, with takeoff-mid 392/373. Neither negative is converted to green.

Existing checks run: material lifecycle/shader composition, complete posed
translation and independent animation negatives, 32,634 default-envelope
parity comparisons, contact controller, shell support (12 cases), landing
support, body envelope, terrain envelope (1,483,488 height samples and 51,600
sweep samples), six calibration interval gates, and production build.
The build retains its existing large-chunk warning.
Two initial transition probes timed out waiting for the combined entry.
The retained `transition/` and `transition-final/` reports are not accepted
evidence. Their readiness wait used Puppeteer's default RAF polling despite
the fixture deliberately stopping RAF. The corrected probe uses the paired
trial's 100ms polling and real-coast-before-software-compile sequencing.
Neither the original 5s coast nor 15s atrium load gate is changed.

The port-pinned framing39 browser regression was not runnable as invoked:
its hard-coded 5276 origin assertion rejects this assignment's allowed 5283
origin. No other port was opened and that gate was not weakened. Production
camera source is byte-identical to the trusted base; the combined run instead
retains actual camera transition captures and a fixed-step trace.

No recursive agents, native GUI, asset search/acquisition, installation, spend,
Git remote operation, publication, configuration or scheduler changes.
The parent remains sole integrator/publisher. Only the owned actual 5283
listener child may be stopped after PID/parent/cwd proof, with closure recorded.
