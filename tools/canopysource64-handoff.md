# Canopysource64 bounded handoff

**Source-correspondence problem fixed in an isolated default-OFF proof.
Not an accepted visual replacement. Parent remains sole integrator/publisher.**

Verified cwd `/Users/liu/Code/wingsoffire-cg-canopysource64-20261102`,
branch `cg/canopysource64-20261102`, start
`d64c0208425a1a440b5960c72f454a63c5009dc9` before edits.
Trusted local continuation, no remote Git. Read forestasset63 handoff/official
board, existing fir/pine receipts and earlier source-coverage findings first.
Research used Tinyfish **fetch content only**, never agent/browser commands.
Its version notice was retained; no upgrade or installation was performed.

## Asset first, actual author source

- Existing official fir glTF source is preserved in prior evidence.
  Its C trunk lacks UVs in the supplier source itself. B has complete UVs.
- Acquired **one original author full-canopy source**, official
  `fir_tree_01_1k.blend`, 218,986,261 bytes, MD5
  `a08031ea8ffb49711b294e1c8213a909`, SHA256
  `153d20aae6d7c63a4c52689d91e8bead78f6d17a70e11ef4d03d19953383de00`.
  Acquired its 18 original PNG dependencies, each verified against the
  preserved official receipt. Total new acquisition **274,834,182 bytes**.
- Rico Cilliers (modeling), Rob Tuytel (photography), Poly Haven,
  **CC0-1.0**. Exact download URLs, official MD5, SHA256, license links and
  modifications accompany `public/canopysource64/PROVENANCE.json`.
  The untouched Blend/PNGs remain in task evidence.
- The author Blend has separate complete A/B/C LOD0, LOD1 and LOD2 meshes.
  Crucially, LOD1 uses authored twig cards rather than aggressively simplified
  LOD0 needle geometry. Materials read the actual named `UVMap` CORNER vector
  attribute; the layer was not missing data. Converted its X/Y to a standard
  UV layer with exact per-corner equality before export.
- Selected **complete B LOD1**, no decimation, deletion, new triangle cap,
  rescaling or canopy regeneration: bark 9,582 + trunk 78,776 + twig cards
  35,136 + dead branches 4,970 = **128,464 triangles**.
- Rendered the original author graph before creating the portable derivative.
  `original-author-reference.png` retains the initial vertically clipped
  reference; `original-author-reference-whole.png` corrects only reference
  framing. These are local original-source renders, not copied official
  promotional images, and are not gameplay-lighting comparisons.
- Portable PBR retains exact source material names, diffuse/normal/roughness
  correspondence and continuous twig alpha packed in base-color A.
  **It does not reproduce Blender procedural hue/noise, translucency or mixed
  trunk shading.** This limitation is explicit, not a material-fidelity claim.
  Bundle 30,550,996 bytes, SHA256
  `e18f7d109b580b49a85c3bfaf0289f3d7d36b13fdebf0a5e1970c890a716a8c6`.
- One owner module (`forestasset63.js`) contained **two** unverified original
  tree-alpha assignments. Removed those calls; all downloaded maps and the
  prior rejected evidence remain. No unrelated Jacaranda alpha owner changed.
  Prior forest63 checks remain historical; its old twig-alpha detail assertion
  is not reclassified as a current pass after this requested removal.

## Isolated actual-game proof

Only own **port 5333** was used. Entry:
`/src/assettrial/canopysource64.html`.

```sh
cd /Users/liu/Code/wingsoffire-cg-canopysource64-20261102
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5333 --strictPort
```

Load and Show are separate explicit actions. Default OFF makes no candidate
asset requests. Three native-scale author B LOD1 firs and 48 unchanged licensed
Fern 02 plants, **460,176 triangles**, form one compact woodland cluster.
The first real render showed the ferns too widely spaced; that full run is
preserved in `captures/`. Only their placement radius/center was compacted,
without resizing, recoloring, shader iteration or adding another asset.
Final `final-captures/` contains the denser overlapping native fern patch.

The 150K cap of the previous rejected derivative is not raised or deleted.
This separate complete-source diagnostic is **not a release-budget pass**.
It adds no production import, collider, flight/main-camera change or ground
shader. Trunks remain deliberately passable in the dev proof.

Same-realm loading, unchanged five-second deadline, bounded HTTP/decode/timeout
fallback, cancellation, late-decode cleanup, context-loss disposal, idempotent
unique resource disposal and overlapping-load ownership are implemented.
No scene group becomes visible before successful explicit Show.

