# Lessons from wok-ing-dead

Researched 2026-11-15 from <https://github.com/dashhuang/wok-ing-dead>. That
project is a Vite + three.js scene ("Saltline") whose "pure HTML" is a **build
artifact**: `scripts/single/build.mjs` base64s the assets into
`<script type="text/plain">` blocks and installs `fetch`/`Image`/`FontFace`
shims, producing a ~35 MB page (~28 MB first load; repo ~126 MB). The useful
part is not the file size; it is the discipline behind one scene, one look
table, one measured frame loop.

This note records what transferred to Dragon Skies, what was measured and
rejected, and where each decision lives.

## Transferred

| Lesson | Where it lives |
|---|---|
| One pure-data look table owns sun, lights, exposure, fog, grade and finish, read before the engine exists | `src/look.js`, consumed at the top of `src/main.js`; `?look=prev/0`, `?sun=`, `?exposure=`, `?fx=` |
| `lookPower`: a display-space power curve, not an S-curve | `uContrast` in `src/main.js`; shipped at 0.18 (pass 164) |
| One-page ladders on one compiled program; pixel diff; judge at 1:1 | `tools/look-loop.mjs`, `tools/look-diff.mjs`; `CG-LOOK-JOURNAL.md` |
| Measure draws, triangles, submit time and rAF every pass | every capture report: 381 calls, 6,273,895 tris, 5.47 ms submit, 60 fps |
| A one-file artifact as an output, not a hand-written page | `tools/single.mjs`; `dist-single/dragon-skies.html` (19.9 MB, verified from `file://`) |
| Decisions and pitfalls are written down | this file; `CG-LOOK-JOURNAL.md` |

## Did not transfer

| Lesson | Why |
|---|---|
| Backlit / neon / rain palette | The scene is a pastel daytime ocean. Moving the sun (`?sun=`, pass 163) either did nothing at 1:1, shifted the palette, or flattened the 155/156 cloud silhouette. |
| Baked 128² glow map + closed-form fog-halo integral | The scene's above-1.0 energy is broad foam sheets and the pale sky band, not compact highlights. Display-space halation (162) could not move clipped pixels; a scene-referred ring before ACES (167) veiled the crests. A real bloom needs a downsampled bright-pass chain, and a subject with small bright sources. |
| Static batching 430 → 40 calls | This scene is already instanced/merged (`InstancedMesh` + `mergeGeometries` in `map.js`, `landmarks.js`, `dragon.js`); 381 calls is its batch structure, not an unbatched baseline. Copying the number had no measured win. |
| Avoid `transmission` materials | Already avoided; the dragon uses sheen/emissive/fresnel. |
| Light-pool ranking with hysteresis, 16-light rain tint | No many-light scene and no rain. |
| Mixamo pipeline | The dragon is procedural; PolyHaven HDRI/texture acquisition was already in use. |

## Rules the loop keeps

- One visual change per pass, four fixed cameras, judge at 1:1 as well as by
  count. A change must clear ~24 display levels over a real area, or be
  decisive in a native crop.
- Every ladder has a canary that must move, and a restore that must return to
  the baseline. A rung batch that moves nothing is a broken hook, not a result.
- The DOM HUD is hidden during capture: the fps readout was a constant ~2.5k px
  >24 artifact.
- Contrast and saturation are graded together: each sat under the 24-level bar
  alone (16/17), but together they moved 66,768 px >24 in the hero (pass 166).

## One-file build here

```sh
npm run single      # -> dist-single/dragon-skies.html
```

`tools/single.mjs` runs a plain Vite build (no Cloudflare plugin) with
`assetsInlineLimit` high enough for the HDRI and rock maps, inlines the module
and CSS, and base64s any asset Vite still emits as a file (currently a 132 B
boulder `.bin`). Verified in Chrome from `file://`: 19.9 MB, 1000×600, 60 fps,
0 console errors, 0 failed requests.

Scope is the default world. Trial features gated behind `import.meta.env.DEV`
(`asset-trial-kit23`, `courtyard35`, …) are inactive here, and any public-path
fetch they own is not inlined. Production also excludes the dev-only test hooks
(`window.__world`, `__three`, `__travel`); `window.__look` remains available.

## Reproduce

```sh
node tools/look-loop.mjs --out /tmp/look --crops \
  --ladder "contrast:0,contrast:0.18,contrast:0.18;sat:1.18" --labels base,c018,both
node tools/look-diff.mjs /tmp/look/base /tmp/look/both
```

`?look=0` is the neutral composer, `?look=prev` the pre-pass table, and
`?fx=glow:0.35,sat:1.1` overrides a single finish knob.
