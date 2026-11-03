# Native embedded-image transport and hillside strip

Baseline: `c0faaece549db3eb9453ac64c9c31980f0d0ad9a`.
Evidence: `parent-20261103-1938/B`.

The parent's actual independent `checks.json` is FAIL, not a success inferred
from process exit. Two GLTF texture blob requests failed, including
`net::ERR_UNEXPECTED`; the trial nevertheless reported loaded with 446
resources instead of 448. The original server log contains startup only,
so its two 404 console messages cannot retrospectively be attributed to
specific URLs. The independent failed run remains unchanged.

## Bounded load fix

GLTFLoader normally makes a temporary blob URL for an image already embedded
in its GLB, fetches that URL, then decodes the resulting Blob. Its texture
loader catches image failures and resolves null, permitting partial materials.

Native embedded images now pass their existing bufferView bytes directly to
the same ImageBitmap decoder with the same options and color conversion.
The parser source cache, clones, source extras, texture configuration,
material paths, full image sizes and quality remain unchanged. There is no
URL transport to fail or revoke. External/non-ImageBitmap paths retain the
existing loader. This is local to the optional native-bank asset loader,
not a global Three/browser patch or an asset downgrade.

Each decoded texture is registered with the existing owner before the abort
guard, including late completion. Existing timeout/disposal controls remain.
A null texture dependency now fails the native load instead of publishing
a degraded loaded state. Per-asset image names/indices/dimensions and
decode failures are recorded in `state.assetLoads`.

`tools/nativebank-image-checks.mjs` adds six focused unit fixtures for cache
sharing, original options/extras, late ownership and decode rejection.
The real flight harness additionally records HTTP URLs/status, failed-request
URLs/types/errors and console source locations, rather than treating exit0 as
proof of no errors.

## Marker attribution, not a forest material change

Source candidate: `src/world/eggs.js`, Rainforest egg at world `(-46,474)`
from `src/world/places.js`. It is an intentional collectible locator:
one egg per kingdom, fly close and press G. Pickup radius42m and vertical
eligibility85m are gameplay, not forest assets.

The light column is an open44m CylinderGeometry, top radius0.55m,
bottom radius1.5m, ten radial segments, MeshBasicMaterial green#8be08a,
AdditiveBlending, transparent, animated low opacity and depthWrite false.
The maintained CSM excludes this unlit material, so it does not acquire
caster/receiver flags.

`--attribute-marker` records the exact live object/material/world position
and projected bounds at the normal approach/turn/departure camera. It adds
temporary beam-hidden diagnostic PNGs at approach and turn, requiring
unchanged complete camera/rig/time/light proof. It immediately restores beam
visibility. This is an attribution control, not a proposed production deletion.

`--blob-negative` rejects blob-URL fetch transport only after original-world
boot. A successful native load must decode real embedded images without
issuing any such fetch. It does not replace assets with fixtures.

Run, with a fresh output directory and exclusive released5351server:

```
node tools/nativebank-shadow-flight-checks.mjs OUTPUT_DIRECTORY --native-only --low-pass --attribute-marker --blob-negative
```

Use the existing source command with `1808/B/ground-material-final` as the
final argument. The native licensed scene stays defaultOFF. No terrain,
collision, ground/apron, tint, anatomy, camera or shadow tuning.

Limits remain SwiftShader/nonforeground, CPUstrictFAILED/fullrigOPEN/
nativeGPUunknown/CGunaccepted. A gameplay locator is not grounds for deleting
its semantics to improve a forest screenshot.

## Verified result

`B/attribution/checks.json`: PASS15 checks, 163.133 s. All 67 real embedded
images decode (44 base, 23 grove), zero decode/network failures and zero blob
fetches even with that transport deliberately rejected. The two HTTP404s
are both `/favicon.ico`, explicitly recorded, not failed asset requests.
The final assertion now rejects all failed requests and any non-favicon404.
Existing full lifecycle restores/reentry pass;448/448 resources released,
zero live,73 bitmaps closed.

`B/comparison.json`, `approach-before-after.png` and `turn-before-after.png`
compare the parent's retained failed-load raw frames against the corrected
load. Complete camera/rig/time/exposure proof is exact. The paired
`approach-marker-attribution.png` control, directly inspected, removes
only the intentional beam at unchanged pose: changed pixels lie at raw
1600x900 bounds `[481,25,507,403]`. Turn bounds are `[402,28,438,462]`.
The live object has castShadow=false,receiveShadow=false and the expected
animated additive material. It is correct and retained. Diagnostic hiding
is never a production fix.

No further forest visual fix is justified by this strip. A next coherent
licensed-forest trial should replace the existing neighbouring cone-tree
stand with a bounded set of already acquired authored tree actors, including
their existing source transforms/materials and collision/ownership checks,
rather than change the floor or suppress the egg locator. That trial is
not implemented here and requires the parent's separate integration scope.
