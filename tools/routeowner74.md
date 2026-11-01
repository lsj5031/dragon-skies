# Continuous route CPU owners

The original floor is still failed. This is an owner diagnosis, not a browser,
GPU, CG, FPS or timing-gate pass. Production collision source is unchanged.

## Repeated premise

Making lookup/traversal cheaper alone was assigned the second-settle imbalance.
The restored response key/cache path was removed after measurement; the exact
ordered DFS stack still failed the continuous gate at 234/480 steps. Do not
assign another lookup/cache/refit bypass before measuring the live owners.

## Run

Use new absolute evidence directories:

```
node tools/fromstart73.mjs /absolute/early --route --profile
ROUTE74_START=192 node tools/fromstart73.mjs /absolute/late --route --profile
node tools/routeowner74-report.mjs /absolute/early
node tools/routeowner74-report.mjs /absolute/late
node tools/routeowner74-regression.mjs /absolute/prior1138/route /absolute/early /absolute/check.json
```

Both diagnostics boot actual main/flight/rig/world and execute the uninterrupted
original fixture/input prefix. Each samples 32 complete second-settle steps,
not geometry samples or reconstructed poses. The late run executes the first
192 second-settle steps before sampling. The original 180000ms phase bound still
applies, including profiler overhead. Expected exit code 2 means an explicit
`BOUNDED_DIAGNOSTIC_STOP` or a real timeout; inspect the receipt, never count
either as an acceptance pass.

No serialized boundary is created in profile mode. No world/rig/input/collision
owner is replaced. The partial CPU presentation platform's previously documented
unsupported browser/render/audio owners remain unsupported.

`owners.json` records coarse production owner timers by phase. The proposed
protection timer includes nested restored protection, so those rows overlap.
`accepted-publication` includes the accepted hierarchy rebuild, not just copying
envelope fields. Sampling uses Node's built-in inspector at a requested 1ms
interval. It is statistical CPU attribution, not exact per-call accounting.
`second-settle.cpuprofile` and the bundled source are retained.

Use **source-ranked-stacks.json**, not raw `ranked-stacks.json`, for original
source lines. The reporter checks original source/driver hashes, then resolves
observationally transformed lines to exact original line text or its preserved
prefix. Unresolved injected lines stay explicitly unresolved. Raw inspector and
source-map positions are retained, not mislabeled as original production lines.

## Early window observed

32 steps took 8910.657ms. Only 2 proposals rolled back, so this window alone
cannot explain the much later timeout.

Inclusive boundary times:

| Owner | ms / 32 steps |
|---|---:|
| Accepted publication, proposal | 2454.275 |
| Mesh refit/world covers, proposal | 2031.342 |
| Proposal hierarchy | 1682.429 |
| Terrain, proposal | 1015.220 |
| Solid response, proposal | 666.410 |
| Restored protection (nested) | 553.882 |
| Final sweep, proposal | 255.903 |

Sampled self time: `ensure` 2282.549ms, GC 1130.722ms, `protectObject` 767.574ms,
`tightContactTriangle` 607.349ms, terrain `sweep` 473.353ms.

The highest non-GC sampled chain is
`main.step → original protection observer → protectObject → coverHierarchy → ensure`.
Original source locations: collision hierarchy 850–895 (`ensure` 857), proposal
hierarchy call 1272–1273, accepted publication 1483–1503, mesh refit 1166–1270,
tight contact 1085, terrain sweep 96, terrain protection 1277–1324.

## Checks

The new regression compares all seven real CPU checkpoints with the previous
uninstrumented continuous run: every actor mesh position/index/matrix, object
transform, root, controls, complete cover proof, support, physical/other-world
observations and cover count. All 79088 actor triangles/70 visible meshes remain.
A changed actual vertex and an omitted mesh both fail the comparison.
This is an observation mutation test, not a production source mutation.
The Mutator executable was unavailable.

The original startup regression also passes, including its zero-dt production
step mutant. Existing production build passes with the existing large-chunk
warning. No sparse candidate-order benchmark or missing-history audit was run.

No production fix is bundled with this diagnosis. Full candidate order and
collision acceptance remain the production implementation, byte for byte.
No full acceptance-route rerun is justified without a measured fix.

## Late window, decisive imbalance

Steps 193–224 took **26753.068ms**; 31/32 proposals restored the accepted pose.
The full uninterrupted second-settle prefix reached step 224 at 158341.163ms,
then stopped diagnostically. It did not pass or extend the original 180000ms
bound. Steps 225–480 and second-sustained/edge-departure/outside were unexecuted.

The following boundary regions are disjoint sums of proposal/restored rows:

| Rank | Production region | ms / 32 steps | Source |
|---|---|---:|---|
| 1 | Solid response, including per-push terrain rechecks | 7197.103 | collision 1334–1422 |
| 2 | Mesh refit and world cover construction | 5165.195 | collision 1166–1270 |
| 3 | Proposal hierarchy construction | 4069.746 | collision 850–895, 1272–1273 |
| 4 | Accepted-body retreat projection | 3753.779 | collision 933–1074, 1462–1467 |
| 5 | Accepted publication, including accepted hierarchy | 3317.003 | collision 1483–1503 |
| 6 | Initial terrain constraints | 2301.319 | collision 1277–1324 |
| 7 | Complete final solid sweep | 809.580 | collision 1427–1447 |

Nested restored protection alone took 9595.480ms. Proposal solid response
7169.886ms + retreat 3753.779ms + nested restored protection 9595.480ms account
for about **76.7%** of the measured window. This is the measured assignment
imbalance: 31 rejected proposals, 31 full retreat/restore paths, only 1 direct
accepted publication. Those mandatory constraints cannot be removed.

Late sampled self times, original source lines:
- `ensure`, collision:857, 3891.078ms.
- terrain `floor`, collision:52, 3119.478ms.
- GC, 2680.851ms (not an additional disjoint owner).
- `tightContactTriangle`, collision:1085, 1428.329ms.
- `mayHit`, collision:898, 1403.394ms.
- `supportSweepFraction`, collision:684, 1224.495ms.
- `sweepMayHit`, collision:655, 1086.059ms.
- `coverCandidates`, collision:897, 1071.845ms.

Observed hot chains include:
1. `main.step → protectObject → terrainDepth → floor` (2831.866ms self-leaf
   samples on this chain).
2. `main.step → protectObject → restored protectObject → coverHierarchy → ensure`
   (1191.410ms on the nonrecursive ensure chain, plus recursive variants).
3. `main.step → protectObject → projectPosedBody → coverCandidates → mayHit`
   (639.803ms).
4. `main.step → protectObject → solidCorrection → signedTangentCorrection →
   supportSweepFraction` (570.768ms).

The first region owns terrain work repeated after solid pushes, whereas region
6 measures the initial terrain block only. Do not misattribute all `floor`
samples to region 6. GC and inclusive restored protection must not be added to
the disjoint table.

No measured semantics-preserving production fix was established. In particular,
the stacks do not authorize omitting refits, publishing stale covers, skipping
failed proposals, reducing any sweep or changing response order. The ranked
regions and archived call chains bound the next investigation without assigning
another unmeasured cache/traversal fix.
