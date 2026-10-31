# Atrium36: playable interior, not roof overflight

Behavior evidence passes. **Visual acceptance is not awarded. Floor support
remains OPEN:** parent independently measured normalY=-1 and lift 5.466m.
No collision/support policy or gate was changed; collision repair belongs to B.

## Scope and trust

Verified cwd `/Users/liu/Code/wingsoffire-cg-atrium36-20261101`, branch
`cg/atrium36-20261101`, starting SHA
`e0a9f1e4649021490e96b40f83fe393ad0ce2b05` before edits. Local authorized
base only; no remote Git, subagents/messages, publication, research/downloads,
installation, spend, configuration, scheduler or native GUI.
Only `src/assettrial` and `tools` changed. Original assets, dragon, renderer,
camera, collision, terrain, geometry, anatomy and shaders remain unchanged.
Existing untracked `node_modules` symlink is untouched. Collector-owned
result.md/progress.jsonl/exit and wrapper-owned exit.json were not written.
Parent alone integrates/publishes.

## Clearance diagnosis and exact placement

First concrete artifact: `diagnosis/current70m-interior.png`, with
`diagnosis/clearance.json`, before changing the trial scale.
At the existing 70m extent the original dragon measured
13.8041576731 × 3.5330003284 × 6.0639831048m in its initial pose. Central
sampled openings at height 3–5m above scene minimum were only about 8.86m
across Z. At heading π/2 the dragon's wings span that narrow direction.
One lucky open ray at another height does not prove the animal fits.

The complete existing licensed Sponza is now uniformly **2.5×** the previous
trial, not a tiny dragon or edited architecture:

| Quantity | Exact trial value |
| --- | --- |
| Author-space bounds size XYZ | 3720.85400390625, 1555.8757247924805, 2288.233154296875 |
| Uniform author-to-world scale | 0.047032213523099914 |
| World dimensions XYZ, metres | 175, 73.17627930384779, 107.62067030352705 |
| World minimum XYZ | -512.5, 16.591679065698692, 346.1896648482365 |
| World maximum XYZ | -337.5, 89.76795836954648, 453.8103351517635 |
| Starting root placement | -447, 30.591679065698692, 400; heading π/2 |

These are world-space metres, not a claim that the source archive specifies
architectural real-world units. The floor minimum is 0.03m above the highest
unchanged terrain sample on the 175m square, 2.5m spacing. The existing fitted
floor-edge foundation method contributes eight triangles. No flattening,
new proxy, hidden wall, clipped roof or removed cloth. Whole scene registration
adds 262,274 nondegenerate exact triangles.

In the flight pose the unchanged dragon measures
6.0688847536 × 2.7062517179 × 14.1904764175m XYZ. Seven moving samples record
left/right root rays of 9.45–11.45m and floor distances of 8.17–10.99m.
The sampled path is the **open-sky central atrium**, not flight through every
side arch. Rays, framing and this short route do not certify swept-volume
clearance, landing, multi-level support or the rest of the building.

## Play and reproduce

```sh
cd /Users/liu/Code/wingsoffire-cg-atrium36-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5270 --strictPort
```

Open `http://127.0.0.1:5270/src/assettrial/atrium36.html?q=high`.
It enters the actual interior with the existing flight/controller/cinematic
camera. The **Enter playable atrium** button resets normal arrival state and
re-enters the same approach. Existing keyboard controls remain active. Append
`&courtyard=0` for the actual original world at the exact same placement.
The old courtyard35 entry retains its default 70m scale and old button.
No trial entry or asset ships in the normal production build.

```sh
node tools/atrium36-clearance.mjs /absolute/diagnosis-output
node tools/atrium36-trial.mjs /absolute/main-output
node tools/atrium36-occlusion.mjs /absolute/occlusion-output
node tools/atrium36-lifecycle.mjs /absolute/lifecycle-output
npm run build
node tools/courtyard35-integrity.mjs /absolute/integrity.json
node tools/contact-controller-regression.mjs
node tools/contact9-bounds-regression.mjs
```

Run browser checks serially. They prewarm real unchanged coast bytes/images,
without changing the original five-second gate. They suppress RAF for
deterministic steps and omit only the Vite HMR client. They are **headless
SwiftShader/hook evidence**, not native input, GPU timings or FPS.

## Original evidence, failures and actual inspection

Evidence root:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/atrium36`.

- `run6`: PASS, 20 original 1600×900 PNGs, ten exact camera/light/dragon/control
  state pairs, seven ordered flight frames, **24.7259848023m** actual X travel.
  Whole/motion checks require the full dragon bounds within the original frame
  and no architectural solid between the camera and root.
- `occlusion2`: PASS, fourteen original 1600×900 PNGs and seven further exact
  before/candidate state pairs. One fixed side-arch camera records actual
  moving architectural occlusion: 11 centreline ray samples report
  **0,0,2,10,11,11,11** blocked. The animal genuinely passes behind the retained
  arch/cloth. These are simple selected sightline samples, not dense244 closure.
- `lifecycle`: abort, malformed decode, unchanged 15s timeout, loading removal
  and real WebGL context loss/restoration all PASS. Normal removal and context
  loss dispose all 444 owned resources once; original 340,933 solid triangles
  return. No late scene becomes visible.
- Existing asset integrity: PASS, 63 original/derived hashes, 24 textures and
  release exclusion. Existing controller regression: 4/4. Existing bounds
  regression: 32,634 comparisons PASS. Production build PASS with its existing
  large-chunk warning. `verification-summary.json` records exact dimensions.
- `run1`, `run3`–`run5` retain genuine coast fallback failures. `run2` retains
  a test wait timeout: RAF was disabled but the new asynchronous entry wait
  accidentally used RAF polling. Fixed that wait to explicit 100ms polling,
  not a longer asset deadline. Candidate-first ordering subsequently passed
  both unchanged coast-success gates; cold-load reliability is not established.
- `occlusion` retains a failed first side-camera choice facing solid cloth.
  Its all-blocked frames were inspected, not deleted. The replacement camera
  was selected using actual scene raycasts; nothing in the scene was moved,
  hidden or made transparent. The actual later frames intentionally lose the
  dragon behind architecture, while run6 separately preserves whole/face views.

Actual originals inspected: diagnosis, candidate diagnostic, run6 whole/face/
context and ordered motion 3/6, failed occlusion 3, occlusion2 0/2/3/6.
The whole and close face are readable against coherent masonry, with the
original warm dragon unchanged. Black arch undersides remain stark, saturated
cloth competes with the dragon, and the finite exterior/outer-world mismatch
has not been repaired. The side view deliberately has a large foreground arch;
it is occlusion evidence, not a proposed hero composition.

License/provenance remains the exact existing McGuire CC-BY-3.0 archive
distribution, Frank Meinl/Crytek with Morgan McGuire corrections:
`public/courtyard35/PROVENANCE.json`, attribution and original license evidence
are unchanged. No new model search or download.

**No CG self-award.** Five-second coast-load, strictoutside7/max1, membrane,
dense244 occlusion and courtyard floor-support negatives remain **OPEN**.
Current exact12phase fold0/0 is distinct from historical392/373 expectedFAIL;
neither fold suite was rerun or reclassified. This is a short playable sample,
not acceptance of general architectural traversal.
