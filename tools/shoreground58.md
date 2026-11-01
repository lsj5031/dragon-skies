# Shoreground58: complete coastal ground scan trial

## Outcome: acquired and integrated, visually REJECTED

The failed premise was stated before implementation: another repeated native
PBR texture on uniform ground does not solve the coastline. Parent2208 and
sandcandidate57 show the carpet pattern, dark radius and hard rock roots.
Sand 01 and Sand 03 remain intact. No third sand texture, shader/noise,
anti-tiling or material-polish loop was attempted.

Acquired **one** actual official complete mesh: **Poly Haven Coast Land Rocks
03**, **Rob Tuytel** (photography, processing), **Rico Cilliers** (cleanup),
**CC0-1.0**, **free / $0**, glTF 2.0 + native BIN and native 1k diffuse,
OpenGL normal and packed roughness/metalness textures. All five original files
remain unchanged, **33,995,970 bytes**, with official MD5, byte counts and local
SHA-256 in `public/shoreground58/coast_land_rocks_03/PROVENANCE.json`.
The official license explicitly permits redistribution; no account,
payment, gated acceptance or upload was needed.

- https://polyhaven.com/a/coast_land_rocks_03
- https://api.polyhaven.com/info/coast_land_rocks_03
- https://api.polyhaven.com/files/coast_land_rocks_03
- https://polyhaven.com/license

Research used Tinyfish `search query` and `fetch content get` only.
The installed CLI's minimum-version notice was preserved, not acted on.
Only exact official binary URLs discovered in those responses were downloaded
directly. `research.json` retains the official metadata/license responses.
No Tinyfish agent/browser, alternate research fetch, installation or spending.

Verified before edits: trusted cwd
`/Users/liu/Code/wingsoffire-cg-shoreground58-20261101`, branch
`cg/shoreground58-20261101`, SHA
`81b9911985f7a71d42e67bae391ea2409a27ec5b`.
Authorized local base replaced remote Git; no remote exists or was used.
Complete hash-verified usable asset acquired at **2026-11-01T09:21:57Z**,
within eight minutes of wrapper start **09:20:11Z**.

## Reversible DEV insertion

`?q=high&sceneAsset=shoreground58` composes the unchanged coastfamily55
arrangement and lighting with one complete additional scanned ground patch.
The source has **1,096,655 rendered triangles**, measured from the official
glTF index, not the API's different advertised source polycount.
Position `[-397,10.026466550563155,455]`, rigid measured-slope quaternion
`[0.09005711184438925,0,-0.035116772168657114,0.9953173006226214]`, uniform
scale **4**. No source vertex, normal, index, UV or material edits.
This makes a roughly 36 × 22.5 m finite patch, not a whole coastline.

Ownership counted before work: the new scan owns **1 geometry, 1 material,
3 textures / bitmaps**. It borrows no resources for disposal. The composed
coast retains its existing ownership: five warm-owned source resources,
one retained-instance buffer owner, and nine tested borrowed release
resources. Terrain geometry/material, forest and hero ownership: **zero**.

Visibility requires successful complete-source loading and exact registration
through the **existing** collision adapter. The native source contains three
near-degenerate faces, IDs **934192, 934329, 960849**. The unchanged adapter's
world cross-product cutoff `1e-10` excludes precisely those faces.
Independent raw-binary analysis verifies the same three faces.
All source faces still render unchanged; **1,096,652 nondegenerate faces**
are added to collision. An actual downward render-mesh ray hit agrees with
the registered landing height. No collision algorithm or tolerance change.
The inherited real entry button reapplies the scan's registration after
its coast entry action, so it cannot leave a visible unregistered patch.

`show(false)` restores the coastfamily index and hides only the new scan.
`dispose()` restores the original release collision descriptors, removes both
trial groups and the inherited button, disposes owned resources once, closes
the three scan bitmaps, and never disposes the nine borrowed resources.
Cancellation, the actual 15-second scan timeout, group removal, composed
coast removal and actual context loss all clean up. The original release
and inherited coast **five-second** load gates are unchanged.
Late real glTF parse completion after cancellation also releases its source.
Default and production exclude the module and acquired bundle.

