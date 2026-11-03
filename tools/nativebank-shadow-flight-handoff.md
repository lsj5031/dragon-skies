# Normal-control native grove shadow route

`tools/nativebank-shadow-flight-checks.mjs /absolute/evidence-directory`

Add `--low-pass` to start at22m instead of32m, keeping the same normal camera/input sequence. This optional lower pass makes the native grove observable below the flight path without moving the camera by hand.

Use the unchanged external licensed grove source server on5351 from the preceding grove/shadow handoffs. Do not start this while another browser owns the scene/server. The1538/B run waited for the parent's `1538/browser-released` marker and independently checked5351 had no listener.

## Scope

No runtime/visual changes were justified by source review. The existing grove route used actual S input but retained the inspection camera's manual mode, so it did not validate moving cinematic-camera/CSM integration. This executable acceptance unit uses the original native grove route's start `(26,32,614), headingπ`, real keyboard input, actual `__advanceFrame` fixed-step/collision path and the normal camera snap. It never sets camera positions or flight intent directly.

It preserves three actual original-game frames before loading native assets, then replays the identical normal-control sequence in a fresh page with `nativeGroveShadows:true`:

* Approach, tick0: S held.
* Turn, tick90:45ticks S, then45ticks A.
* Departure, tick240:150additional ticks S, leaving the22m grove support footprint.

The two pages use the same1600x900 viewport and boot state. Root position/heading, simulation time, projection, camera mode, original light properties, exposure and environment settings must match exactly. Every full dragon node and normal camera must remain within1mm translation and0.0001rotation/scale matrix coefficients. Environment UUIDs differ legitimately between pages; the test compares the same immutable environment's settings, not random UUID strings. The old three-S-only poses0/45/90 are NOT relabeled approach/turn/departure.

The first strict bit-identical full-pose test FAILED and is retained in1538/B/dynamic: root position/heading/time/projection were exact, but turn wing-node translation differed0.000151486m and normal camera translation0.000073357m. This is not a missing CSM update. The real `FlightController._groundAt` uses collision contact height, `_altitudeTarget` uses that ground for target altitude, and `altErr` shapes `wingLift`; the newly inserted native terrain therefore changes posed wings slightly even during identical manually driven travel. The final test records actual target altitude, ground/floor and wingLift channels for both scenes. It does NOT overwrite collision, pose, camera or controls to manufacture equality; the explicit millimetre bounds remain an acceptance limit, not bit-identical dynamic pose parity.

**Timing:** requested1/60s steps run the real1/120s physics/collision/input/camera path. Only intermediate expensive GPU draws are suppressed. Accepted poses invoke `__advanceFrame(0)`, the actual main render path, including sky and the native shadow owner's scene pre-render hook. This is an ordered deterministic4s simulated sequence, NOT4s of foreground RAF, display FPS or native GPU performance.

## Acceptance evidence

At every native pose the test records both actual2048shadow framebuffers, nonwhite texel counts, full packed-depth hashes, previews, light positions/targets, shadow projection/view/matrices and fitted bounds. Camera/cascade matrices and GPU depth must change in both ordered intervals. A deliberately frozen real updater at the moved turn camera must retain the preceding cascade matrices. The next normal main-loop render must update them. This negative is not an alternate production owner.

The active scene must retain all visible native caster/receiver flags and CSM lit-material registration, native terrain receiving/registration, unchanged collision identity, original solar color/intensity and hidden replaced sun (no additional solar contribution). Real keyboard snapshots and actual collision contact queries accompany the route, with sampled body-radius3.4clearance.

Two complete show/draw/hide generations must delete their real GPU targets, release instance batches once, and restore saved original material descriptors, flags, original lights/sun/render hook/renderer shadow state, terrain/material, collision descriptors/identity and forest matrices. The repeated same-view generation must return exact renderer and loaded native ownership counts without reparsing assets. Double final dispose must release all native resources.

The final GPU geometry check uses the complete pre-load original geometry identity inventory: remaining renderer geometry count must equal exactly the set of known originals still GPU-registered. Previously unseen original casters may be uploaded by real shadows; those identities are recorded explicitly, not disposed, hidden or subtracted. This is **not** a claim of equality to the initial color-only cache count, and does not exempt unknown/native GPU residue.

## Limits

No landing, continuous swept full-rig safety, strict outside parity, CPUstrict or native-GPU performance claim. Sampled body clearance does not prove wing/tail clearance. New asset-free source remains unchanged; full build and unrelated suites are intentionally not repeated. CG remains unaccepted. The prior historical full CSM239s timeout and1508timing misses remain failures, not passes.

## Standard-height result,1538/B/dynamic-final

PASS13checks in102.276s. All176visible native meshes registered with cast/receive flags, native terrain receives CSM, collision identity unchanged. Real queried body clearance minima18.221/20.270/23.667m. Two generations release their GPU targets/batches exactly once and restore the complete saved original graph. Loaded ownership and renderer counts return exactly to178live resources,319geometries/36textures after each hide. Final double dispose releases441/441resources,live0,67closedbitmaps;243GPU geometries are all known original identities and10textures remain, with no newly cached original geometries in this run.

Measured turn ground differs9.4851854166371→9.480809174899164m, target altitude45.9621252247774→45.95978918819856m, and wingLift-0.05278611993710686→-0.05281077538783496. These actual channels confirm the retained exact-pose fixture failure's terrain/wing-shaping cause. Root travel is exact. Do not describe full posed rig/camera as bit-identical.
