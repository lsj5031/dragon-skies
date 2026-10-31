# Dragon33: acquired high-detail static sculpture, not a game replacement

Trusted local continuation verified before edits: branch `cg/dragon33-20261101`,
base `8871bfbcbc3bc820da3358e96dab48ec0f4d46c4`. No remote Git, installs,
native GUI, publication, recursive agents or collector-owned output writes.
Original anatomy, controls, lighting, collision, Tokyo and Cethiel are unchanged.

## Actual source and rights

Unchanged official maintained Khronos glTF Sample Assets downloads are in
`public/dragon33/`. `PROVENANCE.json` records URLs, bytes and SHA-256 for both
complete GLBs, exact upstream READMEs and license texts. The accompanying
`.glb.json` files are extracted inspection metadata, not substituted assets.
`dragon33-integrity.mjs` hashes every original embedded texture separately.

- DragonAttenuation, 6,401,616 bytes, SHA-256
  `ec97df715d4207c0e39b60c329db43032872794df60e1279b7652314cf0a999e`.
  **91,216 dragon triangles**, 76,809 vertices; 43,779 additional cloth triangles.
  Stanford 1996 original scan, Morgan McGuire 2017 conversion/cleanup.
  Adobe cloth is CC0. Dragon uses **Stanford Graphics Library terms**, not CC0:
  research use and free mirroring/redistribution allowed, commercial use or a
  product for sale requires permission. The maintained distribution includes
  the exact Stanford source quote in `LicenseRef-Stanford-Graphics.txt`.
  Direct Stanford fetch was unavailable, so no independent Stanford-page
  verification is claimed. This is **not a free commercial production license**.
  Zero skins/animations. The 2048×2048 dragon texture describes thickness,
  **not detailed colored skin**. Glass transmission/volume remains authored.
- Because that license is unsuitable for freely reusable game production,
  acquired exactly one different maintained redistributable creature:
  MosquitoInAmber, 24,229,904 bytes, SHA-256
  `1c0b49000650e8a8c00d69bc8d64e46d33527871a47d74e4f2278887325cc35f`.
  Loïc Norgeot model, Geoffrey Marchal scan, Sketchfab, **CC-BY-4.0**.
  Per-file embedded author/source/license agrees with the upstream README.
  11,434 insect triangles, 14,349 including amber/fragments, five embedded
  high-resolution textures. This is texture-detailed, not comparable dragon
  mesh density. No animation/skin. No gated source or Sketchfab download used.

Research used only Tinyfish search/fetch CLI. Its version notice was retained;
no upgrade/configuration was performed. Original licensing responses are in
the evidence root.

## Actual-game trial

On the assigned local port5264:

- `?q=high&dragonAsset=attenuation`
- `?q=high&creatureAsset=mosquito`

Both default OFF, DEV-only, production-excluded, visibly labeled **STATIC
SCULPTURE**. The complete authored GLB presentation is selectable. A separate
opaque MeshStandardMaterial diagnostic hides the backdrop/amber to reveal
geometry; it explicitly says **NOT authored skin**. It is not production skin.
Only a display wrapper is normalized to original length and follows the
original anchor. It does not fabricate flight, rigging or gameplay behavior.
The original animated procedural fallback continues running and can be
restored with the real button. Cethiel retains priority on conflicting flags.

Loading owns abort, exact 15s timeout, late parse disposal, images, geometries,
materials and textures. Removal/context loss restores the original and removes
the panel. Real delayed image-decode tests found a cancellation-ready deadlock;
an abort race now settles `ready` immediately and releases both decoded
ImageBitmaps exactly once when the real parser eventually finishes.

## Evidence and actual image inspection

Root: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/dragon33`.

`verified-trial/` has **25 original 1600×900 PNGs**, per-image hashes, full
camera/light/fog/renderer/control/collision state and source hashes:
three exact matched original whole/head/surface views with authored and
diagnostic candidates, five ordered matched static orbits, supplemental matched
inspection views, and two alternative views. No composited substitute images.
World files were explicitly prewarmed for the main harness. The existing 5s
coast timeout is not weakened; this does not prove cold-load reliability.

Actually inspected whole, glass, diagnostic, head, surface, orbit and alternative
PNGs. The dragon has a much richer coiled silhouette, muzzle and crest than
Cethiel, but **no wings**, no rig, no flight or gameplay fit. Original head
framing badly clips it; the supplemental front inspection still clips the
snout at the left edge. The surface diagnostic looks smooth/waxy and exposes
scan irregularities rather than authored scales. Glass/checkerboard is a
material demo, visually unrelated to the painted dragon. The amber shell
largely hides the insect from the matched camera; the opaque diagnostic
reveals a recognizable but untextured insect. **Reject both as a flight/gameplay
replacement. No CG acceptance or visual self-award.**

## Checks and retained failures

New:

```sh
node tools/dragon33-trial.mjs /absolute/evidence/directory
node tools/dragon33-late-decode.mjs /absolute/evidence/late-decode.json
npm run build
node tools/dragon33-integrity.mjs /absolute/evidence/integrity.json
```

The main report records all **28 assertions passing**: default absence, actual
asset/texture inventory, real selectors, exact matched state, disposal once,
CC-BY alternative, HTTP/network/decode/15s timeout/cancel/context failure recovery,
unchanged collision and no uncaught page errors. Late-decode assertions pass
for both cancellation and timeout, two real bitmaps each closed exactly once.
Integrity and production code/bundle exclusion pass. Existing
`contact-controller-regression.mjs` passed all four 60/120Hz flat/slope cases.
Build passes with its existing large-chunk warning; authored-code whitespace
check passes. Full staged whitespace check flags unchanged upstream license
text trailing spaces. Those bytes are deliberately preserved with their hashes,
not silently reformatted.

**Unresolved harness shutdown:** the first full run (`trial2`) exited0. Later
full and late-decode runs finish assertions and write passing reports but their
Node processes outlive browser teardown and hit the outer command timeout.
Bounded browser close/disconnect does not eliminate the remaining
`FSReqCallback` (observed alongside the two normal output PipeWraps). Do not
report these command exits as passing. Partial/failed runs and the initial
incorrect 100k-triangle expectation are retained. That invented expectation was
replaced with the exact upstream 91,216 count, not an existing acceptance gate.
No GPU/FPS claim from headless SwiftShader.

Current exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL.
Original strictoutside7max1, membrane and dense244 occlusion negatives remain
OPEN and were not rerun or weakened here. Parent remains sole integrator/
publisher. Collector owns result/progress/exit; wrapper alone owns exit.json.

Assigned listener child87983 (parent87981), cwd and exact5264 command were
proven with lsof/ps before SIGTERM. A subsequent lsof found no5264 listener.
The launch wrapper completed code143. Ports5175/5178 were never touched.
