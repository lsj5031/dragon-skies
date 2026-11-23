# Performance and quality plan — Dragon Skies

_Written 2026-11-16, after a code review, one browser smoke test and a read of
the pose/collision pipeline. Read with `HANDOFF.md` (what works and what is
open) and `CG-LOOK-JOURNAL.md` (the look passes)._

The game is already tuned: instanced forests split into chunks, merged landmark
batches, a buffered look table, a 60 fps pacing rule, MSAA halved at retina
density, forest casters dropped from the shadow pass. There is no unbatched
baseline left to win back. What remains is concentrated in one place, so this
plan is organised around closing one measurement gap instead of listing guesses.

_Progress 2026-11-24: Phase 1.1–1.2, Phase 0.1–0.3, all of Phase 2 (2.1–2.4),
Phase 3.1–3.2 and Phase 4.1–4.3 are landed. `HANDOFF.md` records what was
verified and what was not measured. The remaining Phase 4 row is documented as
intentional._

---

## 1. Previously landed

| File | Change | Why |
| --- | --- | --- |
| `src/dragon/display.js` | Pose identity is a serial over a reused `Float64Array`, not a joined string of every matrix element; the world snapshot compares node identity, matrices, visibility, geometry identity and attribute versions instead of `JSON.stringify`; the unused per-root `Box3` at boot is gone | The old form built ~30 KB of string garbage **three times per fixed step** and re-serialised every world root, to answer a yes/no question |
| `src/main.js` | Camera reads the display's committed bounds (`posedBounds()`) instead of walking every posed vertex again; the whole rig shares one scratch set | Removed a second full vertex walk of the animal per fixed step and a few dozen allocations per call, plus ~100 more in the framing retreat loop |
| `src/main.js` | `composer.setPixelRatio()` on resize | **Bug:** `EffectComposer` captures the renderer ratio at construction, so a resize that changed the capped DPR left every post target at the old size |
| `src/world/eggs.js` | `collected` is a counter, not a filter over the roster | Read every fixed step by the HUD and by discovery |
| `src/ui/hud.js` | Toast is a live region (`role="status"`) | Discoveries and arrivals were silent to assistive tech |

**Verified:** `node --check` on all four, `npm run build`, and a stub harness
(13/13) exercising commit, `posedBounds()` == `setFromObject(..., true)` of the
displayed group, world-change rejection and recovery, reuse within a step, and
the teleport `sync()` path. **Verified in the chat's browser:** no uncaught
errors across loads, atlas and fast travel; dragon correctly framed through
banks, dives and climbs; counters and mode label correct.

**Not verified:** any frame-time improvement. The chat's browser reports
`20 fps` for this tree *and* for unmodified HEAD, which is the counter's floor
(see §3), so that A/B only rules out a regression.

---

## 2. Evidence

### 2.1 Measured, in the chat's browser (this Mac, 404×780 CSS px)

| Configuration | `#fps` samples | Reading |
| --- | --- | --- |
| `?q=high`, this tree | 20, 20, 20, 20, 24, 20 | at the floor |
| `?q=high`, unmodified HEAD | 20, 20, 20, 20, 20, 20 | at the floor |
| `?q=high`, atlas open (simulation paused, scene still drawn) | 60 | **rendering is not the bottleneck** |
| `?q=high&dragon=0` (world, no player animal) | 60, 60, 60, 60, 60, 60 | **the dragon's per-step path is** |

Caveat: the `dragon=0` frame also holds little geometry in view, so it is not a
rendering control. The atlas row is the rendering control, at full scene.

### 2.2 Measured, from the CPU profile already in `shots/playtest/profile.cpuprofile`

Self time over a ~19 s capture, 22.5% idle:

| Function | Share |
| --- | --- |
| `computeVertexNormals` | 3.8% |
| `fromBufferAttribute` | 3.9% |
| `computeBoundingSphere` | 2.7% |
| `expandByObject` | 2.5% |
| `expandByPoint` | 2.0% |
| `update` / `set` in the dragon chunk | 4.8% / 6.1% |
| two unresolved bundle entry points | 16.0% / 10.6% |

Caveat: that capture is from an older bundle (`index-Tr48idlm.js`) that no
longer exists, so the two large unnamed entries cannot be mapped to
`display.step`, `protectObject`, `_applyPose` or `commit`. Treat the list as
"vertex walks are the shape of the cost", not as a stage breakdown.

### 2.3 Inferred from source (high confidence)

- **Every fixed step regenerates the whole posed animal.** `dragon.update()` is
  `flight.update()` then `_applyPose()`, which rewrites the body tube
  (`writeBodyTube`, 53×48), neck stitching, the dorsal crest (`writeCrest`,
  36 blades × 80), head pose, membranes, arms and legs. `.geometry.attributes.
  position.needsUpdate` is set per part, and several parts also recompute
  normals (`parts.js` membrane and spike strip, the wing arm) and a bounding
  sphere (`parts.js`, all three dynamic part classes).
