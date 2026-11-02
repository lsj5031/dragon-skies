# Source pine translucency trial, 1238/B

Independent preceding tree unit: `57e1aee`. Current evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-1238/B`.

## Causal evidence

`forestscene-leaf-source.py` reads the original acquired Blender scene with
auto-execution disabled. `leaf-source-semantics.json` preserves the actual graphs.
Pine outputs Principled **plus** a Translucent BSDF. Its color is source diffuse
times source mask times .8, then mixed with an empty closure at .5. The GLB
retains only Principled PBR. This is a measured omitted light-response layer,
not evidence for missing geometry or permission to invent density.

Original/exported mean alpha: pine .785086/.785119, fir .485010/.485010.
The tiny derivative differences do not support missing opacity as the cause of
sparse crowns. Source normal strength, UV mapping, roughness maps, double-sided
coverage and low specular/IOR remain in the GLB/current Three material.
Fir additionally has procedural color and a different masked translucent graph;
it is explicitly not ported by this pine-only trial.

## Bounded implementation

Default OFF: `__canopy64.load({nativeBank:true,nativePineTranslucency:true})`.
`trial.setPineTranslucency(false/true)` isolates the missing lobe on the same
loaded geometry/material resources for fixed-state comparisons.
Add source-colored thin Lambertian transmission from opposite-normal direct
lighting (with existing shadows), hemisphere/probe and environment irradiance.
Use .5*.8 from the graph, not tuned brightness. No emission, tint, bloom, extra
lights, refraction targets, opacity change, density, geometry or matrix change.
This is a source-derived Three transport, not complete Cycles equivalence.
Original alpha-hash/depth coverage remains unchanged.

The optional sixth server argument supplies the existing source mask derivative
as `/__forestscene/pine-twig-translucency.png`. Original mask SHA256:
`4e7adcfd1196c88652264be2facc2fb8b33f250f894e6d005b84d9cf3f9f32bf`.
Use the original `source/textures/pine_twig_mask.png`, sRGB as authored,
resized 4096→2048 with Pillow `Image.Resampling.BILINEAR`, saved lossless PNG.
Derivative SHA256:
`775f80026d0841ff408e412f66e703d7c5448618cecf7b3c4d40a1f6bd4971a7`.
Assets stay outside Git; same Poly Haven Pine Forest CC0-1.0 source and author
credits as the tree handoff. No downloads, new dependencies or publication.

## Verification and actual visual result

Eight new source/transport CPU checks pass. Production build passes in562ms,
with the inherited500kB warning. The first browser trial passed both complete
fixed-state A/B pairs, then hit its110s deadline during cleanup. That failed
report and its four originals remain intact in `pine/`. Camera setters rendered
redundantly; `pine-single-render/` is the corrected single-render verification.
Read its final `checks.json` for compilation, parity and resource restoration.
That corrected complete run PASS: three browser checks, zero page/shader errors,
all401/401 resources released,68 image bitmaps closed, live0. Renderer objects
return from275geometries/41textures to243/10, with exact original references and
descriptors restored. No single native-GPU-memory conclusion follows.

Personally inspected the original bank pair. Whole change:387/1,440,000 pixels,
maximum2/255 RGB. Bank change:18,250 pixels, maximum4/255 RGB. The missing lobe
exists but has very little visible effect under these actual game lights.
It does NOT restore canopy density, root grounding or material continuity.
CG REJECTED. Do not call this a successful style fix or launch a tint/density
microloop. The wider slice already contains three mature-tree rows; the native
core selects saplings. A stronger future scene unit must use the existing
licensed mature `pine_04`/`pine_trees` grove on original occupied transforms,
with its coherent ground/coverage and explicit triangle budget. `pine_04`
alone has6,689,675 source triangles and was skipped by the previous9M budget.

Added cost: no geometry/attribute arrays; one2048² mask texture/bitmap,
254,456 compressed bytes,16,777,216 decoded-RGBA byte estimate (not a measured
native GPU allocation). Renderer/ownership counts are recorded by the browser.
Strict outside and continuous full-rig safety remain OPEN; native GPU unknown.
