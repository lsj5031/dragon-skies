# Asset-first reset52: free acquisition exhausted, whole-rig comparison only

## Outcome

No qualifying richer free complete winged dragon was acquired from the three
new exact author sources. The fallback is implemented in the **actual game**:
the already-acquired MattBas whole dragon rig, with original authored flight,
compared against the original warm dragon. **Not a CG upgrade or recommendation
to replace the original.** No partial-wing tuning or new color/material/bone
edits. Both rejected authoredwing50 and authoredmotion51 remain byte-exact.

Verified before edits: trusted local worktree
`/Users/liu/Code/wingsoffire-cg-assetreplacement52-20261101`,
branch `cg/assetreplacement52-20261101`,
base `16ee7e1aa539644d846e9f671d6fc10b1e3f9cd3`.
No canonical remote, Git fetch, push, publication, account, gated acceptance,
install, spend, config/scheduler change, recursive agent or native GUI.
Source is deliberately uncommitted. Parent alone integrates/publishes.

## Exactly three new leads

Read HANDOFF, dragon32/wingasset34 records and both earlier asset-dragon boards
before research. All research used Tinyfish **search/fetch CLI only**. Its
upgrade notice was not followed.

1. **DrakanFyr, Dragon**:
   https://opengameart.org/content/dragon-3 . Exact per-asset **CC0**;
   anonymous `dragon.3ds`, 33.8 KB, explicitly unrigged/unskinned.
   Actual author preview has green flat angular anatomy and coarse membranes.
   Reject richer-anatomy/rig premise. No texture/action inventory established.
2. **artist71, A three headed lizard or dragon creature**:
   https://opengameart.org/content/a-three-headed-lizard-or-dragon-creature .
   Exact per-asset **CC-BY-4.0**; `dragon3headed.tar_0.gz` and
   `dragon3headed_revised.tar.gz`. Author claims rig, textures, ~24k triangles
   and no animations. Actual preview has detailed green scales and three heads
   but **no wings**. Reject required winged anatomy.
3. **bitiquinho, Dragon**:
   https://opengameart.org/content/dragon . Exact per-asset **CC0**;
   `dragon.blend`, tagged static mesh. Actual preview shows a simple smooth gray
   cartoon dragon, broad coarse straight-supported wings, no rich membrane or
   textured surface. Rig/actions/textures not established. Author identifies an
   early Blender/tutorial model. Reject richer replacement premise.

All three previews were downloaded from their exact author links, hashed and
actually inspected. No model archive passed this screen, so there are no
invented model hashes or parsed inventories for these rejected leads.
Raw Tinyfish official rights/file-link responses, previews, exact byte counts,
SHA256 and exhausted-lead decision are in the evidence directory below.
This concludes this bounded free acquisition, not a claim that no free model
exists anywhere. A concrete zero-spend alternative is the delivered whole-rig
comparison; a richer model still needs an author-provided openly licensed
anonymous archive or separately authorized local source, not invented spend.

## Run the isolated actual game

Only assigned port **5305**. Ports5175/5178 and primary/annotated1.0 untouched.

```sh
cd /Users/liu/Code/wingsoffire-cg-assetreplacement52-20261101
node --input-type=module -e 'import {createServer} from "vite"; const s=await createServer({root:process.cwd(),cacheDir:"/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/assetreplacement52/vite-cache",server:{host:"127.0.0.1",port:5305,strictPort:true}});await s.listen();s.printUrls();'
```

Open `http://127.0.0.1:5305/?q=high&dragonAsset=whole52`.
The native button switches the complete original/candidate. The select chooses
the four exact author actions or unanimated static bind pose.
No query means no trial or asset request. Whole52 selection takes precedence
over preserved partial-wing queries, without modifying their implementations.
The build excludes the module, dev globals and complete acquired directory.

The maintained Three.js GLTFLoader parses the exact prior acquired author GLB.
No dependency/framework. Original controller, camera, lights, gameplay collision,
anatomy and world bytes remain unchanged. The complete author model receives
one rest-length normalization and follows the original root. No retarget,
partial extraction, material replacement or synthetic animation.

Actual parsed inventory: **2,698 triangles, 65 bones, one MeshBasicMaterial,
16×16 embedded atlas**, four actions, each 195 tracks:
Flying-loop 1.041667s, Idle-loop 1.458333s, Run-loop .833333s,
Walk-loop 1.666667s. The original author archive and all three original members
are retained under `public/assetreplacement52/`, with source/credits/license and
verified per-file SHA256 in PROVENANCE.json. CC-BY-SA-4.0 applies to the asset
and adaptations; not an automatic relicensing claim about independent game code.

