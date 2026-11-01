# Plantedstance43, isolated grounded-limb trial

Trusted local continuation: `cg/plantedstance43-20261101`,
`373f89175c88d64740cd9b4deef59481e33c5d9b`. No remote Git operation,
publication, installation, account, native GUI or recursive agent was used.

## Reproduce

Use only port 5285:

```sh
npm run dev -- --port 5285 --strictPort
```

Open `/src/assettrial/plantedstance43.html?q=high&contact=posed&stance=planted`.
Omit `stance=planted` to keep the new pose off. `contact=posed` selects the
existing complete rendered-body envelope trial, not a smaller body radius.
The product entry and every existing dragon/world/controller/material/camera
source and acquired asset remain byte-identical to the trusted base.

The hook replaces only the supported leg joints and claw frames on this
Dragon instance. Original support settling, arrival revision and ordinary
takeoff release remain owned by the original solver. The trial waits for
support convergence and never catches a high body with a lone hind-foot strut.
All four chains must solve before any trial joint is committed.

The original near rig has fore links 0.30/0.27/0.18 m and hind links
0.48/0.44/0.25 m. Its last segment points down when supported. The trial puts
the paw ahead of a raised ankle, opposes fore/hind knee flexion, and aligns all
twelve toe frames with the horizontal authored support. It does not lower the
body or alter head/wing controls, tube profiles, materials or topology.

When the two-link ankle target exceeds the original upper+lower reach, a
reversible proportional extension preserves the existing upper/lower ratio.
Final bounds are 1.75× fore and 1.30× hind. No extension occurs when original
lengths suffice. Every leg records its exact socket, target, lengths, required
distance, deficit, scale and feasibility. This is an experimental proportion
trial, not a claim of anatomical or aesthetic acceptance. The authored
horizontal atrium floor is the measured scope, not arbitrary terrain slopes.

## Evidence and gates

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/plantedstance43`.

`tools/plantedstance43-trial.mjs OUT` requires
`ORIGIN=http://127.0.0.1:5285`. It captures original 1600×900 natural trusted-E
landing/takeoff frames and a same-camera/light/time/root/control before/after
pair. It measures every visible dragon vertex against an actual ray-hit
authored floor triangle, all four paw minima and all twelve toe orientations.
It checks real context loss/restoration, exact takeoff/arrival/disposal mesh
positions and idempotent disposal. The strict 0–30 mm trial contact band stays
a failure if unmet; lifecycle evidence is collected before asserting that gate.
This does not establish all-scene triangle separation or swept-animation safety.

`tools/plantedstance43-regression.mjs OUT.json` compares actual original Dragon
geometry across 237 phases, with exact protected body/head/wing positions,
normals, colors and transforms, and exact all-mesh airborne equivalence.
It asserts that the supported stance actually executes, checks high unsupported
fallback, default-off method identity, arrival and disposal.
Its simple support fixture is a unit test, not rendered collision evidence.

`tools/plantedstance43-fold.mjs --sweep OUT` runs the original full 237-phase
fan/arm intersection, complete-sheet domain/area and dynamic billow/lag gates.
`--expanded` runs the exact current twelve-phase fixture. Only browser
transport, paused-page polling, viewport and software-render sequencing differ
from the original tool. The original gates and phase durations are unchanged.

All browser evidence is headless software-rendered. No GPU/FPS claim or CG
self-award. Current twelve-phase 0/0 is distinct from the historical
392/373 expected failure. The original strictoutside7max1, membrane and dense244
occlusion negatives remain OPEN. Collector result/progress/exit and wrapper
exit.json files are not owned or written by this workstream.

## Retained failures

`first`, `proportion`, `final`, `ankle`, `atomic` and `settled` retain genuine
failed or intermediate diagnostic captures. Early partial hind-foot solving
made an invisible collider strut and increased suspension. The final hook
requires support convergence and commits all four paws atomically instead.
Initial full-sweep attempts used RAF-based readiness polling after intentionally
pausing RAF, and timed out. The corrected tool uses 100 ms polling; it does not
extend or weaken asset loading gates.

## Outcome: reject contact acceptance

- `settled-optin` contains eight original 1600×900 PNGs, matched causal
  before/after state and source hashes, and six ordered natural E frames.
  This diagnostic deliberately enables the stance only after the original
  natural landing has settled (`SETTLED_ONLY=1`). It is not evidence that
  automatic stance acquisition throughout landing works.
- Actual inspected after-image changes the hanging feet to forward paws under
  raised ankles. Warm identity, head-up pose and folded-rod wing silhouette
  remain. They are not silently reclassified as aesthetically accepted.
- Exact settled fore target distance is **0.647727 m**, versus original
  upper+lower reach **0.570000 m**, a **77.727 mm** deficit at the unchanged
  socket/root. The reversible fore extension is **1.171509×**. Both hind
  chains use **1.000000×**.
- Signed rendered paw minima are **45.983, 45.983, 55.441, 55.441 mm** above
  the actual authored floor. Every visible mesh/triangle stays on its positive
  side; every toe frame aligns with that floor. The **0–30 mm trial contact
  gate FAILS** and is not relaxed. This is still a suspended-contact result,
  despite the tangible ankle/limb improvement.
- All same-camera/light/time/root/control comparisons, actual pose difference,
  real context loss/restoration and exact takeoff/arrival/disposal checks pass.
  `settled-optin/plantedstance43.json` intentionally ends **FAIL** on contact.
- `loaded` retains the automatic-landing negative: support/collision feedback
  raises the body until the bounded fore chain no longer solves. At its
  captured perch, original-pose paw gaps are about **382/382/366/366 mm** and
  the candidate pair is unchanged. Do not recommend the automatic opt-in as a
  working planted stance. No collision/controller workaround is included.
- Final unit mesh preservation/execution regression passes. Existing landing,
  four controller contact cases, actual 46-tooth head checks, full **237/237**
  wing gates, and exact current **12-phase 0/0** cuts pass. The latter browser
  wing fixtures loaded an earlier trial revision; the protected wing/body/head
  code never changed, and final 237-phase exact-mesh comparison is separate.
  No historical 392/373 rerun or reclassification was performed.
- Production build passes with the existing large-chunk warning, and excludes
  the trial. `verification.json` verifies eight PNG dimensions/hashes, matched
  state, positive rendered floor distances, source identity and the retained
  red contact gate. Captured and final source hashes are kept separately,
  rather than claiming identical transport after diagnostic/history revisions.

The implementation remains default-off and experimental. Parent review and
integration are required; no publication or acceptance award was performed.