- **The display then checks and copies all of it.** `display.step()` runs
  `certify` → `inspectUncached` walks **every** posed vertex of every mesh into
  a box, then `protectObject` builds complete posed triangle covers, then a
  second `certify`, then `commit` copies every attribute array of every mesh
  into the back slot and recomputes each clone's bounding sphere.
- **Frame time feeds simulation work.** At review time, `advance()` ran
  `FIXED = 1/120` steps until the accumulator drained, up to 10. Slow frames
  therefore ran *more* steps, which is why a slow machine plateaued instead of
  degrading gently.

**Consequence:** the dominant cost is proportional to (posed vertices) ×
(fixed steps per frame). At 60 fps that multiplier is 2; at 20 fps it is 6.
Nothing in §1 addressed that; §1 removed smaller, provable waste.

---

## 3. The one gap that decides the ordering

There is no per-stage CPU breakdown for the current tree, and the `#fps` counter
cannot provide one: `frame()` clamps `dt` to 0.05 s **before** averaging, so the
readout saturates at 20 fps and cannot resolve anything slower than 50 ms/frame.

Two ways to close it, in order of cost:

**A. A `?perf=1` dev readout (cheap, and I can read it).** The display already
collects `window.__displayStages` (`begin, update, flight, pose, certify,
terrain, clear, protect, commit`) and `main.js` collects `__stepStages`
(`input, world, display, post, camera`), but only when `window.__frameLog` is
set, and nothing renders them. A small dev-only overlay that prints rolling
means as **DOM text** is readable through the chat's browser, which has no JS
eval and cannot send keys. That gives a real stage breakdown on this machine —
relative, not absolute — in about one round.

**B. Absolute numbers on the reference rig (authoritative, run by you).**
I cannot launch Chrome from the shell, so these are yours:

```sh
node tools/perf-profile.mjs <outdir>   # cpuprofile + stage timings
node tools/rafcheck.mjs                # real display frame intervals
npm run perf                           # dev bundle, 60 fps budget check
npm run perf -- --url=<worker-url> --check   # production bundle
```

Until one of these exists, Phase 2 items are ranked by reading code, not by
measurement — and each says so.

---

## 4. The plan

### Phase 0 — finish what is in flight (no measurement needed)

**0.1 Share fresh posed bounds with the display commit.** `commit()` recomputes
each clone's bounding sphere and box every step, walking the same vertices that
were just copied. `parts.js` already refreshes the source geometry's sphere on
every posed update, so the clone can copy it. **Blocker first:** the oral cavity
(`_updateOralCavity`) and cheek updaters rewrite positions without refreshing
their own bounds — give both a `computeBoundingSphere()`/`computeBoundingBox()`
on their update path, then copy in `commit()`. Without that step a stale sphere
can under-cover and cull a visible part; that is why §1 deliberately left it.
_Verify:_ display harness (bounds equality) + build + browser smoke test.

**0.2 Drop the duplicate ground-shadow update.** `map.updateShadow(dragon)` runs
in `step()` and again in `render()`; `render()` alone is sufficient (travel and
the dev hooks call `render()` after a pose change). 81 `heightAt` calls and a
buffer update, twice per frame.

**0.3 Docs.** One entry in `HANDOFF.md` for §1 and Phase 0, in the existing
style: what changed, how it was verified, what was not.

### Phase 1 — make the cost visible (blocking for Phase 2)

**1.1 `?perf=1` overlay** as described in §3A: rolling means for the step and
display stages, plus steps-per-frame. Dev-only, so production excludes it.

**1.2 Un-clamp the fps readout.** Average the **real** frame interval for the
`#fps` display (keep the clamped `dt` for simulation). A counter that cannot
report slower than 20 fps is why a 20 fps plateau looked like a stable number.

### Phase 2 — cut per-step vertex work (needs 1.1)

Ranked by reading code; re-rank once 1.1 exists.

**2.1 Normals only when the shape changed.** `parts.js` recomputes normals for
the membrane, spike strip and wing arm every pose. The spike strip is ~2,880
vertices and its *shape* changes far more slowly than its placement. Suspend
normal recomputation for parts whose relative deformation is below a threshold,
or amortise it across steps. _Risk:_ shading pops on the crest and membrane
during hard manoeuvres. _Verify:_ `partstest.mjs`, `foldtest.mjs`, art captures.
**Landed 2026-11-23:** fan membranes and the crest refresh normals every other
pose; the arm's duplicate pass is gone (`retractArmRoot` recomputes). Maximum
measured deviation from fresh normals was 0.096°. See `HANDOFF.md`.

**2.2 Bounding spheres from the source, not recomputed.** Falls out of 0.1 for
the commit path; `parts.js` can likewise skip its own `computeBoundingSphere`
when the previous one still contains the new vertices.
**Landed 2026-11-23:** `refreshBounds()` keeps the old sphere when it still
contains the new local vertices; the crest and leading edge skip most
recomputes, the body still escapes every pose. See `HANDOFF.md`.

