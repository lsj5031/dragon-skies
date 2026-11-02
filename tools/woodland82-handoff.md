# Complete authored A source trial82

Default-OFF `woodland82:true`, inspector `author82`. Base b7801ce9383f5932f61d05a4fd750c84088bb0c3. Parent sole integrator/notifier.79–81and original source/evidence remain unchanged.

Inspected existing official FirTree01Blend: complete A/B/C LOD0/1/2, all authored UVMap data. ALOD1/BLOD1/CLOD1 are177444/128464/68879triangles; ALOD2/BLOD2/CLOD2 are70661/54927/31512. LOD0uses very large needle geometry, not the native twig-card source. CBlend has UV data despite the earlier incomplete CglTF. ALOD1was selected as the alternate complete authored canopy with its own trunk_a source maps, not assumed to solve roots. Native Aheight18.955m versus B14.078m; lower footprints1.127×1.171m versus1.233×1.255m, so Adoes not automatically provide a wider flare.

82replaces only the nearB at(28.5,579)with one complete native-scale ALOD1, same yaw/mounting convention. Remaining200nativeB+7nearB and192+48ferns remain exact. No global208replacement,80burial,81deformation, floor tint, shader microfix, clasts, rings or density deletion. Source normal/UV buffers are not edited at runtime; exporter retains authored normals and exact corner UV conversion. Source triangulation/positions/UV and packed alpha independently round-trip against acquired Blend. Portable PBR does not reproduce Blender's procedural/mixed-bark graph.

## Provenance and cost

FirTree01, Rico Cilliers/Rob Tuytel, official PolyHaven CC0-1.0. Source page https://polyhaven.com/a/fir_tree_01 ; license https://polyhaven.com/license and https://creativecommons.org/publicdomain/zero/1.0/ . Existing Blend218986261bytes SHA256153d20aae6d7c63a4c52689d91e8bead78f6d17a70e11ef4d03d19953383de00and18PNGdependencies reused, no downloads/payments/gates. Source82GLB33741368bytes SHA256c001c2ccaf93865142edf4df2b191843de987afcf642de7da50edca090793f9b. Static tree, rig not applicable.

A177444triangles replaces B128464: +48980resident triangles, trial12455168. New source attribute/index arrays6184772+1465128=7649900bytes. Whole454calls unchanged,14497944→14546924submitted triangles,259→263geometries/45→54textures. Contact420→419calls,14093056→14063452triangles because different complete source primitives enter the fixed frustum. Those renderer counters are not nativeGPU/FPS/memory-saving claims. Transfer33.74MB plus decoded source maps is substantial for one comparison.

## Verdict

Inspected four actual1600×900whole/root-contact originals, fixed camera/time/hero/body/lights/terrain/collision. Ahas a taller, denser authored crown and different bark. Root flare remains visible, but the root footprint/contact is not convincingly better than79. Aclear horizontal bark transition remains in the portable material. No proven root-contact quality gain; do not expand globally or accept CG/nativeGPU/public release from this trial.

## Reproduction and fresh receipts

All attempt artifacts: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1708/B`.

```sh
node tools/woodland82-capture.mjs "$OUT/matched82"
node tools/woodland82-lifecycle.mjs "$OUT/lifecycle82"
node tools/woodland82-failures.mjs "$OUT/failures82"
```

Existing installed Blender, background/disable-autoexec, is used by woodland82-source.py and woodland82-correspondence.py; source paths/commands and logs are in source-export.log/source-correspondence.log. No native foreground benchmark. Roundtrip correspondence is an exact-source CPU gate, not gameplay quality.

New source HTTP/decode/unchanged5s timeout failures and affected defaultOFF/load/show/hide/reshow/dispose/context/cancel/resource ownership are checked. Unchanged78route and unrelated ground/source failures reused, not rerun. One final build, exact owned browser/server closure and browser-done marker are recorded in completion.json/result.md. Existing and new gates remain unchanged; no mutator available.
