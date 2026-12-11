# Dragon Skies

A three.js recreation of a painted dragon-over-the-ocean scene that grew into a
small world: the map's continent, its palaces and dens, seven dragon eggs to find,
and a dragon you can fly yourself — fire, roar, land and carry things.

**Play it now: https://dragon-skies.8scms9knt8xcaev53874.workers.dev** — it runs in a desktop browser, no install. Use `W` / `S` to dive and climb, and `A` / `D` to bank.

Or download the one-file build from [Releases](https://github.com/lsj5031/dragon-skies/releases): `dragon-skies.html` opens straight from disk, with no server.

Current working state, verification results and open issues: [`HANDOFF.md`](HANDOFF.md).

Performance and quality work, with the measurements behind each item and what
was not measured: [`docs/improvements-plan.md`](docs/improvements-plan.md).

![hero](shots/hero.png)

## Run it

```bash
npm install
npm run dev          # http://127.0.0.1:5173
```

Production build:

```bash
npm run build && npm run preview
```

One-file artifact (default world, opens from `file://`, no server):

```bash
npm run single   # -> dist-single/dragon-skies.html
```

What transferred from wok-ing-dead, and what was measured and rejected:
`docs/wok-lessons.md`.

## Deploy

The game is a Cloudflare Worker (`dragon-skies`). Deploy the current tree with:

```bash
npm run build                        # writes dist/ and the worker bundle
cf build                             # builds .cloudflare/output
node tools/prune-deploy-assets.mjs   # drops unshipped acquired assets
cf deploy --prebuilt                 # uploads without rebuilding
```

The prune step prints what it removed; it currently drops the unselected
34 MiB coast scan. The Worker serves `.cloudflare/output/v0/workers/default/assets`
at `/assets/*`. Check the live bundle against the same 60 fps budget:

```bash
node tools/perf-live.mjs --url='https://dragon-skies.8scms9knt8xcaev53874.workers.dev/?q=high' --check
```

That mode samples requestAnimationFrame and the HUD's fps on the production
bundle, because production builds exclude the dev-only `__bench*` diagnostics.

| key | |
| --- | --- |
| `W` / `S` | dive / climb |
| `A` / `D` | bank left / right |
| `Shift` | sprint (wings lock back) |
| `Space` | wing-beat burst |
| `F` | fire breath (hold) |
| `R` | roar |
| `E` | land / take off |
| `G` | grab an egg; otherwise grab a stone / drop a carried stone |
| `C` | swap the cinematic chase camera for free orbit (drag / wheel) |
| `H` | close-up head camera that orbits the skull while it flies |
| `N` | re-roll its mood so it flies a different sequence |
| `M` / Fast travel button | paused atlas; click any named landmark or use Tab + Enter/Space to travel instantly |
| `T` | landmark tour: an autopilot loop past the ten named places |
| `Esc` | close the atlas / end the tour |
| `U` / sound button | enable or mute procedural sound |

Hold a flight key and the autopilot hands over: the same wing-shaping code that
runs the moods then follows your input. Release holds a neutral course for
1.6 seconds, then blends back to wandering (below 0.1 manual blend after
another 0.6 seconds).

URL flags: `?q=low` (lighter terrain, fewer trees, one distant dragon instead of
three) and `?dragon=0` for the world on its own. Look-development flags read
`src/look.js`: `?look=0` renders the raw composer, `?look=prev` the pre-pass
table, `?sun=x,y,z[,intensity]` moves the key, and `?fx=contrast:0.18,sat:1.18`
overrides one finish knob. `?slice=coastal` starts a
continuous three-minute flight along the southern/eastern coast and outer
reefs, driven by the normal flight model, then hands control back. `T` restarts
that route on this URL. It does not teleport or promise timed landmark arrivals.

Sound starts only after a real browser gesture. Wind, wing beats, fire, roar and
low coastal surf share eight fixed audio sources. Atlas, pause and background
visibility suspend sound; page restoration rebuilds the audio graph if needed.
Lifecycle tests do not establish audible sound quality.

![the continent](shots/world-map.png)

## The world

`src/world/map.js` builds one continent, 1.7 km across, from a hand-traced
coastline polygon rather than a union of blobs — the ice lobe in the north-west,
the narrow neck to the desert, the mountain spine, the Mud Kingdom's eastern
bulge, the rainforest across the south and the pointed north-east peninsula. The
polygon is converted to a signed distance field and roughened with noise, which
gives ragged coastlines, beaches and a shallow shelf without hand-placing a
single vertex.

Height comes from ridged noise masked to the spine, an ice shelf, desert dunes
and the Jade Mountain, with a fine crumple pass so the range does not read as
poured clay. Colour is per vertex, chosen from biome masks (snow, ice, alpine
rock, grass, forest, rainforest, mud, sand, beach) and mottled with two noise
octaves. A small injected shader adds world-space grain and fades the scale rows
out as they become sub-pixel, which is what stops the ground crawling at
cinematic distance.

The Diamond Spray River is sampled off a spline with a slow lateral meander; its
channel is carved wider than the water so the mesh can resolve it, and the water
surface sits at the valley rim — any lower and the interpolated bed pokes through
as a chain of ponds. Forests are 1700 instanced pines, denser and darker in the
rainforest, pale and sparse on the ice. The old sea stacks are pushed offshore
and resampled around the coastline.

Ten landmarks from the map are built from boxes, cones and cylinders and welded
into one buffer per material: Queen Glacier's palace on its ice shelf, Queen
Scarlet's red keep, Burn's stronghold, the Scorpion Den, two scavenger dens, the
gate under the mountain, the Jade Mountain arch, the delta bridge and the sea
beacon. Positions live in `src/world/places.js`, shared with the minimap.

## What the dragon can do

**Fire** (`F`) is 150 additive particles with a short hot flare at the mouth and
a flickering point light, all anchored to the head joint each frame; the jaw
opens and the head lifts while it breathes.

**Roar** (`R`) opens the jaw, sends three rings travelling forward from the
mouth and shakes the camera.

**Land** (`E`) hands control to the flight model, which looks ahead in a fan for
the flattest patch of ground — landing on a scree slope leaves the dragon
standing in the hillside — then descends, flares and folds its wings into a
perched pose on its legs. `E` again takes off with a burst.

**Grab** (`G`) first drops a carried stone. Otherwise it collects the nearest
eligible egg, or, if none is in range, picks up a boulder within 19 m and hangs
it under the chest. One press grabs at most one egg; holding G does not repeat.

![fire](shots/fire.png)

## Exploring

Seven glowing eggs, one per kingdom, each marked by a thin column of light and a
dot on the minimap. Fly within 42 m horizontally and 85 m above or below its
home height, then press `G` to collect. Nearby eggs show distance and any needed
climb/descent within 180 m, and **G to grab** when in range. Flying past, waiting,
travel and teleport never collect eggs. Each egg counts once; the counter
sits under the map. Ten landmarks and seven kingdoms are discovered by arriving in
them: a place names itself in the toast before its kingdom does, and discovered
regions get labels on the minimap. When all seven eggs are found the toast says
so.

The minimap is rasterised once from the same height field the dragon flies over,
so it cannot drift out of sync with the world. It draws the island in biome
colour, the dragon's heading, egg rings (hollow once collected), landmark dots
and the discovered region names.

**The atlas** (`M`) is the same chart at full size, rasterised lazily at 560 px
on its first open and then cached, over a painted sea. It pauses the simulation
— `advance` refuses to accumulate time while it is open, so closing it does not
fast-forward the world — and draws the discovered regions, the landmarks, every
egg and the dragon's own arrow. All ten named landmarks are available, including
unvisited ones, via map dots or native destination buttons. Only actual arrivals
count as discoveries; visited destinations turn gold. The two scavenger dens
have area labels in the destination list.

Travel arrives over the landmark center, or at most 60 m away where discovery
footprints overlap, rather than starting a 150 m fly-in. It samples nearby
terrain and adds 62 m clearance, preserves heading, stops a tour, clears old
fire/roar and motion, resets the camera and gives the usual 1.6 s neutral-course
grace. A carried boulder stays with the dragon. These are terrain/footprint
checks, not general mesh collision proofs. On small screens the destination
buttons wrap and the panel scrolls; `Tab` stays in the atlas, and `Esc`, Close
or the backdrop dismiss it.

**The landmark tour** (`T`) hands the dragon to a small autopilot in `src/tour.js`.
It orders the ten places by nearest neighbour from wherever the animal is, then
steers leg by leg with the same intent layer the keyboard writes to — bank,
pitch, wing beat and terrain clearance all still come from the flight model, so
nothing is on rails. It holds 62 m above the taller of the ground under it and
the ground at the landmark, and turns for the next place once it has flown inside
that place's discovery radius — so the tour charts the island as it goes, and
only abandons a leg when the landmark is already well behind the wing. Any
flight key, `T` again or `Esc` takes the controls back; the camera stays
cinematic so the landmarks pass through the frame.

## What is actually being simulated

Nothing is a canned animation — no imported models, no baked clips.

**Anatomy** (`src/dragon/anatomy.js`) is a forward‑kinematic rig. Chains of links
are walked in the frame of their parent, so the torso, an 8‑segment neck, a
12‑segment tail, two 5‑segment wings and four legs all move as one animal. Control
values (arch, extend, spread, sweep, fold, tuck…) are the only inputs.

The head is modelled at its own scale and blown up 1.36× on the neck. It is a
proportion question rather than a detail one: against the painting the model's
animal was compact — a chest as deep as its head is long, wings dwarfing it —
while the render was a long‑bodied glider with a small skull. The head's scale
and the torso's keel (`0.40` of extra depth through the chest) have to move
together, or the head ends up perched on a barrel.

**Wings** are driven by an asymmetric beat: p = 0 is the top of the recovery,
`0 → π` is a fast power stroke, `π → 2π` a patient recovery. Elevation, sweep,
feathering twist, elbow/wrist fold and finger fan are all phase‑offset down the
chain, which is what makes a beat read as a wave travelling out to the tip.

**The wing is a fan, not a sail.** Five digits leave the wrist — the leading one
continuing the arm, four more splitting back toward the trailing edge, each
ending in a hooked claw — so the margin between two of them scallops instead of
running as one smooth curve. That is the whole planform. With the digits ending
*inside* the sheet (deriving the trailing edge as an offset curve and aiming the
digits at it, the previous construction) there was no free margin to scallop, so
the wing came out a paper dart whatever the chord profile was: wide where the
curve was wide, with the three ribs stopping short of the edge as bare lines.

Everything else follows from the fan. The sheet is a grid over the digit rays;
the scallop pulls each panel's outer margin in toward the wrist; the fingertips
stand a little proud of it with a claw on each. The membrane between the arm and
the flank is a *second* two‑rib patch (`armRibs`): every digit meets at the wrist,
so the digit fan's inner edge correctly collapses there, and without the arm patch
the whole inner third of the wing was a 0.3‑unit strip with a sail hung off its
tip. The two patches share the wrist→hip line, and the arm patch is a *ruled
quad* between the arm and the flank — shoulder→wrist on the leading edge,
shoulder‑flank→hip on the trailing one. Running the flank rib back out to the
wrist as well made both ribs meet at the same point, so that corner collapsed
and the patch twisted into a bright wedge at the wrist in every three‑quarter
view. It also carries a few soft spanwise folds (`ripple`): one dome of sag
lighted as a single flat plane, and it is the biggest pale surface on the animal.

`node tools/planform.mjs` prints the chord‑versus‑span of the posed wing and
`node tools/wingmap.mjs` the span/chord position of every fingertip plus an ASCII
planform, so the shape can be checked as a number instead of by eye. It reads
**2.36** today against the painting's ~2.4.

Span *against the body* is the other number, and it was the one that was wrong:
the painting's half span is about 1.4 body lengths, the model's was 0.77. The
wing scale is 1.52 rather than 1.42 for that reason — with the digits, the fan
and the membrane all human‑scale relative to the animal, a smaller wing made a
compact animal read as a long‑bodied glider however good the outline was.

Lengths are easier to check in **heads** than in body lengths, and there the two
halves of a wing turn out to be nearly equal: the painting's arm is 2.6 heads and
its hand 2.4, where the model's hand was 1.7. A short hand on a long arm is the
difference between a bat's wing and a hang glider's — the fan is the part that
carries the silhouette. The hand is 2.05 × WS long, and the trailing edge is
attached one ring further back (`TAIL_N − 5`) so the chord grows with the span
and the aspect stays at 2.36.

**The membrane** (`src/dragon/parts.js`) is rebuilt every frame from the real
ribs: the leading edge, four digit rays and a rib back to the hip, resampled and
interpolated; the
sheet bows away from the bone plane between the ribs (zero *on* them, or the bone
tube disappears under it from the far side), and a per‑vertex lag lets the skin
trail behind the bones. The lag is a *time constant*: it divides the
smoothing rate, so a small value means "locked to the bone". (Using it as a blend
weight instead makes small values mean "never moves", and the skeleton flies out
from under the sheet.) The sheet is pale almost everywhere — the dark ribs are
lines *on* cream, not a brown wash over it — but the wash toward the body is
strong: the plagiopatagium, the panel between the arm and the flank, is distinctly
orange in the painting, and only the digit fan is bleached cream. Carrying the
warning 55% of the way to the warm root left one pale colour with a faint tint at
the far edge; it runs 85% of the way now.

**Transmitted light is directional**, which is the whole difference between hide
and paper. The material carries a `uSunDir` uniform (`setMembraneSun`), and where
the sun is on the far side of the sheet from the eye the emissive term picks up a
warm glow — so the wing lights up from below and goes flat when the eye and the
sun are on the same side. A flat lift on the back face can only ever brighten the
underside uniformly; it was the cheap version of this and it read as a tarp. A
small flat floor remains so a wing rolled fully away from the light still shows
its ribs.

The trailing margin is **scalloped**, and the bite is an absolute distance toward
the wrist rather than a fraction of the panel — 0.15 of a unit on a 6‑unit half
span, about a quarter of the gap between two tips. At 0.05 the margin was four
straight lines and the fan read as a kite; past 0.30 the webs became semicircular
bites and the hand read as a tulip petal.

The **gauge** of the bones is the other half of that read, and it is a contrast,
not a number: the arm is a heavy dark bar (0.170 at the shoulder) and the digits
are fine rods (0.058 at the wrist, 0.020 at the tip) — about 3:1. At 0.110 the
fingers were two thirds of the arm's gauge and every wing read as a fan of four
fat bones with a sheet hung behind it. The leading‑edge profile also swells again
at the ring that lands on the wrist, so the joint reads as a boss where the four
digits and the thumb meet, and each digit ends in a hooked talon about a tenth of
the hand's length, standing proud of the margin.

The two patches are separate meshes, so their vertex normals cannot agree along
the wrist→hip edge they share, and that join shades as a crease whatever their
colours do. A dark **tendon** runs down the seam: it turns the crease into
structure, which is what the painting draws there anyway. Near LOD only — two
extra draws a dragon is not worth it on the five background animals.

Every tube's end cap is wound the **opposite** way from its barrel. That is
invisible on a horn (the end ring is a fraction of a millimetre across) but it
punched a hole in every blunt end: with the fan backwards the cap was
back‑face culled and the snout tip showed the sky through the muzzle.

**The legs** are a three‑link chain per limb with a radius profile, not a tapered
stick: a heavy haunch at the hip, a sharp necking‑down to a slim shin, then a
foot with bulk of its own and three curved talons. The front pair is the same
shape at about half the mass and sits forward of the chest, where the reference
holds it.

The two pairs are posed **differently**: the hind legs hang loose in a shallow Z
under the belly with the claws down, the forelegs fold tight against the chest.
Damping both toward the same middle tuck gave a pair of short orange blobs on
each side, and with the knee and ankle both folding the same way the whole limb
sat inside the chest's own silhouette — it read as a patch on the belly rather
than as legs. The low‑tuck knee and ankle values are the *hanging* ones (0.62
back, 0.40 forward) and the tuck controls take it from there.

**The crest** is a row of real 3D blades swept back off the spine, placed from the
body's rotation‑minimising frames each frame, so the ridge bends with the spine.
It has its own near‑matte material: a blade is a small, highly curved cone, so
sharing the wing bones' semi‑gloss surface lit the whole blade with one specular
lobe and turned a dark‑brown spine pure cream. It is also small — about a fifth
of the neck's own depth — because the reference's ridge is a fine sawtooth, not a
row of sails. Measured against the painting, the tail's ridge teeth stand barely
0.2 of the tail's own width; the blades started at twice that and turned the
animal into a stegosaurus. The height profile is **three** Gaussians, not two:
peaks over the nape and near the tail tip left the whole back bare between the
shoulders and the rump — the widest, most sunlit stretch of the animal, and the
one place a continuous ridge shows. The painting's sawtooth runs unbroken from
the nape to the tail tip.

Two things keep it reading as a ridge rather than a dotted line. The blades are
**wider along the body than they are tall** (1.5×), so neighbouring teeth nearly
touch, and they are thick enough across the ridge (0.24 of their width, not 0.16)
to survive being seen from straight above — which is where the chase camera
spends most of its time, and where a thin blade is a hairline.

**Flight behaviour** (`src/dragon/flight.js`) is a wandering intent generator
(soar / climb / glide / cruise / swoop) feeding a coordinated‑turn model: bank
comes from turn rate, yaw rate comes from bank (`g·tan φ / v`), pitch tracks
altitude error, speed trades against pitch and drag. Wing beat amplitude and
frequency follow altitude error; the head counter‑rotates against the neck to stay
level; the tail acts as a rudder. Glide dihedral sits at 0.11, not 0.18: the wing
carries its own gull bend out at the wrist, and a shoulder dihedral on top of it
held the wings in a 25‑degree V from the chase camera — a soaring bird rather than
the painting's spread wing. Terrain clearance samples the ground under the
nose *and* 36 m ahead, and the animal rides up over any ridge that rises beneath
it. Five more dragons wheel offshore on the same rig at lower detail.

The **sign of the bank** was wrong for a long time, and it is worth recording
because it is invisible in a still. The rig faces +Z, so its left wing runs along
local +X and a positive rotation about that same +Z lifts the left wing: read as
a quaternion, `+roll` is a *right* bank. But `roll` is driven by the turn rate,
and a positive heading rate is a left turn. Built with `+roll`, the animal leaned
out of every turn — it skidded left while banking right, and the horizon and the
wings disagreed about which way it was going. `_snapshot` builds the Euler with
`-roll`; bank and heading now share a sign, and the chase camera's whisper of
roll follows the body.

The **tail's rest arc** sums to about 125° of pitch. The painting's tail is the
shape that carries its silhouette: it leaves the rump steeply, sweeps up over the
back and hooks forward at the top, so the animal ends in a raised whip whose tip
stops clear of the body. At 45° it barely lifted off the line of the spine and
every profile read as a lizard with a long tail bolted on; at 145° the tip hung
out over the rump and, from above, lay across the near wing's membrane. It is
2.35 torsos long — the longest part of the animal.

That curl is also what exposed a real bug in `framesAlong`. The function seeded
its (parallel‑transported) frame at the *first* point of the path, and the
spine's first point is the tail tip: once the tail curled steeply its tangent was
within a few degrees of vertical, the seed axis fell back to X, and transporting
that seed rolled the whole body a half turn by the time it reached the neck. The
hide was being painted upside down — pale belly colour on the spine, dark dorsal
taupe under the belly — and the belly flattening was applied to the back. The
frame is now seeded at the point whose tangent is most nearly horizontal and
carried outwards in both directions, so the dorsal axis is anchored to world up
over the torso whatever the tail does.

## The dragon, against the reference

The silhouette work is all in tables. `BODY_R` / `BODY_RY` set the half‑width and
half‑height down the spine — a dense spec resampled onto whatever ring count the
LOD uses, so both LODs share one silhouette.

`SKULL` and `JAW` are station tables: every row is
`[z, top line, half‑height, half‑width, boxiness]`, and everything else is
derived. The skull's *underside* traces the bite line (`top − 2·halfHeight`),
which lets the jaw hinge deep and still close flush. The cranium swells to its
widest at the temple, the brow rows lift the top line and half‑height together —
the bite stays put while the skull gains a shelf over the eye — and then top and
width both **step down** onto the muzzle. That step is what turns a tube into a
snout; tapering alone reads as a crocodile.

The muzzle then holds its **depth** all the way to the nose pad and only rounds
off in the last two stations — and the pad itself is a *step*, not a round‑off.
The top line runs 0.308 → 0.304 between z 0.86 and 0.895 and then drops 0.042 in
the following 0.017, with `boxy` up at 0.60 across the shoulder, so the snout
ends in a short steep face with a plate on top of it. Rounded off evenly from
0.85 the muzzle closed in a dome, and no amount of surface detail on a dome
reads as a pad. The nostril pad ridge follows: short, broad and low (0.055
across at its widest), where it used to be two long pale sticks lying down the
top of the snout.

The **socket** is built from three layers, because one is never enough on a
matte hide. The brow shelf is a ridge whose *underside* is painted in a crease
colour (`#3b1d11`) rather than the hide's taupe — a ridge lit the same on both
sides has no underside to be in shadow. The eyelid torus is the same dark crease
colour, not the pale taupe it was, which had put a light halo around a bright
iris. And the iris cap is sunk 0.021 *below* the rim so the brow actually shades
it. The lip line and the muzzle's top edge use that same crease colour, one step
below the banding colour `stripe`: at `stripe` both read as a warm brown line
lying on the face rather than as a cut. The colour split
follows the same rule and is why `ramp` may be a function of the ring: the
cranium's grey→rust break sits just under the eye, while the muzzle's is a
*narrower* grey cap, so one circumferential ramp for the whole skull cannot
serve both. A thin dark ridge runs along the line where the muzzle's flat top
breaks onto its side — surface colour alone shades across that corner rather
than turning it.

Surface detail is fitted rather than eyeballed. `skullSurf(z, θ)` evaluates the
same superellipse the skull mesh is built from and returns the point and outward
normal, so the brow shelf, cheekbone, lip crease, nasal keel and nostril pads are
all wide shallow blades sunk into the surface — not round sausages resting on it.
`θ` is negated to mirror a ridge across the midline, which keeps left and right
identical by construction.

The skull and the jaw both carry two extra stations behind the occiput that
taper into the neck, so neither ends in a blunt cap that the neck tube cuts
across — that stub is what used to draw a crease at the jaw/neck join. The
head's plate lattice also fades out toward the back of the skull, so the
surface doesn't change character in the middle of the join.

Width is not constant with height down the head, and the head is **narrower
across than it is deep**: the temple is 0.212 half‑width against 0.244
half‑height, and the muzzle 0.152 against 0.184. At 1:1 the skull's flat top was
as wide as the head was deep and it read as a brick with the eyes at the
corners. `boxy` eases off down the snout too (0.78 → 0.50), so its top is a
rounded ridge rather than a table. The **cheek still swells out under the brow**
while the muzzle behind the stop stays narrow, so the outline has a step behind
the eye. The painting's head is a flat grey plate sitting on a round
orange cheek with a visibly narrower muzzle bolted to the front, and with the
cheek tapering in step with the brow the profile was one smooth wedge from
occiput to nose — the single biggest reason the model read as a crocodile.

The **neck arc has to come back down** as far as it goes up. `restArc` runs
cumulative pitch 14 → 28 → −34 degrees, so the neck leaves the shoulders, peaks
over the nape and drops the muzzle forward to a head carried *level with the
chest*. The first version only ever levelled off, which left the head parked
0.69 of a torso above the chest where it overlapped the shoulders: the animal
read as neckless from every side, and no amount of head detailing fixed it.

The jaw hangs off a **bite line**, not off fixed heights, and the mouth's
interior is a dark wedge that runs back to `z = 0.05` — all the way into the
corner. Stopping it short of the hinge left the mouth's corner unsealed, and
with the jaw down that corner was a wedge of open air with the sea showing
through it. The wedge is boxy in section, so its walls reach the lips instead
of tapering away from them.

The head also carries its own **stabilisation**, and the sign of it matters: a
link's `x` is "pitch up" and `walkChain` applies it as `frameQuat(-x)`, so
cancelling a chain pitch of `-Σx` takes `+Σx`. With the sign inverted the head
added a second neck's worth of lift on top of the first and flew with its muzzle
fifty degrees above the horizon in every pose.

The eye is a shallow **sphere cap** of iris (so it has a dome and a catchlight)
sitting inside a torus lid arc that reaches over the top of the iris. Its
emissive term is held down at 0.12 of the iris texture: at 0.35 the iris was
brighter than the brow shading it and the eye read as a lamp from every angle,
where the painting's is a dark amber sliver deep in its socket. The cap is
squashed vertically to 0.66 of its width before it is placed: the painting's eye
is a horizontal almond with only the middle third of its height showing amber,
and a round iris at this gauge reads as a cartoon googly eye however good the
texture is. The iris itself is a canvas texture — radial fibres, a hard dark
limbus, a soft‑edged slit pupil — shared by every dragon. Teeth follow the bite
line, their spacing and length both jittered, kept inboard of the lower jaw so
they stay inside the lip, and fine — twelve a side, about a twenty‑fifth of the
head long, where six fat triangles read as a zip.

Horns are swept tubes with a tapered radius and growth rings printed across
them, coloured root‑to‑tip through the per‑ring stripe value, so the crown and
brow pairs and the occiput nubs all still merge into one draw call. There are
two pairs, not three: a pale cream spur was modelled on the cheekbone for a
while on the reading that the painting has one under the eye. Measured properly,
that pale plate is at the jaw hinge — which the ear frill already covers — and
the spur was the wrong instrument either way: rooted by hand it sat inside the
cheek and showed a splinter of its tip, and rooted on the surface it crossed the
lip crease and read as a splintered jaw.

The two pairs that remain are unequal on purpose. The **crown** pair is the
head's whole silhouette from the side. The **brow** pair is a flat hook lying
along the skull about the eye's own depth across; at twice that gauge the head
carried two bull's horns and from the front it was a stag. It points **forward**:
it leaves the orbital rim behind the eye, arcs over the socket and hooks down
toward the snout, so the eye sits inside its crescent — in the painting that dark
stroke is the strongest line on the head, and swept backwards it sat over the
neck and read as a second crown horn. Both hooks sit out at the **outer** brow
corner; brought in toward the midline their two tips met over the crown and from
straight above the skull carried a deep dark slot down the middle of it.

The horns' **albedo** is darker than the skull they grow out of (`#7d5841`, not
the `#b99a75` khaki this was). Pale keratin under a bright key renders as
bone‑white quills against the sky, and the painting's horns are a mid grey‑brown
with a near‑black crease underneath them. The three **occiput nubs** are round
bumps (0.72 across the ridge), not fins: at 0.36 they were 9 mm wide and 36 mm
tall, and three of those in a row read as one dark slot cut into the skull.

