# Finite support landing, bounded experimental correction

**Exact original-coordinate natural contact remains OPEN.** The visible
16×16 floor at `[0,20,0]` and 12m ramp at `[0,21,8]` are below actual retained
terrain. The actual triangle at x=0,z=3 is y=92.5754698804. Do not call the
translated successful route an exact reproduction of the historical z11/37.

## Implementation

`FlightController.finiteSupportLanding` defaults to **false**. Tools explicitly
enable it on the actual player, alongside the existing default-off posed
envelope, accepted-pose transaction, exact limb support and compact fold.

- Include nearby finite supports in the landing search. Brake and descend
  normally at the final target rather than circling an overshot tiny target.
- Derive perched orientation from the actual upward registered triangle,
  not a finite difference that straddles two different surfaces.
- Rebind an already-owned exact limb support to the actual reached triangle.
  Require the same arrival revision and existing contact advancement.
  Noncoplanar faces and every nonlimb retain their unchanged padded covers.
- In the existing stance owner, query height at the proposed paw, measure
  sole feedback against that support normal, and orient the ankle/foot frame
  to its tangent. No limb lengths, scale limits, geometry, padding or contact
  thresholds change. Default-off behavior retains the original stance path.

No art, main, camera, assets or existing tests changed.

## Reproduce, only assigned port5304

From this trusted worktree, with its existing dependencies:

```
./node_modules/.bin/vite --host 127.0.0.1 --port 5304 --strictPort
ORIGIN=http://127.0.0.1:5304 node tools/slopecontact52-game.mjs /absolute/out translated candidate
node tools/slopecontact52-verify.mjs /absolute/out
node tools/slopecontact52-regression.mjs
npm run build
```

Omit `candidate` for unchanged landing semantics. Omit both trailing arguments
for the exact original-coordinate natural failure, never a translated claim.
`slopecontact52-obstruction.mjs /absolute/exact-output` independently inspects
all terrain triangles and all saved actor geometry to derive that obstruction.
The pose/feasibility tools are explicitly unaccepted isolated proposals,
not natural gameplay, an exact historical replay, or an all-pose impossibility
proof. Keep their failures.

## Evidence and limits

Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/slopecontact52`.

`final-natural/game.json` PASS is bounded translated actual-game behavior:
trusted E landing, samples at4/8/12s, trusted E departure and A turn.
All four paw minima are14.367–16.542mm, within the unchanged0–30mm band.
Six saved full poses each retain79,088 triangles,70 meshes and zero hidden
meshes. All467,689 other-world triangles are inspected for a conservative
local height bound at each capture. Original collision340,933 triangles
becomes340,937, exactly the four visible support triangles.

Independent saved replay clips every actor triangle to each actual Float32
support triangle, verifies six original1600×900 PNGs and618 source/asset/tool
hashes, and detects the genuinely lowered complete-pose negative.
1,584 observed steps include394 rejected proposals and1,190 distinct
presented wing signatures. Rejection remains active, not waived or frozen
throughout. These are discrete full-oracle samples, not continuous sweep or
all-world safety certification.

`final-exact-coordinate/game.json` remains FAIL. Its replay verification PASS
only verifies two originals, saved geometry and provenance, not contact.
All126,756 actual terrain triangles were inspected. The actor's complete
y extent27.2088–30.7502m is below the local terrain's88.3033–97.9887m.
The normal bounded initial recovery changes requested y28 to28.25; this is
recorded, not silently relabeled as the historical fixture's initialization.

Earlier red/setup failures and candidate01–05 contact failures are retained.
Candidate06 passes the same bounded route before the final per-step telemetry
addition. The historical original direct-controller z11/37 rejects is neither
rerun nor rewritten. The original bounds disagreement is not rediagnosed.

Focused new checks20/20, eight existing collision/contact regressions and
production build pass. Build retains the existing large-chunk warning.
The two final browser commands completed their reports/captures and independent
replays but hung in teardown. Their exact node children were PID/cwd/command
proven and terminated after useful work; command exit143 is not a clean
suite-exit pass. Earlier candidate06 and the obstruction browser exited0.
Actual original images were inspected: finite shelf and feet are visible,
but the actor is small and contact shadows/weight cues remain weak. Departure
reopens complete wings. Projection is not the clearance oracle.

Headless SwiftShader only, no native GPU/FPS or CG claim. Original
strictoutside7max1/membrane/dense244 negatives remain OPEN. Current exact
12-phase fold0/0 is distinct from historical392/373 expectedFAIL; not rerun.
All source stays uncommitted. Parent alone integrates/publishes.
