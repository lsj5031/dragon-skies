# Coast contact4: subtract unsupported material projections

Base: `7b532fb6141504eacb5ad40bed76208a0cde56e5`.
Only production changes are `coastal-material.js` and its material wiring in
`coastal-boulders.js`. No dragon, flight, terrain, collision, asset, provenance,
placement, release-version or public-release changes.

## Diagnosis

`map.js` packs `(height + 32) / 320` into 16-bit RG bytes. Rows increase with
world Z; bounds are `(x0, z0, width, depth)`, not min/max coordinates. The scan
shader's `(worldXZ - bounds.xy) / bounds.zw` and texel-center conversion
`(uv * (N - 1) + 0.5) / N` match that contract. Decoding normalized RG as
`(r * 256 + g) / 257 * 320 - 32` is algebraically correct and commutes with
ideal bilinear filtering.

The new real-game GPU/byte/rendered-height diagnostic samples 963 positions
across all three placed scans, including 96 triangle-edge/ground crossings:

- Ideal byte decoding versus `heightAt`: maximum **0.002142 m**, within the
  16-bit half-step of 0.002442 m.
- Actual Chrome/Metal GPU sampling versus `heightAt`: maximum **0.039867 m**.
- GPU versus triangulated rendered terrain: maximum **0.167754 m** across the
  footprint. Bilinear heightfield and rendered triangles are not identical.
- Scan edge intersections versus rendered terrain: maximum **0.017469 m**.

The first diagnostic incorrectly required GPU filtering to meet a 1 cm bound
as though it had ideal 16-bit arithmetic. It genuinely failed and is retained
as `height-contract-initial-failed.json`. The revised diagnostic separately
checks ideal byte quantization and bounds observed GPU error below 10 cm.
This does not establish a universal GPU precision guarantee.

No multi-meter height/coordinate defect was found. The old 2.8 m basal blend
projects a different texture in world XZ, stretching vertically on the scan
sides. Its 8–10 m silhouette-distance apron also paints ground beneath
overhangs without evidence of deposited mineral. Both are removed, along with
their rasterizer, shader samplers and mask. Existing neutral color arithmetic,
scan fracture maps and packed AO (0.65) remain exact.

## Evidence and checks

Evidence: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/contact4`.
Headless Chrome/Metal, 1600×900, high quality, fixed simulation 4.5 s.
Existing `coast-contact3.mjs` captures actual base/candidate game sources,
asserting identical cameras, lights, time, dragon positions, scene object
transforms/counts and collision counts. No controls are pressed; deterministic
simulation/pose code is unchanged. Near, subject and sun-backlit originals were
personally inspected; two additional existing camera pairs are also retained.
The sun view uses the actual runtime directional light, not the initial palette
constant, which the environment replaces.

```sh
ORIGIN=http://127.0.0.1:5199 node tools/coast-contact4-height.mjs /absolute/evidence
node tools/coastal-material-test.mjs
ORIGIN=http://127.0.0.1:5199 node tools/coast-contact3.mjs /absolute/evidence before
# Apply the material correction.
ORIGIN=http://127.0.0.1:5199 node tools/coast-contact3.mjs /absolute/evidence after
ORIGIN=http://127.0.0.1:5199 node tools/asset-env2-checks.mjs /absolute/evidence
npm run build
```

Existing loading/fallback/disposal and open-rim checks pass: 1,230 rim samples,
minimum burial 2.3818 m; loaded shared resources emit 5/5 disposal events;
blocked and 25 ms timeout loads retain three procedural fallback placements.
The revised material unit check replaces obsolete apron-rasterizer assertions
with neutral grading/map preservation, no projection/samplers, idempotence and
shared-resource disposal checks. The initial seven apron tests also passed on
the unmodified base. Build passes with its existing large-chunk warning.

Mask budget: **256 KiB RGBA8, no mips → zero**. No replacement masks or geometry.
Matched near frame: textures 11→10, geometry 244→244, drawn triangles
3,469,901→3,469,901, collision triangles 340,933→340,933. Other acquired texture
budgets are unchanged; shared bank textures remain used elsewhere.

Visual observation, not acceptance: pale skirt and broad gray halo disappear;
neutral scan/warm-dragon separation remains. Removing the artificial apron
exposes a sharper grass/scan intersection. Photogrammetry versus simplified
vegetation and absent convincing contact shadow remain unresolved. No second
visual tuning pass, CG-quality award, sustained-FPS claim, anatomy edits or
unrelated gameplay gates.