**Independent safety gap:** candidate anatomy has no registered gameplay
envelope, landing/gait adapter, fire/carry sockets or control-to-clip blending.
The original invisible rig continues to own gameplay. Same-state collision
equality proves no collision edit, NOT safety of this different visible mesh.

## Checks and evidence

Evidence:
`/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/assetreplacement52`.

```sh
node tools/assetreplacement52-trial.mjs /absolute/new-output
node tools/assetreplacement52-late-decode.mjs /absolute/late-decode.json
npm run build
node tools/assetreplacement52-integrity.mjs /absolute/completed-output
node tools/contact-controller-regression.mjs
```

New checks are the three assetreplacement52 tools. Main real-game test:
**21 checks pass, 16 original uncropped 1600×900 PNGs** in `sample-v2/`,
with per-capture SHA256, original body hash, camera/light/control/root/collision
state, source hashes and actual parsed inventory. Three paired whole/side/head
views and five ordered same-state flight pairs. Real native button/select,
actual skinned vertex motion, removal/reload/context/cancel, HTTP/decode fallback,
and exact-once tracked GPU-resource disposal pass. Browser exits0.
An eight-minute stale / twenty-minute total watchdog bounds the main harness.
The first retained whole candidate PNG was saved **288.681 seconds** after the
wrapper's recorded start, below eight minutes.

`assetreplacement52-integrity` passes: **617** pre-existing tracked source/asset
files byte-exact to the trusted base, only the intended dev-entry insertion in
main, verified archive/member hashes, actual GLB structure, all sixteen original
PNG dimensions/hashes, no trial in production. Production build passes with
the existing large-chunk warning. JS syntax and diff whitespace pass.
Existing controller contact test passes all four 60/120Hz flat/slope cases.
Separate real embedded-image delayed-decode checks **2/2 pass, exit0**:
cancel and the unchanged15s timeout both keep the original visible, prevent
late attachment and close the actual author image bitmap exactly once.
Original parsed meshes, not substitute fixtures, are used.

Failures retained, not hidden:
- `sample/` failed the first test's broad URL substring check because the
  isolated Vite cache's filesystem URL contains the task directory name.
  The corrected check uses the actual public request pathname. No application
  gate was relaxed; the completed `sample-v2/` run passes.
- The first integrity attempt hit Node's 1MB exec buffer reading an old large
  binary. The final check compares exact Git blob IDs locally without piping
  large binaries through child-process stdout. It passes all617 files.
- Existing `contact9-bounds-regression.mjs` **fails** at line28, via the final
  geometry/transform invalidation comparison at line63. It compares a historical
  `6efe47e...` collision implementation to the current one. Current collision
  code and the old test are unchanged from this task's trusted base. Retained
  `existing-bounds-failure.log`; not repaired out of scope or reported passed.
- Release coast assets are explicitly prewarmed, then the unchanged five-second
  actual coast gate is required. This is not cold-load reliability evidence.

## Actual image inspection and open gates

Opened original-whole and candidate whole/side/head, first/last ordered flight,
plus all three author previews. Whole rig has coherent attached complete wings,
and ordered flight shows up/down articulation. But flat saturated blue unlit
surfaces, pale claws and angular membranes are visibly far below the original
warm character. The unchanged head camera crops the candidate head/body.
Do not reframe, recolor or microtune away these failures. Original broad warm
membranes and surface shading remain selectable and are preferred.

Headless Chrome/SwiftShader only. No native GPU/FPS claim, CG self-award,
performance, full landing/flight-safety or release acceptance.
Prior exact12-phase fold0/0 is distinct from historical392/373 expectedFAIL.
Neither was rerun here. Original strictoutside7/max1, membrane and dense244
occlusion negatives remain **OPEN**. No gate was weakened or closed.

Collector-owned result.md/progress.jsonl/exit outputs untouched.
Wrapper alone writes exit.json. No user work or prior assets removed.

Port5305's actual listener child **89351**, parent89349, was matched to this
exact cwd and listening socket before SIGTERM. Closure independently verified;
`listener-proof.json` and `listener-closure.json` retained. The initial stop
guard rejected lsof's extra file-descriptor line without sending a signal;
the corrected guard checks the PID records while retaining the complete proof.
Server exit143 is intentional owned-child shutdown, not a build/test failure.
`validation.json` summarizes the checks; it is not a collector/wrapper exit file.
