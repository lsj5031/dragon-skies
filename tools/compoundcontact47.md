# Compound contact 47

Default-off contact/fold integration fix. No pose targets, padding, sweep
thresholds, production defaults, original tools, assets or gameplay changed.

The compact fold owns `rig._poseWing`; exactpaw45's stance owns support posing;
collision owns accepted cover history. The old geometry-version-only cache
validity missed changes in a cover's relationship to the registered support
plane. A coarse compact-finger cover reached the sweep skin while the actual
geometry remained clear, rejecting the whole pose.

With exact support active only, refit support-relative non-limb covers even
when geometry version is unchanged. Split support-adjacent patches before
validation, retaining all triangles, persistent parent identity and original
30 mm padding. Wings never acquire the limb-only support exemption.

Assigned port **5292** only:

```sh
cd /Users/liu/Code/wingsoffire-cg-compoundcontact47-20261101
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5292 --strictPort
```

Existing entry:
`/src/assettrial/combinedflow46.html?q=high&contact=posed&advance=contact&exact=limb&fold=compact`.
Both owners remain default off without their flags.

```sh
O=/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/compoundcontact47
node tools/compoundcontact47-run.mjs "$O/after"
node tools/compoundcontact47-flow.mjs "$O/flow"
node tools/compoundcontact47-checks.mjs exact12 "$O/exact12" --candidate
node tools/compoundcontact47-audit.mjs "$O/audit-padding"
ORIGIN=http://127.0.0.1:5292 node tools/compoundcontact47-head.mjs "$O/head"
node tools/compoundcontact47-regression.mjs "$O/collision-before.js" "$O/regression-mutants.json"
npm run build
```

The evidence paths above already exist. Use fresh output paths for another run.
The focused regression takes a frozen original collision source as its first
argument and needs no browser server.

Result: combined **33.844925 → 15 mm**, original 0–30 mm contact gate PASS,
accepted/no recovery/no pose rejection. All original paired non-wing equality
assertions PASS. Natural replay observes 3,804 complete 79,088-triangle poses.
Gameplay flow 8/8, fold phases 12/12, full-cover/context/padding audit 7/7,
wall/roof/head adversaries 8 cases, focused regression/default differential
and two in-memory mutation controls PASS. Production build PASS with its
existing chunk warning.

Strict **3.39 m root gate remains FAIL** (combined minimum 1.253004 m).
Dense244, membrane, strictoutside7max1 and historical 392/373 failures remain
unchanged. Original red evidence is retained. Headless SwiftShader is not
GPU/FPS evidence. Actual image review still finds rib-led folded strips,
small curled toes and a hovering-looking stance. No CG/release acceptance.

Exact commands, failure/provenance limits, 110 hashed original PNGs and
source hashes: `$O/handoff.md` and `$O/integrity.json`.
Listener5292 is stopped. All changes are uncommitted. Parent alone integrates
or publishes; collector/wrapper completion ownership is untouched.
