# Native contact seating80

Opt-in `woodland80:true`, inspector button `contact80`; default-OFF.79and74–78remain available unchanged. Base dadbc54566a747213b9e3bc0a347b71f487b139c. Parent owns integration, notification and collector.

## Removed assignment

74places the entire native tree's lowest vertex at the height under its origin. Near firs use a global minimum too. That does not seat the open root perimeter against a sloping rendered surface. Existing source trunk geometry has344LOD1/281LOD2low open-rim vertices after welding UV/normal duplicates for measurement only. The upper trunk opening is separated by the largest vertical boundary gap.80does not alter source topology, attributes, UV, alpha or PBR.

80translates each complete native tree vertically until its entire acquired low rim is at least25mm below the actual terrain triangles, using the existing terrain envelope. All200native actors, eight near firs,192understory ferns and48inherited ferns remain. Native XZ/full linear transforms and every fern transform stay exact; cell bounds are rebuilt after seating. Source meshes are complete, with only their open rims physically buried. Actual native/near seating deltas range−1.049m to−0.063m; this is not a claim that canopy pixels remain identical.

Large collision-owned rocks already bury their open scan rims. Their transforms/materials/geometry and collision stay untouched.24small complete Namaqualand Boulder02instances follow existing measured rock/terrain contacts, displaced0.25–1.5m downhill,0.35–0.85m wide, with entire acquired rims buried. They borrow the existing exact scan geometry/material/maps, own only their instance buffer and never dispose borrowed resources. No generated rings, cutout islands, dark halos, global shader, new acquisition, terrain displacement or floor color/noise change.

## Provenance and cost

Existing CC0 author assets only: Fir Tree01, Rico Cilliers/Rob Tuytel, `public/canopysource64/PROVENANCE.json` and `public/woodlandlod69/PROVENANCE.json`; Namaqualand Boulder02, Greg Zaal/Rico Cilliers, `public/asset-trial-env1/PROVENANCE.json`, actual runtime files under `src/world/assets/namaqualand_boulder_02/`. Exact reused file hashes are in fresh evidence `provenance80.json`. No download/license/account/payment action.

Clasts add2,351,136triangles and1,536matrix bytes, no new geometry/material/texture objects. Trial12,406,188→14,757,324triangles. This is an explicit visual cost, not an optimization or a native-GPU/FPS claim.

## Fresh evidence and focused reproduction

Output: `/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1608/B`.

```sh
node --test tools/woodlandcontact80-unit.mjs
node tools/woodlandcontact80-capture.mjs "$OUT/matched80"
node tools/woodlandcontact80-placement.mjs "$OUT/placement80"
node tools/woodlandcontact80-lifecycle.mjs "$OUT/lifecycle80"
```

Own loopback5351listener and one browser at a time. Captures use actual full1600×900game WebGL canvas originals: whole, ground, near-root contact, rock contact, each79/80. Matched camera/time/body/hero/lights/terrain/collision. No HUD/compositor/crop substitution. CPU tests measure both actual acquired native root sources; browser checks measure all232root/clast rims, exact79terrain copy/normals/UV/masks, all72conservative cell bounds, source sharing, load<5s, OFF/dispose and ownership. Existing affected lifecycle14gates retained, plus borrowed-resource disposal0.

Completed78turn/atlas/liveOFF/dispose route and unchanged unrelated error receipts reused, not rerun. New seating matrices are checked against their recomputed conservative cell spheres. One final build. Cleanup proof and release marker: `listener-shutdown.json`, `browser-done.json`, `browser-processes.jsonl`.

## Visual reading

Original images independently inspected. The isolated raised tree-base pads shrink into the terrain in whole/ground/root-close views. The contact is more physically seated, but some roots now look like narrow trunks entering the same carpet, not rich interlocking soil. Clasts add modest local breakup; most big rock/ground seams remain abrupt. The +2.35Mtriangle clast cost is substantial for that small visible gain. Lawn/fine repetition, near-canopy noise, pale coarse distant trees and smooth plastic hero remain. Technical checks do not award aesthetic acceptance.80remains default-OFF pending parent, native-GPU and release review.
