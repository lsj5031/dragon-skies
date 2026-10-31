# Pine Sapling Small, local coast trial

Poly Haven, modeled by Rico Cilliers, photography by Rob Tuytel. CC0-1.0.
Exact URLs, upstream MD5 checks and acquired SHA-256 hashes are in
`PROVENANCE.json`. Original files and all six 1024×1024 textures are unchanged.

This is **not a default or release replacement**. On a development server, use
`http://127.0.0.1:5200/?q=high&vegetation=trial`. The normal playable world and
warm procedural dragon remain active. Four existing trees nearest `(70, 550)`
are replaced only after the complete bundle loads. All three authored variants
are used; the first variant is shared by two placements. Failure or the
five-second deadline leaves the original forest intact.

Run from the repository:

```
node tools/coastal-vegetation-trial.mjs /absolute/evidence/output
```

The server must already run on IPv4 port 5200. The harness is headless, freezes
the real game at 4.5 seconds, compares four matched cameras, records original
1600×900 PNGs, and checks failure, timeout and idempotent disposal/restoration.
It never starts a server or opens the foreground desktop.

## Cost and limits

- Download: 21,891,339 bytes. Geometry: 17,771,796 bytes shared across
  six geometries, 398,144 source triangles across three variants.
- Four placements: 520,379 triangles, eight added mesh draws, two shared
  materials. Hidden procedural instances still cost their original triangles.
- Six RGBA8+mip texture allocations estimate 32 MiB, excluding driver overhead.
- Diffuse is sRGB. Normal maps are OpenGL, linear. Packed ARM maps are linear:
  G drives roughness, B drives metallic (material factor zero), R AO is not
  wired by the supplied glTF. No displacement.
- Twig material retains authored MASK 0.5, double-sided, opaque/depth-writing.
  The supplied diffuse is JPEG, not an alpha atlas: individual modeled needles,
  not transparent rectangular cards, create the silhouette.
- Mesh cast/receive flags are enabled, but the existing game's shadow map is
  disabled. These captures do **not** demonstrate cast tree shadows.
- Original trees are deliberately excluded from collisions, trunks included.
  The trial preserves that exact exclusion. Physical trunk fit, sustained GPU
  performance, LOD and visual integration remain **blocked for release**.
- Saplings are enlarged to match original tree heights (7.66–19.25 m). This
  magnifies their needle and bark scale. Actual screenshots show improved
  branching but sparse dark crowns and a clear mismatch with the bright
  procedural forest. No CG-quality acceptance is claimed.

Vite's development-only dynamic import strips this module and its bundle from
production. No new dependencies, global forest replacement or collision code.