## Checks and original evidence

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/canopysource64`.

- New `canopysource64-checks.mjs`: **18 PASS**, 14 original **1600×900** PNGs
  per run, whole/ground/forest and four ordered paired route stops.
  Per-image SHA256, exact camera/projection, time, dragon body/control hashes,
  lighting, collision count and original forest count are retained.
- New `canopysource64-detail.mjs`: **5 PASS**, four matched original 1600×900
  fern/crown close-ups; exact 460,176-triangle inventory and overlapping
  real-load ownership. Final total **18 matched gameplay originals** per run.
- New `canopysource64-late-decode.mjs`: **2 PASS** in
  `settled-late-decode/`. Holds actual completed GLTFLoader decode past
  cancellation or the unchanged five-second timeout; all **17** decoded
  resources dispose exactly once, nothing attaches or becomes visible.
  This exposed and fixed a real bug: disposal previously cleared the timer
  without settling `ready` while decode was held. An explicit cancellation
  promise now settles readiness promptly; late cleanup remains independent.
  The final lifecycle rerun/captures are in `settled-captures/`.
- New author round-trip proof: all per-material triangle positions/corner UVs
  match at 1e-6 precision after required float32 glTF V-axis convention
  conversion. Packed source alpha maximum error **0.0020599365**, within
  one 8-bit quantization step. Both opaque and cutout populations verified.
  No geometry/material correspondence assumed from filenames alone.
- New integrity checks: **6 PASS**, all existing tracked public assets,
  world/hero/flight/collision/main camera and build inputs byte-equal to base;
  all 19 new downloads verified; exact source triangles/UVs/embedded textures;
  rejected assignments removed; production excludes the trial/bundle.
- Existing `node tools/coastal-vegetation-lod-checks.mjs`: PASS, all eight
  original pine files and original material/texture/scene parity preserved.
- Existing `node tools/contact-controller-regression.mjs`: **4 PASS**,
  60/120 Hz flat/slope cases. Existing `npm run build`: PASS, unchanged
  >500 kB chunk warning. No dependency, package or build-gate change.

First actual-game original arrived **317.004 seconds** after verified start,
within eight minutes. `integrity.json` retains a complete original-image hash
manifest, exact dimensions and actual environment UTC timestamps. It verifies
**620** previously tracked source/asset files against the trusted local base.
The final settled-cancellation rerun passed the same 18 + 5 checks. Seventeen
of its 18 PNGs are byte-identical to the already inspected compact-cluster
run; its changed whole-before original was also inspected directly.

Own listener **CHILD PID38503**, parent38501, was proved by exact port5333,
command and cwd immediately before SIGTERM. Only that child was stopped.
Port5333 closure was independently verified; `listener-shutdown.json` retains
both proofs. No other listener or protected port was stopped.

Preserved diagnostic failures: initial round-trip comparison incorrectly
assumed `1-(1-v)` is bit-identical in float32. Actual required glTF V conversion
explained the last-decimal UV mismatch; triangle/material counts were equal.
The second harness attempt incorrectly assumed imported base color connected
directly to a texture; Blender inserts a vertex-color mix. Upstream graph
traversal fixes the harness, not the asset. Blender can exit zero on Python
assertion failure, so verification now uses `--python-exit-code 1`.
The initial late-decode harness imported an untransformed module with an
unresolved bare `three` import; failure JSON remains in `final-captures/`.
The corrected harness imports the actual game's optimized loader module.
Its first held-cancel attempt exposed the readiness bug and was interrupted by
the source fix's development reload; that failed report is preserved under
`verified-late-decode/`. The corrected final case independently verifies
cancellation settles before releasing decode. A screenshot-manifest attempt
mistakenly counted 1024-square source textures as screenshots; source textures
remain hash-checked separately and all actual original captures retain their
strict 1600×900 dimension checks.

## Actual image inspection and decision

Inspected original author whole reference, initial and final forest/ground,
whole before/after, final fern/crown detail and final route-3 originals.
The crown now has coherent layered foliage rather than the rejected nearly
bare derivative. The fern close-up shows an overlapping, native-scale patch
around an actual textured trunk/root, not widely separated tiny placeholders.

**Still not accepted release art:** dark/near-black canopy beside mint
procedural trees; small gameplay-scale understory contribution; flat ground
without convincing contact shading; finite patch boundary. A pale horizontal
streak crosses part of the crown view. The ordered route endpoint crosses the
unchanged original dragon wing and is retained as a negative, not motion or
camera-quality proof. Close-ups intentionally do not frame the full hero.
No further alpha, color or shader tuning was attempted.

Original strictoutside7max1, membrane and dense244 occlusion negatives remain
**OPEN**. Current exact12phase fold0/0 is distinct from historical392/373
expectedFAIL; neither was rerun or reclassified. No CG self-award, native motion,
headless GPU/FPS, production performance or collision acceptance claim.
Primary/annotated1.0, ports5175/5178, prior assets and untracked `node_modules`
were preserved. No recursive workers, messages, remote Git, publication,
configuration, scheduler, install, spend, login, gated agreement, private
upload or native GUI. Collector-owned result/progress/exit and wrapper-owned
exit.json were not written.
