# Pine Sapling Small, local coast trial

Forest3 fallback: `vegetation=trial` now loads an offline simplified derivative.
`vegetation=source` retains the exact acquired geometry for matched evidence.
Use strict port **5203** for this worktree and its harness. Placement, scales,
materials, six textures, production exclusion and the complete mature forest
are unchanged. No mature asset was acquired: the env1 fir's smallest Blender
file is 218,986,261 bytes before textures, over the 150 MB download cap;
its glTF geometry alone is 478,462,204 bytes.

`node tools/coastal-vegetation-optimize.mjs` uses the already installed
Three.js 0.180.0 SimplifyModifier offline, removing half the vertices per
primitive. No runtime simplifier or new dependency. The derivative geometry
is **8,038,876 bytes**, versus 17,771,796 source bytes. Three variants total
151,552 triangles; four existing placements total **198,076 triangles**,
versus 520,379. Draws/textures do not decrease. `LOD.json` records source and
derivative hashes and per-primitive counts. This is a single reduced mesh tier,
not runtime distance LOD, an impostor or mature-tree replacement.
Original acquisition/license records below remain valid for the unchanged
source; the derivative inherits CC0. Non-solid trunks and visual/cost acceptance
remain release blockers.

Poly Haven, modeled by Rico Cilliers, photography by Rob Tuytel. CC0-1.0.
Exact URLs, upstream MD5 checks and acquired SHA-256 hashes are in
`PROVENANCE.json`. Original files and all six 1024×1024 textures are unchanged.

This is **not a default or release replacement**. On a development server, use
`http://127.0.0.1:5203/?q=high&vegetation=trial`. The normal playable world and
warm procedural dragon remain active. Four young saplings sit at the western
scan/grass edge near `(31, 597)`. No mature tree is hidden, moved or recolored.
All three authored variants are used; the first variant is shared by two
placements. Failure or the five-second deadline leaves no partial cluster.

The source is glTF Y-up, in meters, without node rotation. Native heights are
`b: 1.045608 m`, `a: 1.298957 m`, `c: 0.961326 m`; X translations of 1 and 2 m
only separate the supplier's display variants and are removed. Uniform scales
`1.00, 0.90, 1.08, 0.85` yield heights `1.046, 1.169, 1.038, 0.889 m`.
Each local root minimum is aligned to terrain minus a 2 cm burial. No adult
tree proportions, enlarged needles, replacement cones or ground patches.

Run from the repository:

```
node tools/coastal-vegetation-trial.mjs /absolute/evidence/output
```

The server must already run on IPv4 port 5203. The harness is headless, freezes
the real game at 4.5 seconds, compares baseline/source/derivative in four matched cameras (including native
chase), records original 1600×900 PNGs, and checks failure, timeout,
whole-forest invariance and idempotent disposal.
It never starts a server or opens the foreground desktop.

The harness enables actual 2048×2048 PCF depth shadows from the existing sun
on **both** baseline and candidate. Sun direction, color and intensity are
unchanged. Only the shadow frustum is recentered over the coast; terrain
receives, and actual scan/sapling geometry casts shadows. A cast-shadow-off
control leaves the saplings visible and records the pixel difference.
No extra lights, disks or shadow textures are added. This lighting study is
harness-only: the opt-in URL alone still uses the game's disabled shadow map.

## Acquired source cost and limits

- Download: 21,891,339 bytes. Geometry: 17,771,796 bytes shared across
  six geometries, 398,144 source triangles across three variants.
- Four placements: 520,379 triangles, eight added mesh draws, two shared
  materials. Mature forest bytes and instance count remain exactly unchanged.
  Native shadows also require an extra depth pass; no GPU/FPS claim.
- Six RGBA8+mip texture allocations estimate 32 MiB, excluding driver overhead.
- Diffuse is sRGB. Normal maps are OpenGL, linear. Packed ARM maps are linear:
  G drives roughness, B drives metallic (material factor zero), R AO is not
  wired by the supplied glTF. No displacement.
- Twig material retains authored MASK 0.5, double-sided, opaque/depth-writing.
  The supplied diffuse is JPEG, not an alpha atlas: individual modeled needles,
  not transparent rectangular cards, create the silhouette.
- Original trees are deliberately excluded from collisions, trunks included.
  These new trunks are also non-solid. They sit west of the prior straight
  approach centerlines (minimum nominal lateral clearance 7.2 m), not inside
  scan geometry. This is **not** a swept-wing or future flight guarantee.
  Physical trunk fit, sustained GPU performance, LOD and visual integration
  remain **blocked for release**.
- The near view resolves needles and genuine cast shadows. Native chase shows
  small young growth against the rocks, not oversized adult replacements.
  Dark foliage, plain ground, distant cone forest and the sharp scan/grass
  intersection still conflict. No CG-quality acceptance is claimed.

Vite's development-only dynamic import strips this module and its bundle from
production. No new dependencies, global forest replacement or collision code.
