# Bounded continuity + existing glade comparison

Tools-only continuation of trusted local base
`9189f3e43be76b3af3ebca31c8715e9dcb9b9369`. No runtime, asset, placement,
camera solver, smoothing constant or existing visibility threshold changes.

`camera-continuity-semantics.mjs` repairs a demonstrated harness defect:
archived Vite optimizer-version imports return504 and prevent readiness.
It rebinds only matching dependency URLs to the live serving process,
retains raw/executed hashes, and keeps the90-second readiness limit.

## Reproduce from the local tools commit

Use installed dependencies. Keep the immutable local continuity20/glade18
evidence directories in the output directory's parent.

```sh
cd /Users/liu/Code/wingsoffire-cg-continuity21-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5241 --strictPort
```

In another shell, choose a fresh absolute evidence directory. Copy the
authorized local `continuity20/before-served-main.js` into it.

```sh
PORT=5241 node tools/camera-continuity-semantics.mjs /absolute/evidence
PORT=5241 node tools/continuity-glade-replay.mjs /absolute/evidence
PORT=5241 node tools/glade-composition-lifecycle.mjs /absolute/evidence/lifecycle.json
node tools/continuity-glade-evidence.mjs /absolute/evidence
npm run build
```

The replay drives the actual1600×900 game at244 sequential fixed ticks
per scene. It compares exact actor/time/controls/input, freshly hashes every
full world-space actor mesh, checks the parent's archived original-camera
trace, records408 unchanged membrane/crown rays per step, and captures
ordered PNGs. The existing glade18 selector remains default OFF and moves
only its two archived trees.

`CONTINUITY_RESUME=/absolute/partial/combined.json` can continue interrupted
measurements **only at the same HEAD and exact runtime hashes**. It still
replays every actor step and camera, freshly hashes every mesh, and reuses
a prior ray row only after exact state equality. A committed tools HEAD
differs from the original measurement HEAD: omit this variable for a fresh
post-commit reproduction.

The evidence checker verifies hashes,1600×900 PNGs,244 exact actor/mesh
matches, maintained12 poses, inherited-ray provenance, unchanged continuity
gates, actual semantics and real lifecycle evidence. Its exit0 means
evidence integrity, not CG acceptance. Visibility failures stay explicit in
`combined.json`; the maintained landing-camera gate is not relaxed.

Full results, ordered image review, failed/interrupted attempts, source and
commit provenance are in the local task evidence roots
`B/continuity21` and `B/continuity21-recovery`. Original south-lane,
strictpixel and historical failed fixtures remain untouched. No all-time
visibility, performance or aesthetic claim.
