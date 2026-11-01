# Shorecoherence60: native coast materials and solid-first boot

Trusted continuation verified before edits:
`/Users/liu/Code/wingsoffire-cg-shorecoherence60-20261101`,
`cg/shorecoherence60-20261101`,
`2babd40c57fb89540e03ce3a9478d2ca3f6bb0a2`.
Authorized local base replaces remote Git. No remote Git was used.

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shorecoherence60`.
Six original baseline captures and a real cold-load failure trace were produced
within eight minutes. `diagnosis.md` records failed premises and ownership.
Collector-owned result/progress/exit and wrapper-owned exit.json are untouched.

## Loading diagnosis and correction

Parent2308's isolated removed-mode failure remains FAIL, with context not reached.
This run's `loader-before/loader.json` independently observed loaded/loaded/fallback,
including the original `Boulder load timed out after 5000ms`.
Native requests completed in under 0.5 seconds, but multi-second synchronous
world/hero/render work delayed blob and image-decode completion callbacks.
The maintained glTF parser already caches source/texture dependencies per parse;
three distinct native images do not demonstrate duplicate image decoding.

An attempted native-request GLTFLoader adapter still observed
fallback/loaded/fallback (`loader-after/`). It was rejected and fully reverted.
The shared release loader and resource modules are unchanged from the base.

The actual correction is four lines in boot: await the existing
`collision.assetsReady` prerequisite before importing/constructing the hero.
This prevents synchronous hero construction and first render from starving
pending release callbacks. It is application dependency ordering, not test
warmup, a retry, or delayed timer creation. Original 5000/15000ms gates remain.
No collision, flight, dragon implementation, camera or source asset changes.

With the original loader restored, `loader-final/` observed 3/3 fresh,
unprewarmed release loads loaded. Bitmap completion occurred before subsequent
3.4–5.3 second synchronous boot work, with bitmap callbacks taking 24–36ms.
These observations do not establish reliability under arbitrary conditions.

## One bounded, default-off material sample

The existing `?q=high&sceneAsset=shoreground58` opt-in remains the only entry.
One trial-owned material clone removes the release material's strong cool
desaturation on six acquired boulder instances. It retains their native maps,
normal scale, AO and roughness. Borrowed release materials are never changed.
The existing sand adapter uses acquired CC0 Sand 01 (Rob Tuytel), native
1.5m scale and all three native PBR maps. Its optional low-height transition
darkens diffuse and lowers roughness without geometry changes or added noise.
Other sand studies retain their previous behavior.

Five scan resources, five warm resources and one instance-buffer owner remain.
The refinement owns five more resources: one rock material, one sand material
and three sand maps. Nine borrowed resources remain untouched. Cancellation,
hide/restore, removal and context loss restore originals and dispose owned
resources. No new acquisition, additional scan, source-face/texture edit,
source-file recoloring, collision registration change or asset deletion.

## Original-image critique, no visual acceptance

`baseline/` and `final-captures/` preserve original uncropped 1600x900 PNGs.
Integrity links three inherited-scan originals to three refined originals with
exact camera/time/light/dragon state parity. Six final toggle originals were
also opened, as were the baseline whole/coast/ground scan originals.
Native source arrays, terrain, forest, placements, license and hashes remain
intact. The same 1096652 nondegenerate scan triangles are registered exactly.

- Whole: native warm boulders relate better to brown scan rocks and sand.
  Gray/brown opposition is reduced, not completely eliminated.
- Coast: grain replaces plain sand, but repetition creates an obvious distant
  grid. The water boundary is still sharply polygonal; the wet transition is
  not convincing enough at this camera.
- Ground: rock feet sit within textured ground rather than a blank color plane.
  Hard contact/shadow edges and material differences remain visible.

**REJECT as a continuous, production-quality natural coast.** This is one
visible material refinement and a separately tested lifecycle correction,
not a CG award. No extra art/noise/asset loop was used to hide the failures.

## Reproduction and validation

Only use an independently proven free port 5323:

```sh
cd /Users/liu/Code/wingsoffire-cg-shorecoherence60-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5323 --strictPort
node tools/shorecoherence60-loader.mjs /absolute/new-loader
node tools/shorecoherence60-lifecycle.mjs /absolute/new-lifecycle
node tools/shorecoherence60-coldload.mjs /absolute/new-coldload
node tools/shorecoherence60-trial.mjs /absolute/new-captures
npm run build
```

The integrity script additionally expects sibling `baseline/evidence.json`
from an unchanged-base capture. It verifies source hashes, complete native
geometry arrays, licenses/asset hashes, actual PNG dimensions/state parity,
exact collision, default-off and production exclusion. It does not award art.

Existing checks: contact-controller 4/4, shellsupport36 12/12,
atriumlight37 ownership 3/3 and coastal-material nine assertions passed.
Production build passed with the existing chunk-size warning.
New tools preserve all nine inherited lifecycle gates and add five-resource
refinement disposal checks; cold-load positives now assert loaded rather
than merely reporting status. Full results and listener closure are in the
evidence root.

`lifecycle/lifecycle.json` passed all nine modes with zero page errors,
unchanged borrowed resources, exact descriptor restoration and single owned
disposals. Loaded modes dispose five scan, five warm and five refinement
resources plus the retained instance buffer once. Three scan bitmaps close
once. Real scan-timeout observed 15015ms and retained its 15000ms error.
Two cold full-integration positives observed loaded at 15216/17237ms from
navigation, including application boot and collision integration, not just
the release deadline. Final build and complete-asset/capture integrity pass.
The real release negative held the glTF request beyond five seconds and
reported `Boulder load timed out after 5000ms`, zero scan requests, exactly
one disposal, hidden group and exact collision descriptor restoration.

Production `production/` is preserved **FAIL** under strict SwiftShader
warnings: four driver `GPU stall due to ReadPixels` warnings, no page errors,
no failed or remote requests, all four release binary/image assets HTTP200,
and no DEV globals. No warning filters or assertion changes were made.
`production-metal/` separately passed every identical assertion using the
existing smoke test's requested headless ANGLE Metal backend, with zero
warnings/errors/failed requests. Both originals were opened. Neither run
provides native GPU/FPS evidence, and the SwiftShader warning failure is not
relabeled PASS.

Actual development listener child PID94026, PPID94024, port5323 and exact cwd
were reproved immediately before SIGTERM; TCP closure returned ECONNREFUSED.
Production servers PID99193 and PID99904 recorded their own listener/cwd
proof and self-closed in their finally blocks. Final TCP probe again returned
ECONNREFUSED. No other listener was stopped.

Rendering is headless Chrome / SwiftShader, not native GPU or FPS evidence.
Coast-feet 74–90mm remains OPEN. Current exact12phase fold0/0 is distinct from
historical392/373 expectedFAIL. Original strictoutside7/max1, membrane and
dense244 occlusion negatives remain OPEN. Primary/annotated1.0, ports5175/5178,
all assets and user work remain preserved. Parent alone integrates/publishes.
No agents, messages, remote Git, publication, configuration, scheduler,
installation, spend, gated agreement, login, private upload or native GUI.