The **ear frill** is a polar fan behind the jaw hinge: nine columns, alternating
ray and web, the webs pulled in to 0.86 of the ray length so the margin is
notched. 0.105 across and rooted 0.200 out.

Both halves of its colour were the wrong way round. The rays were painted
*lighter* than the web (`flankHi` over `flank`) and the whole sheet then faded
toward the hide's taupe at the margin — and a taupe plate under this key is pale
beige, which is exactly how it read: a paper flap with pale ribs on it. The web
is now `#cd7238`, the rays `#7c4120` (darker, as stiffened skin should be), and
the margin darkens to `#8f3f1c` instead of desaturating. It is also
**double‑sided**: a single‑sided fan vanishes when the head turns, and its back
faces show as a hole in the cheek.

The **tail's underside** gets its own circumferential ramp (`TAIL_RAMP`). The
torso's pale belly is broad on purpose — it is the strongest value break on the
animal — but the tail is a slim tube, so the same band covers most of what is
visible of it, and dead astern the raised tail shows its concave underside and
nothing else. The orange is carried round to ‑0.30 there and the pale confined
to the last third, in a `tailBelly` a good deal deeper than the torso's
(`#a67c55` against `#e9c49a`): a warmer sand was not enough, since a tube turned
into the key flares even a mid tone to cream.