## Original evidence and actual inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/shoreground58`.

`final-captures/` holds six original uncropped **1600 × 900** PNGs:
whole/coast/ground, each before and after. `evidence.json` stores PNG/source
hashes, full camera/pose/control/light/time state, native-array hashes,
terrain and forest hashes, placement state and registration/query evidence.
The three baseline originals are byte-identical to parent2208.
The initial successful `captures/` originals were actually opened and
inspected, including whole before/after, coast before/after and ground
before/after; their final counterparts are checked for byte parity.
The acquired native diffuse atlas and parent2208 Sand 03 coast/ground
originals were also opened, not judged from filenames or thumbnails.

Inspection:

- Whole: real nonrepeated gravel and rock relief replaces no terrain, and
  adds meaningful local detail. The brown scan and old gray boulders do not
  form a coherent surface family.
- Coast: the finite irregular scan perimeter and disconnected foreground
  piece read as an inserted cutout on plain sand. The original smooth
  polygonal coast/water boundary is still unchanged.
- Ground: rubble and native rock roots are substantially richer internally,
  but the abrupt source/sand seam, holes/raised edges and large source rocks
  remain conspicuous. Scale-four 1k detail is also limited.

**REJECT as a continuous coastline/production solution.** This proves actual
permitted complete-mesh acquisition, reversible game insertion and exact
registration only. No CG self-award or acceptance claim.

## Validation and reproduction

```sh
cd /Users/liu/Code/wingsoffire-cg-shoreground58-20261101
# Prove port5319 free first. Never borrow another listener.
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5319 --strictPort
node tools/shoreground58-trial.mjs /absolute/new-captures
node tools/shoreground58-lifecycle.mjs /absolute/new-lifecycle
npm run build
node tools/shoreground58-integrity.mjs /absolute/new-captures
node tools/contact-controller-regression.mjs
node tools/shellsupport36-regression.mjs
node tools/atriumlight37-regression.mjs
git diff --check
```

New checks cover default exclusion, matched camera/pose/light/time,
full native geometry arrays, unchanged terrain/forest/placements, exact
registered triangle count and real surface query, the real entry button,
PNG dimensions/hashes, original source hashes, licensing and production
exclusion. Lifecycle cases: HTTP abort, invalid glTF, actual 15-second timeout,
pending cancel, late real parse completion, double disposal, scan removal,
composed coast removal, actual WebGL context loss/restoration.

Existing regressions: contact-controller **4/4**, shellsupport36 **12/12**,
atriumlight37 ownership **3/3** pass. Production build passes with the existing
large-chunk warning. No full-game, cold-load reliability or native-GPU suite.
Rendering is headless Chrome/SwiftShader, **not GPU/FPS evidence**.

Preserved genuine early failures: `first/` rejected the initial assumption
that collision count must include native degenerate faces; `lifecycle/`
records a harness import of an untransformed bare-specifier module. The
final tools use the actual Vite-loaded loader identity and independently
verify the exact native degeneracy inventory. No gates were weakened.

The inherited **74–90 mm foot-gap FAIL remains OPEN**, not remeasured or
fixed by this ground trial. Current exact12phase fold0/0 remains distinct
from historical392/373 expectedFAIL. Original strictoutside7/max1, membrane
and dense244 occlusion negatives remain OPEN. No core world, flight,
collision, dragon, camera or production implementation changes.

Primary/annotated1.0, ports5175/5178, prior assets and user `node_modules`
remain untouched. Only guarded loopback port **5319** was used. Parent alone
integrates/publishes. Collector-owned result.md/progress.jsonl/exit and
wrapper-owned exit.json were not written. No agents, messages, remote Git,
publication, configuration, scheduler changes, install, login or native GUI.