**2.3 Certification scope.** `inspectUncached` rebuilds per-mesh boxes by
walking every vertex every step even when the pose barely moved. Cheaper exact
alternatives exist (per-mesh boxes from fresh part bounds, unioned as in 0.1),
but the certification is a safety contract with several regression tools
(`display-boot`, `ordered-solid-bucket`, `perf-live --check`), so this needs its
own evidence run and must not be folded into a cosmetic change.
**Landed 2026-11-23:** large static position arrays cache an exact convex hull
once their version holds; 6 hulls, 0 AABB errors, dynamic parts still walk. See
`HANDOFF.md`.

**2.4 Commit copy.** Every attribute of every mesh is copied each step, static
parts included (teeth, claws, eyes). Skip meshes whose source attribute
versions are unchanged since the last copy. Small, exact, easy.
**Landed 2026-11-23:** the skull and other static meshes skip; `writeNeckStitching`
now marks its position, normal and color attributes dirty. See `HANDOFF.md`.

### Phase 3 — bound the frame, not just the work

**3.1 A step budget that cannot compound.** Today `advance()` may run ten
1/120 steps in one frame; each costs the full pose + certify + protect + commit,
so a slow frame buys more work. A budget that caps simulation work per frame
(dropping catch-up instead of lengthening the frame) makes worst-case frame time
bounded. _Trade:_ simulation time lags real time under load — a gameplay
decision, and the deterministic fixed-step contract is load-bearing in many
tools, so this needs your agreement before it is touched.

**Landed 2026-11-24 (approved):** a frame runs at most four fixed steps and
discards the excess. 30 fps still ran 120 Hz and 20 fps ran 80 Hz at the time;
Phase 3.2 later changed the fixed step. Verified with
`tools/advance-budget-test.mjs`, build, display boot, quality and perf-live;
see `HANDOFF.md`.

**3.2 `FIXED` at 1/120 vs 1/60.** Halving the step rate halves everything in
§2 at the cost of contact fidelity. Many regression tools assert 120 Hz
behaviour. Listed as the largest single lever and the most invasive; not
proposed without measurement and your sign-off.

**Landed 2026-11-24 (approved):** `FIXED` is 1/60; startup and teleport use it,
the four-step cap remains, and collision's per-step terrain bounds were scaled
to keep their old per-second values. Quality, travel, display, budget and
build checks pass. `perf-live` passes; per-step sim cost rose because each step
covers 2× the time, but derived simulation CPU per simulated second fell about
41–43%, with frame medians unchanged on the GPU-bound run. The reduced
thin-cap margin is recorded in `collision.js` and `HANDOFF.md`.

### Phase 4 — quality items, independent of the profile

| Item | Where | Note |
| --- | --- | --- |
| 90 Hz displays pace to ~45 fps | `main.js` `frame()` | **Landed 2026-11-23.** Ticks per draw now come from the observed rAF interval: 2 on 120 Hz, 1 on 90, 4 on 240; a 90 Hz tick is no longer halved. See `HANDOFF.md`. |
| Boot and travel stall | `main.js` `solidTopNear()` | **Landed 2026-11-24.** Landmark and rock vertices are bucketed by world XZ once; later spawn and arrival queries scan only overlapping cells and still return the exact highest point. See `HANDOFF.md`. |
| Egg distance text rebuilds | `hud.js` | **Landed 2026-11-24.** The live-region string is cached and assigned only when the guidance changes. See `HANDOFF.md`. |
| `window.__look` in production | `main.js` | Documented as intentional in `docs/wok-lessons.md`; left alone, noted so it is not "fixed" by accident |

---

## 5. Explicitly not doing

- **Cheaper cloud fbm.** Three 5-octave evaluations per fragment is the largest
  remaining GPU item, but it is pure look; every reduction needs a capture
  ladder against `shots/look/p171-perf` and the 24-level bar, not a guess.
- **Raising `MAX_BUFFER_PIXELS` / re-enabling 4× MSAA at retina.** Measured
  before and rejected (5.8 MP, 2× MSAA is the accepted baseline).
- **Batching further.** The world is already instanced and merged; the earlier
  "430 → 40 calls" lesson did not transfer.

---

## 6. Order of work

1. Phase 1.1 + 1.2 — one small change, and it makes the rest rankable.
2. Phase 0.1, 0.2, 0.3 — small, exact, no measurement needed.
3. Phase 2 landed in order 2.4 → 2.2 → 2.1 → 2.3.
4. Phase 3.1–3.2 landed 2026-11-24.
5. Phase 4.1–4.3 landed; the remaining row is documented as intentional.

Every step keeps the project's existing rules: one change at a time, verified by
the tool that can actually fail, with what was **not** verified written down.