![head](shots/head.png)

Colour is sampled from the painting with `magick … -format "%[hex:p{x,y}]"`,
not eyeballed. The body is **rust over taupe**: `#8a6150` along the dorsal
scales, `#9d7466` on the upper flank (the painting samples `#986253`, `#9c766c`,
`#ab806c` — a *desaturated* grey‑brown, R−B around 50, not the 69 the old
`#7a4835` had), `#c26f42` / `#cf7a46` as an orange band on the lower flank, and
`#e9c49a` on the belly, which the painting renders as a warm peach (`#e69f5e`)
rather than the near‑white cream it used to be. The taupe runs to 52° down the
flank (ramp stop `c = 0.62`), not just over the spine: the painting's top third
is grey‑brown, and that third is the strongest read of the hide's design. The
wing membrane and its rib bones are the only pale, low‑saturation things on it
(`#fbe9d1` sheet, `#7c3d24` bones).

The **head is three values**, which no single circumferential ramp could do:
grey‑taupe cranium (`#8f6d55`), dark rust snout (the painting's muzzle samples
`#8c522f` and `#9a6442`) and a hot orange cheek (`#c75907`, `#e77d26`, an R−B of
192 — far hotter than the flank's 125). Running the cranium's taupe all the way
to the nose made the snout pale and the head one orange mass; painting the whole
upper body rust made it a different species. `ramp` is a function of the ring,
so the two rungs get different tables.

The previous table read olive‑tan (`#8b7550` back), a full step too grey: rendered
next to the painting it looked like a different species.

Albedo used to sit about 15% *below* the sampled lit pixels, on the theory that
the scene relights everything under a pink sky. Measured side by side at matched
head scale, that correction was the wrong way round: the rendered hide came out a
third darker than the painting's, and the whole animal read as a dark brown
dragon next to a light orange one. The albedos sit **on** the samples now. The
first pass at that raised every channel together and turned a rust animal pink —
what separates the painting's grey plate from its orange cheek is *saturation*,
not value (the lit cheek samples `#e26c04`, almost no blue at all).

The lower jaw's top edge is **derived from the bite line** (`biteAt(z)`), not
tuned by hand — a hand-set column drifts out of register every time the skull's
height changes, and a jaw even 20 mm low shows the red mouth cavity through the
closed lip for the whole length of the head. For the same reason the cavity
itself hangs off the bite line rather than off fixed heights, and the jaw tube's
**top** is painted in the mouth's maroon rather than in skin: that surface *is*
the floor of the mouth, and skin colour there made an open jaw read as a pale
slab with red showing only at the corners.

The cavity is drawn **`BackSide`**. It is a closed tube, so rendered from outside
it was a red loaf lying between the jaws; with the near wall culled you look into
the far one, which is what a mouth is — and the tongue inside it becomes visible.
Its section is elliptical rather than boxy: the cave has to reach the lips, which
sit at the section's widest point, and a square section pushed its corners out
through the cheek as a red patch at the jaw's hinge.

The tongue and the chin are placed in skull space and mapped into the jaw's
(`z − 0.14`, `y + 0.115`, the pivot's offset). Hand‑placed heights left the
chin 0.05 below the jaw's floor — a pale nub floating in the mouth — and an
unshifted `z` ran the tongue out past the chin. Anything hung off the jaw should
be derived from the jaw table or mapped through the pivot, never typed in.

The body hide shader adds scale rows, belly scutes, dark dorsolateral banding and
a slower broad band that survives at chase distance, where the fine band is
sub‑pixel. Each plate's distance is measured half way between a circle and a
square — a plain radius makes every cell a dome and the whole hide reads as
cobblestones.

Every tube now carries an **`aSkin` attribute** — metres along the tube, turns
around it, and the local radius — written every frame alongside the positions.
The lattice used to be sampled off object‑space axes, which only worked while
the body ran along Z: on the belly the wrap angle collapsed to a constant and
the rows ran diagonally across the grain on the neck and the tail, the two most
strongly banded parts of the painting's animal. Plate size follows the radius
(`7 / r` rows per unit, clamped), so a plate keeps roughly one aspect from the
ribs down to the tail tip instead of turning into long strips on a thin tail.

The seam is the **outer 6% of a cell**, not half of it. The old thresholds were
already saturated a third of the way out from the middle, so every plate was
half dark and the hide read as a corrugated tube — which no amount of contrast
tweaking fixed, because the *profile* was wrong, not the strength. Rows are
three times stronger than the divisions within a row: the painting's hide is
courses of plates running round the body, and the plate‑to‑plate seam is barely
drawn.

The rim colour ramp reaches the pale belly by **−0.46** — on a flattened, keeled
section that is the bottom two fifths of the animal. It used to be −1.0, then
−0.75, then −0.55, each time because the middle of the underside stayed two
thirds orange and the painting's pale belly — the strongest value break on the
animal — was never visible from a camera a player actually gets. In the painting
the orange is a *narrow band*: it starts just under the widest point and is sand
again by a fifth of the way down the flank, so the chest between the forelegs is
already pale, and the tail's whole underside is sand too. The head gets its own material: the body's broad bands wrapped round a
skull like a pumpkin, so the head instead carries a warped, staggered lattice of
rounded plates, each tinted slightly differently by a cell hash — the difference
between a scale pattern and wallpaper. It is driven off **object‑space position**, not `uv`: uv is stretched
by every frame's skin write and differs per limb, so uv‑space detail crawls and
moirés as the animal moves. The fine lattice fades out with `fwidth` rather than
shimmering.

## Environment

Three shared CC0 Namaqualand Boulder 02 placements now form a southern-coast
outcrop around `(60, 588)`. `src/world/coastal-boulders.js` loads the selected
local scan with a five-second deadline, retains its fracture texture under a
light warm tint, and falls back to three procedural rocks on failure.
`collision.js` registers the exact placed triangles before showing either
version; the existing complete animated-dragon envelope remains active.
The scan's open underside is buried below rendered terrain, not claimed
watertight. Nearby tree instances are removed without rerolling the forest.

Use `npm run build` for deployment. Its build entry keeps prior trials in the
repository but excludes the unselected coast scan, incomplete fir metadata and
study assets from `dist`. The selected geometry/textures and
`namaqualand-provenance.json` ship together. Three placements add 293,892 drawn
triangles, sharing 2.30 MB of geometry and three 2K textures (about 64 MiB
RGBA8+mip estimate). Exact collision records add memory and near-contact CPU
cost; no LOD, compression or sustained/mobile performance guarantee is implied.
For headless integration evidence, run `tools/asset-env2-game.mjs OUT` and
`tools/asset-env2-checks.mjs OUT` against this worktree's server on port 5195.
The development-only `?coast=0` flag captures the unchanged game baseline.

| | |
| --- | --- |
| sky | vertical ramp shader (mint sea → cream horizon → pink → lilac) with a warm bloom and a broad sun glow |
| clouds | instanced impostors: the fragment shader rebuilds a spherical normal, carves the silhouette with fbm and shades it against the sun (no raymarching) |
| ocean | 6 long swells displaced in the vertex shader with analytic normals; per‑pixel chop, sun glitter, crest foam and a haze blend into the horizon — the plane snaps to its own grid so the wave field never swims |
| rocks | procedural noisy prisms with flat shading, pushed offshore of the continent, plus animated surf pads at their feet |
| fog | `THREE.Fog` in the horizon colour, 1100–6200, tuned so the far coast melts into the sky |

## Measured

Apple M5, Chrome ANGLE/Metal, high quality, 1600×900, 2026-10-29:

- CPU simulation: 1.31 ms/step after caching the membrane's pose-independent
  painted wash, versus 1.79 ms before (same candidate geometry/flock count).
- CPU + GL submission: 1.80 ms/frame. Forced `gl.finish()` diagnostic:
  2.14 ms/frame. Neither is display FPS.
- Headed foreground RAF, 180 intervals with no hidden period: mean 8.33 ms,
  p95 10.3 ms, max 10.4 ms; no interval exceeded 25 ms. This is a short sample,
  not a sustained-performance guarantee. The pacing diagnostic allows
  `median × 1.5 + 2 ms` jitter and reports the raw distribution.
- The coastal route's 180-second simulation covered about 2.69 km without
  teleports, reached leg 9, and kept 13/13 sampled body centers within
  `|NDC x/y| <= 0.75`. The return waypoints now follow the existing eastern and
  southern shelf more closely; the 90-second outer-reef view remains sparse.

Run `HEADED=1 PORT=5175 OUT=shots/perf node tools/bench.mjs 180 high`
against this repository's own Vite server. The profiler identified membrane
updates/normals as the main cost, not vector allocation. Live geometry and
normal updates remain intact; broad speculative rig pooling was not added.

## Dev tools

```
node tools/look-loop.mjs --out shots/look --ladder "contrast:0,contrast:0.18" --labels base,c018
node tools/look-diff.mjs shots/look/base shots/look/c018 --diff --out shots/look/diff
node tools/shot.mjs shots/x.png --time 20 --w 1600 --h 900 --q high
node tools/shot.mjs shots/x.png --time 20 --view hero --dist 16        # parked camera
node tools/shot.mjs shots/x.png --time 20 --at 120,70,400,3.14         # move the dragon
node tools/shot.mjs shots/x.png --pose flapAmp=0.95,flapPhase=1.57     # freeze a pose
node tools/compare.mjs --time 20 --prefix a --views side,top,hero2     # many angles, one browser
node tools/compare.mjs --time 20 --views side --upright --dist 14      # ignore the bank: shape, not the turn
node tools/wingmap.mjs 0 0                                           # ASCII wing planform + tip table
node tools/parts.mjs --time 20 --view back --only membrane,finger      # isolate a piece
node tools/worldtest.mjs                                               # actions + map checks
node tools/display-boot.mjs                                            # dragon display must commit at boot
node tools/eggtest.mjs                                                 # active grab bounds, nearest/tie, no auto crossing
node tools/egggrabtest.mjs /absolute/output/path                       # trusted G, no-G flyover, repeat/atlas/travel guards
node tools/traveleggtest.mjs /absolute/output/path                     # real destination UI, small screens, seven cruise G grabs
node tools/travelcarrytest.mjs /absolute/output/path                   # Space/G, carry travel, drop/egg/stone priority
node tools/worldstatetest.mjs /absolute/output/path                    # independent cloud byte parity, geometry IDs/lifecycle
node tools/partstest.mjs                                               # membrane paint/motion regression
node tools/arttest.mjs                                                 # folded footprint, tail, joint continuity
node tools/artpass.mjs http://127.0.0.1:5175/?q=high shots/artpass        # matched full-geometry art views
node tools/qualitytest.mjs http://127.0.0.1:5175/?q=high shots/quality   # focused behavior + motion
HEADED=1 node tools/audiotest.mjs shots/audio                           # trusted input + lifecycle
node tools/audionavtest.mjs shots/audio-nav                            # real navigation + BFCache return
node tools/flightcam.mjs 60 5                                          # camera across a minute
node tools/probe.mjs 70 2.5                                            # behaviour table
node tools/flytest.mjs                                                 # keyboard flight table
node tools/bench.mjs 200 high                                          # frame cost
node tools/dbg.mjs "window.__world.eggs.collected"                      # poke the page
```

`node tools/foldtest.mjs /absolute/output/path` retains the original strict
five-phase sheet-intersection gate. `--expanded` adds early approach, rest and
denser takeoff samples; it currently reproduces an unresolved mid-unfold
fan/arm crossing. `--diagnose` additionally separates lag and geometric bow.
These extra failures are recorded, not relaxed into a passing threshold.
`node tools/rafcheck.mjs /absolute/output/path` is a bounded 30s normal-RAF
headed comparison with lock/focus checks, not a replacement for the existing
180s foreground evidence.

`--view` takes `side side2 front back top three threeBack hero hero2 head wing`,
plus `face fhSide fhTop fh3` which frame the head, and `wingTop wingSide` which
frame one wing, instead of the chest.

`worldtest` reports a pass/fail table for the continent, fire, roar, landing,
take‑off, grabbing, eggs, discovery, the minimap, the bank sign, the atlas
(including a real mouse click and the paused clock), the landmark tour and the
wider egg pickup; it also writes reference frames to `shots/`.

The simulation is deterministic and fixed‑step (1/60 s), so `--time` reproduces
exactly the same frame every run — but only if the page's own rAF loop is frozen
first. Every capture tool calls `__pause(true)` immediately after `__setTime()`.
`__pause` no longer forces the camera into manual mode; the camera is where you
left it, not where the last tool parked it.

## Layout

```
index.html
src/main.js              renderer, lighting, world assembly, camera rig, test hooks
src/tour.js              landmark-tour autopilot: route, intent injection, hand-back
src/palette.js           every colour in the scene, sampled from the reference
src/world/sky.js         gradient dome + sun bloom
src/world/clouds.js      impostor cloud layer
src/world/ocean.js       swell + glitter + foam shader
src/world/rocks.js       sea stacks, headland, surf
src/world/map.js         continent, biomes, river, forests, outcrops, ground query
src/world/places.js      the gazetteer: kingdoms, landmarks, egg spots
src/world/landmarks.js   palaces, strongholds, dens, gates, beacon
src/world/eggs.js        collectible eggs, glow beams, pickup detection
src/ui/hud.js            minimap, paused atlas, toasts, egg and place counters
src/dragon/util.js       quaternions, rotation‑minimising frames, resampling, wander noise
src/dragon/anatomy.js    the rig
src/dragon/input.js      keyboard intent
src/dragon/parts.js      deformable tube, membrane, crest blades, static cones
src/dragon/flight.js     behaviour, flight dynamics, terrain clearance, landing
src/dragon/dragon.js     materials, head, body profile, assembly, per‑frame mesh writes
src/dragon/actions.js    fire, roar, landing, carrying
tools/                   capture, isolate, probe, benchmark, world and camera checks
```
