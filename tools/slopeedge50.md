# Slopeedge50, bounded finite-edge and preserved z counterexample

Trusted worktree `cg/slopeedge50-20261101`, initial HEAD
`8a1d959e9cffbc1ba6b759dd21b78941d524a0db`. Cwd, branch, SHA and clean tracked
state were checked before editing. All additions remain uncommitted.
Production source, assets, primary/annotated1.0 and ports5175/5178 are unchanged.

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/slopeedge50`.
No collector result/progress/exit or wrapper exit.json was written.

## Two routes, separate questions

1. **Finite edge:** exact slopeflow49 indexed 240m footprint, rendered-corner
   plane and contactaccept48 complete-triangle clipping oracle. Initial
   setup-only placement is `[-532,104,445]`, heading0, two metres inside the
   existing x=-530 finite boundary. Trusted W/E/E/A/E performs natural
   approach, landing, takeoff, turn and second landing. Both settled four-paw
   contact bands pass. A final trusted E/A departure crosses the actual
   boundary; the complete actor then has zero footprint overlap and no contact
   award. This is not an infinite-plane safety/contact substitute.
2. **Preserved z:** inspected original contactaccept48 handoff and original
   `physical-hierarchy/physical.json` before choosing coordinates. Exact
   original start `[0,28,3]`, 16×16 floor at `[0,20,0]`, 12m wide descending
   ramp centered `[0,21,8]`, tangent `[0,-.3,1]`, original span
   `8*hypot(1,.3)`. `preserved-z-02` re-executes unchanged original z steps
   and adversaries, omitting only the unrelated x case. All 37 original roots
   and independent physical witnesses reproduce, including 11 rejected rows.

The actual-game z versions explicitly translate these dimensions by
`[-650,100,500]` to avoid the original world's terrain. They use the actual
player seed and original game registry. They **do not reproduce the original
fixture's coordinates, constructor seed, initialization or ground function**.
The original fixture is not relabeled a natural landing.

The translated natural E attempt cannot select the tiny isolated platform:
its unchanged landing search starts 24m ahead, beyond the platform. The
original FAIL, complete states and screenshots remain in `z-natural`.
`z-direct` instead labels its two direct controller perches explicitly, with
trusted E takeoff and A turn between them. It shows sustained hovering, not
successful contact. Perched status alone is never accepted as contact.

## Minimal isolated proposal

`src/assettrial/blockedperch50.js` has no production import and starts disabled.
Only the recorded tools install and feed its observer. It aborts a perch via
the existing controller `takeOff()` after either:

- 0.5 seconds of consecutive rejected posed proposals, or
- two seconds of all four presented paws remaining more than 10cm above
  registered finite support, while the root stays within a 25cm region.

The second condition accommodates the actual counterexample's bobbing root.
Paw vertices query the existing registered contactHeight, not a supplied
plane. This is a conservative **abort policy**, not a contact solver, a new
collision algorithm, a changed 0–30mm acceptance band, or permission to present
an unsafe pose. Collision still rejects all unsafe proposals. No root
teleport, geometry hiding, triangle reduction, asset substitution or production
change is introduced.

Earlier rejection-only and instantaneous-stationarity versions do not recover
the translated hovering case. Those original candidate FAILs are retained in
`z-recovery` and `z-recovery-02`. The exact original physical case does recover
through rejection. Final actual-game proposal is `z-recovery-03`.
The original contact gate remains FAIL even after successful abort.

## Evidence discipline and retained harness failures

- First actual-game original: **166.089 seconds** after the assigned wrapper
  start, original1600×900, verified from PNG header and creation time.
- Every observation records root, input, controls, posed wing coordinates and
  collision envelope. Full79,088 triangles /70 meshes and zero hidden actor
  meshes are checked by the independent finite oracle every30 rows and at
  every capture. This is sampled safety, not continuous-sweep proof.
- Every non-close capture preserves complete posed buffers and hierarchy.
  `slopeedge50-verify.mjs` reconstructs the exact saved player seed, checks
  every object/mesh identity, replays finite clipping to1e-10m and applies
  actual full-mesh penetration negatives. Zero overlap stays distinct from
  supported contact. PNG dimensions/hashes, executed facility, source/asset
  hashes and original-source equality are checked.
- `edge-original` failed before launching a browser because a recorded
  adapter accidentally rewrote its own import-meta replacement pattern.
  `preserved-z` failed before executing geometry because bare `three` could
  not resolve from the evidence directory. Both failures remain.
- `edge-departure` retains raw FAIL: its inherited second-landing predicate
  queried current perched status **after** the extra departure. Both saved
  settled captures are perched with all paws in band. The adapter now checks
  the saved second-settled phase, and independent verification checks those
  original snapshots without rewriting the raw FAIL.
- Historical adapters can differ from final tools or the new disabled
  developer module. Drift is enumerated rather than concealed. Assets and
  production source must remain hash-equal; final proposal source is pinned.

## Focused reproduction

Use only an owned listener on5300:

```sh
cd /Users/liu/Code/wingsoffire-cg-slopeedge50-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5300 --strictPort
node tools/slopeedge50-checks.mjs
node tools/slopeedge50-game.mjs /absolute/fresh/edge edge depart
node tools/slopeedge50-preserved.mjs /absolute/fresh/original-z
node tools/slopeedge50-game.mjs /absolute/fresh/z-baseline z direct
node tools/slopeedge50-game.mjs /absolute/fresh/z-proposal z recovery
node tools/slopeedge50-preserved.mjs /absolute/fresh/z-regression recovery
```

The z gameplay tools intentionally exit nonzero while the original contact
gate remains red. Verification of this lane's named retained evidence:

```sh
node tools/slopeedge50-verify.mjs \
  /Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/slopeedge50
```

New focused tests cover finite-oracle controls, exact original dimensions,
default-off behavior, recovery timing/reset/disposal, settled paws and
continuing descent. Existing controller contact regression and noncoplanar
unsafe-exemption mutation control are also run. Production build retains its
existing large-chunk warning. No unrelated full suite or old fold gate rerun.

## Limits

Current exact12 fold0/0 is distinct from historical392/373 expectedFAIL.
Original strictoutside7max1/membrane/dense244 occlusion negatives remain OPEN.
No CG self-award, global contact/slope acceptance, headless GPU/FPS claim,
native GUI, acquisition, account/login, installation, configuration, scheduler,
remote Git, publication, recursive agent or message.

Actual image inspection and final numeric outcomes are recorded in the
evidence-root handoff alongside listener PID/cwd proof and verified closure.
Parent alone integrates/publishes.
