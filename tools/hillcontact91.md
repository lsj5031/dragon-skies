# Hill contact no longer freezes the dragon

Production change: `src/world/collision.js`, `src/dragon/display.js`.

## Symptom

Flying into a steep hillside left the dragon visibly stopped: the simulation
kept moving the root, the rendered animal stayed at the wall. On a 6:1, 90 m
ridge approached at 34 m/s the display held its last pose for **183 frames
(3.05 s)**; on an infinite 12:1 wall the root ended up 60 m inside the surface
and never climbed out.

## Cause

Two independent refusals, both written for a rejected *publication*, were also
suppressing the terrain *response*:

- `protectObject` returned the unresolved verdict in the `blocked` /
  `recovering` branch **without applying the resolved `offset`**. The bounded
  lift (0.5 m per step) then had to catch up with a flight that keeps proposing
  forward motion into the slope, so the root sank further every frame.
- `display.step` refused the pose whenever the response reported `blocked` or
  `recovering`, even after the terrain response had moved the root out. The
  certificate that actually protects the render (`certify()`) was never
  consulted for those frames.

## Change

- The unresolved branch now applies the same resolved offset the admission path
  already applies, reports `displacement` only when it actually moved the root,
  and re-baselines the cover history the way the settled clear-frame path does.
  Sweeping from the rejected proposal's penetrating endpoint would otherwise
  reject every later frame. Posed-body trials keep their own explicit history
  ownership.
- The presentation gate (`admitsPose`, exported from `display.js` and used by
  the regression tool) withholds a pose only for an unresolved rejection
  (`poseRejected`, exhausted narrowphase, blocked solid sweep, or a
  `blocked`/`recovering` response with no applied correction). A corrected pose
  still has to pass the unchanged `certify()` certificate.

## Focused check

```
node tools/hillcontact91-regression.mjs
npm run build
```

The tool flies a real `FlightController` into a finite 6:1 ridge with the
production collision and the production gate:

| variant | hidden frames | worst run | recovering frames | end z |
| --- | --- | --- | --- | --- |
| retired gate + retired collision | 183 | 183 | 182 | 61.1 |
| retired gate + new collision | 67 | 65 | 0 | 93.7 |
| new gate + new collision | 0 | 0 | 0 | 93.7 |

Both changes are load-bearing: the display fix alone still hides 65 frames and
the collision fix alone still leaves 67. The root never settles below the ridge
surface in any run. Reverting either production change makes the tool fail
(`the corrected root stops the endless recovering state` /
`a corrected root is shown on every frame`).

Not covered: the full 79k-triangle actor through the browser certificate, and
the CPU route runners (`fromstart73`, `terrainresponse75`) which currently fail
to load in this tree because their data-URL harness cannot resolve
`./triangle-contact.js`.
