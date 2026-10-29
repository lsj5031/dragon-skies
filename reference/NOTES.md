Both reference images live here:

- `dragon.png` — the painting the dragon itself is matched against. `README.md`
  in this folder is the extracted spec read off it: palette, proportions and the
  handful of silhouettes that matter (short deep muzzle, slim lower jaw, two
  swept horns, small eye, lean body, long narrow wings with a wrist notch).
- `map.png` — the world map, for the continent layout and the kingdom colours.

Colour is sampled from the painting, not chosen. Everything in `src/palette.js`
under `dragon` traces back to a pixel in `dragon.png` — the body is rust
(`#c8662a` chest, `#a35a32` back, `#7c4a2f` dorsal scales) over a cream belly,
and the sheet of the wing (`#f7e8c8`) is the only pale thing on the animal.
Sample with `magick dragon.png -format "%[hex:p{x,y}]" info:` (the file is
616x338, so x/y are in that space) or histogram a crop with `-colors 12`.
