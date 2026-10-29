# Reference

Drop the painting here as `dragon.png` — the art this project is matched against:
a lean sand‑and‑olive dragon in flight over a pastel sea, wings spread, jaws open.

The attachment could not be written to disk from the chat client, so the notes
below are the extracted spec that the model is built to. Everything in
`src/palette.js` is sampled from the painting.

## Palette

| surface | reference | note |
| --- | --- | --- |
| dorsal scales | `#7c4a2f` | dark rust‑brown; sampled `#704332` / `#693837` |
| back | `#a35a32` | warm rust, the flank's base |
| flank / chest | `#c2743e` | the painting's lit chest samples `#d06821` and `#c8662a` |
| belly | `#efd9b2` | pale sand, sampled `#ffd7ab` in the light |
| cheek / lower jaw | `#c06a3a` | the most saturated area of the head |
| mouth | `#8e3030` | deep red, clearly lit |
| tongue | `#c0504a` | brighter red |
| horn | `#c0a17c` | pale khaki, darker only at the root |
| dorsal spines | `#6b4a30` | dark brown, near‑black in shadow |
| wing membrane | `#f7e8c8` | warm cream, edges slightly darker |
| wing bones | `#8b4c2e` | rust‑brown, not grey‑brown |
| eye | `#e0a53a` | small, amber, slit pupil |

Sampled with `magick dragon.png -format "%[hex:p{x,y}]" info:`; the torso was
histogrammed as well (`-colors 12 histogram:info:`). The body is decidedly
**rust** — the only reason it doesn't read as neon is that it is surrounded by
pastel sea and sky. Treat these as lit values: `src/palette.js` keeps its albedo
about 15% below them.

## Proportions

- head: long and narrow, roughly 2.4 : 1 long to deep, tapering almost to a
  point, with a small brow and a small eye set high and well back.
- horns: two long slim pale horns sweeping back nearly parallel to the neck,
  plus a short brow pair — not a splayed crown.
- neck: long and slender, S‑curved, held forward of the shoulders.
- body: lean and serpentine; the chest is only slightly deeper than the waist.
- wings: long and narrow, a deep notch at the wrist, cream membrane over brown
  ribs, a small thumb claw at the wrist.
- mouth: open in flight, red interior, teeth small and even.
