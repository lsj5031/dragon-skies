# Recoveryplay30: player translation ownership, not release acceptance

Authorized local base: `5a7aed43b8ca8a07e5f59d42a3f515371af5109f`.
Worktree/branch: `wingsoffire-cg-recoveryplay30-20261101` /
`cg/recoveryplay30-20261101`. No remote exists or was fetched.
Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/recoveryplay30-glm-sol`.

## Reproduced defects and scoped fix

The actual runtime calls `beginStep(player)` before `dragon.update(dt)`, which
integrates input and resolves the body, then calls the complete posed resolver.
The old persistent escape anchored its upward proposal at the beginning of the
step and discarded all integrated translation. The old tests did not integrate
movement between `beginStep` and body resolution. A finite opposed body/triangle
witness reproduces zero forward displacement even when forward is tangent to
both surfaces. Reversing direction and requesting downward motion do not restore
that missing degree of freedom. A second witness shows that an explicit arrival
at the same coordinates retains stale escape state (0.353553m difference from a
fresh collision owner).

`resolve` now retains that tick's integrated displacement, with the same
body-contact slide projection used by flight. Persistent escape keeps its
separating component and adds the retained tangent before applying the original
shared 0.25m endpoint ball. `beginStep` clears this per-tick motion. Arrival
revision changes invalidate pose/recovery history even without a position jump.
Ordinary landing/takeoff does not become an arrival or lose support history.
There is no change to the contact-plane solver, scene, geometry, covers, 3.4m
body, 3.39m safety gate, camera solver, assets, dependencies, or step accumulator.

The unit witness's first movement changes from `[0, .25, 0]` to approximately
`[0, .1952172, .1561738]`. Same-position arrival difference becomes zero. Existing
feasible29 stationary recovery still takes18 steps. These are scoped red/green
results, not a global convergence or safety proof.

## Actual game evidence

`recoveryplay30.mjs` drives trusted DOM keyboard input and the real
`__advanceFrame` fixed-step path. It never writes actor positions during the
recovery trajectory, except the explicitly identified arrival-reset action.
Initial embedded placement is a fixture setup, not a proposed production fix.
The normal cinematic follow camera updates each simulation step; it is not
parked with `__cam`. Cases hold sprint/forward flight, reverse a held grazing
turn, hold downward input through a0.6s frame spike, and reset the arrival at the
same position while input remains held. Frame deltas cycle120/60/30Hz, producing
140 steps, or149 with the unchanged ten-step spike cap.

Reports contain ordered per-step actor/input/controls, integrated proposal,
body contact and correction, posed result/correction, final position, residual,
CPU time, plus camera position/quaternion/projected-root checkpoints. The
candidate's569 actual steps retain a maximum embedded endpoint displacement of
0.250000000000003m. Individual intermediate body/posed correction vectors can
exceed0.25m because they undo integration or another stage within that same
ball; they are recorded, not misrepresented as a path-length bound.

The matched real-game control criterion passes4/4. On conflicting-plane steps,
baseline horizontal movement is0/0/0/0; candidate movement follows the current
integrated body-slide direction on28/19/34/19 steps, including the trusted turn
reversal. All four final states have zero solid residual and no recovering flag.
This does not erase their earlier instantaneous failures.

`baseline-runtime` is the first original run. Its frame0 PNG can contain the
previous render; its numeric state is current. It is retained, not relabeled.
`baseline-matched --baseline` replays the authorized original collision module
page-locally through request interception, with the same checkpoint-only drawing
as `candidate-runtime-serial`. Baseline source/transport hashes are recorded.
Only its `three` import URL is resolved for the browser. No worktree rollback,
remote fetch, fixture physics, or changed source gate is involved.

Originals are uncropped1600x900 PNGs, with hashes and state. Videos concatenate
those checkpoints at0.5s each, not realtime playback or a frame-rate benchmark.
Renderer is headless SwiftShader. CPU observations include startup/recovery and
cheap settled steps, and concurrent runs had different contention. No controlled
performance improvement, GPU timing, FPS, or aesthetic acceptance is claimed.

## Remaining blockers

The finite overhead witness is deliberately retained. Both versions eventually
get above its finite roof but pass through an overlapping roof state while
recovering. The new test checks honest overlap reporting, bounded endpoints and
retained tangential control, **not overhead collision safety**. Upward escape
remains a heuristic; no arbitrary120-step global guarantee is introduced.

Actual image inspection shows severe early follow-camera occlusion/near clipping,
including views inside the dragon/rock. Later candidate frames show the animal
fully framed after recovery. Numeric camera motion proves this is a real
dynamic-follow failure, not the earlier fixed-camera lost-framing artifact.
No camera change is included. Release remains blocked.

The six original instantaneous safety verdicts are separate from the scoped
control criterion. Strict outside7/max1, membrane and dense244 occlusion negatives
remain OPEN. Current exact12-phase fold0/0 is distinct from historical392/373
expectedFAIL. No CG self-award, art acceptance, geometry removal, or weakened gate.

## Checks and reproduction

New: `recoveryplay30-regression.mjs`, actual runtime capture harness, and
`recoveryplay30-evidence.mjs` scoped evidence assertions. Existing body envelope,
terrain/sweep, index/bounds, trunk/cache ownership, controller/support, observer,
embedded28, feasible29, membrane parts, exact12-phase fold, eight-mode natural
lifecycle and production build checks are used unchanged. Build retains its
existing large-chunk warning. Natural asset startup failures and superseded
capture attempts remain in evidence as errors, not passes.

The four observed clear routes pass with body contacts46/46/47/55 and16 matched
numeric capture-state pairs. The unobserved clear run reportsFAIL for body-only
rock contacts because its evidence mode omits the body observer; that report is
retained. The observed run uses the existing observer, not a relaxed contact gate.
The eight lifecycle modes pass, and all12 current fold phases retain0/0 cuts.
The separately rerun original six instantaneous verdicts remain6/6FAIL with the
unchanged48-step timelines (56 for the spike). No120-step extension replaces them.

With an owned local server at127.0.0.1:5259:

```sh
BASELINE=1 node tools/recoveryplay30-regression.mjs # expected failure
node tools/recoveryplay30-regression.mjs
node tools/recoveryplay30.mjs ABS_OUT baseline-matched --baseline
node tools/recoveryplay30.mjs ABS_OUT candidate-runtime-serial
node tools/recoveryplay30.mjs ABS_OUT dom-travel-final --travel-only
node tools/recoveryplay30-evidence.mjs ABS_OUT
```

Only a scoped local commit is offered. Primary/annotated1.0 and ports5175/5178
are untouched. The parent owns integration/publication. The existing collector
owns root `result.md`/`progress.jsonl`/completion; the wrapper alone owns exit.json.
