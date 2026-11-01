# Retained floor-edge departure, still OPEN

Trusted continuation: `cg/seamdeparture55-20261101`, starting at
`56317d3e3db830a754bcb7d89cc09ca3f0d5a447`. No remote Git operations.
**No production change is retained.** The complete `src/` tree is identical
to that base. Both attempted collision responses were rejected.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/seamdeparture55`.
The collector owns result/progress/exit outputs; this writer does not.

## Actual cause and failed trials

The fresh baseline and sequential `warm-floor` reproduce the parent's exact
11/12 result. Second settle/sustain retains four approximately 15mm paw
minima, 120 distinct sustained membrane presentations and zero sustained
rejections. Final departure remains airborne but over the finite fixture.
The independent 79,088-triangle clip verifier remains FAIL, solely for the
nonzero final finite footprint; its lowered-actor negative remains red.

The issue is not an ignored W key or frozen final presentation. All trusted
inputs remain real. Final W intent is pitch=-1; the controller's unchanged
near-floor safety still holds a positive actual pitch. Complete-cover root
resolution clips all 24 edge-departure translations and 143/180 outside
translations, removing respectively 2.273565m and 11.307444m of proposed
motion (summed correction lengths, not net travel).
Final root is approximately `[-649.648686,123.720386,502.916319]`.
Actual complete actor bounds are approximately
`[-652.132007,120.788890,498.944664]` to
`[-648.711727,124.844680,505.845335]`. That geometry is still over the floor
and raised lip. No final-phase pose rejection occurs.

`departure-diagnosis.json` records root intent, resolved motion, speeds,
input, support, exact geometry bounds and presentation transforms.
Group origin and controller root are intentionally different: Dragon
subtracts its rotated chest pivot in `_applyPose`; their separation is not
itself stale history. The full saved mesh matrices remain authoritative.

* `tangent-trial`: a complete-cover-swept contact-tangent response clears
  final outside, but changes the first takeoff and leaves the second landing
  straddling floor/ramp with out-of-band paws. Independent verifier rejects
  second settle. Not retained.
* `ascent-trial`: preserving upward intent while redirecting the blocked
  horizontal component retains second contact, but complete final footprint
  is still nonzero. It also hits the unchanged release-asset timeout.
  Not retained.

Original 1600x900 images were actually inspected: retained final actor remains
over the orange fixture; the tangent trial visibly departs into the sea but
its second stance is raised/uneven; the ascent trial is still over the edge.
No actor hiding, route extension, new phase, fixture change, radii/padding
change or gate waiver was used.

## Tests and safety review

New `seamdeparture55-regression.mjs` is an intentionally **failing** minimal
finite-lip takeoff regression. It checks actual finite triangles against an
axis-aligned box actor and retains a ceiling negative. On retained source,
30 diagonal intent steps only move root Y from21.9 to21.908423m and
Z from3.6 to3.737184m. It fails the requested ascent behavior, not an existing
acceptance threshold. It is not a substitute for the original game route.

Extended existing `seamrepair54-regression.mjs` passes an actual .5m animated
crossing rejection. Geometry transforms restore; restored-root retreat is
exactly .25m; group/root synchronize; a second complete-cover query remains
clear and sweep-consistent. Existing small-step/default-off assertions remain.

Review: rejection restores the old presentation before requesting tangent
retreat; `projectPosedBody` checks complete accepted-cover sweeps; recursive
`protectObject` revalidates endpoints/residuals and commits restored history.
The lift retry requests .25m along the owned normal. These requested lengths
alone do **not** prove a universal .25m bound: overlap-recovery projections can
add corrections. The new test proves the exercised retreat case, not every
lift/embedded configuration or continuous nonlinear swept mesh. No new lift
algorithm or broader safety award is retained.

Nine focused existing/extended tools pass: seamrepair54, supportsequence53,
contact-controller, collision-index, body-envelope, terrain-envelope,
posetransaction41, contactadvance42 and boundsrepair51 regressions.
`npm run build` passes with its existing large-chunk warning.
`contact9-bounds-regression.mjs` fails its historical async-index comparison
at line63 against commit6efe47e; both that tool and production source are
unchanged from the trusted base. The new departure regression also fails,
as explicitly retained evidence. No gate was altered to turn either green.

## Reproduce on the assigned port only

```
./node_modules/.bin/vite --host 127.0.0.1 --port 5310 --strictPort
ORIGIN=http://127.0.0.1:5310 node tools/slopecontact52-game.mjs /absolute/out translated candidate sequence floor-edge
node tools/slopecontact52-verify.mjs /absolute/out
node tools/seamdeparture55-regression.mjs
node tools/seamrepair54-regression.mjs
```

The harness's assigned-port guard is5310, not5308; all route/timing/input/
turn .01/paw0–30mm/zero-outside gates remain unchanged. Added motion records
are observation only. For the separate ramp regression omit only `floor-edge`.
Parallel software-rendered attempts hit the original5s release-asset timeout;
the sequential warm floor retry retains the exact original world and fails
only outside. This is not cold-load reliability.
Both ramp reruns pass the independent complete-geometry verifier and all
behavior checks, but their game status remains FAIL because the original
world asset timeout fired. They are not full-world ramp acceptance passes.
Only the proven listener child PID37258 on5310 was stopped; a subsequent
listener query confirms5310 is closed. Ports5175/5178 were untouched.

Exact12-phase fold0/0 is not rerun or conflated with historical392/373
expectedFAIL. Original strictoutside7max1/membrane/dense244 negatives remain
OPEN. No art/main/camera/anatomy/asset edits, CG self-award, GPU/FPS claim,
native GUI, dependency installation, publication or external writes.
Parent remains sole integrator/publisher.
