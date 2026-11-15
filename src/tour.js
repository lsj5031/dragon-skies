import { clamp } from './dragon/util.js';

/**
 * Landmark tour: an autopilot that loops the ten named places while the camera
 * follows. It is a *pilot*, not a rail — it feeds the same intent layer the
 * keyboard does (turn / pitch / manual), so the flight model still does the
 * banking, the wing beats and the terrain following. Nothing here teleports the
 * animal; every leg is flown.
 *
 * The route is rebuilt from the dragon's current position each time the tour
 * starts (nearest neighbour), because the gazetteer's own order zig-zags across
 * the island and a fixed order can put a 1.5 km leg right after a 200 m one.
 */

const TAU = Math.PI * 2;
const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

// Coastal intent waypoints, not timed rails. The return follows the existing
// eastern/southern shelf instead of spending half the flight over empty sea.
export const COASTAL_ROUTE = [
  { x: 180, z: 610, name: 'Southern Surf' },
  { x: 302, z: 332, name: 'Rainforest Coast' },
  { x: 540, z: 152, name: 'Eastern Shallows' },
  { x: 790, z: -40, name: 'Sea Beacon' },
  { x: 900, z: 115, name: 'Outer Reefs' },
  { x: 770, z: 325, name: 'Mint Sea' },
  { x: 535, z: 470, name: 'Southern Archipelago' },
  { x: 285, z: 585, name: 'Sunset Surf' },
  { x: 80, z: 690, name: 'Southern Coast', roar: true },
].map(p => ({ ...p, r: 65 }));

/** least-distance ordering of the landmarks from a starting point */
function nearestNeighbour(places, from) {
  const left = places.slice();
  const order = [];
  let x = from.x, z = from.z;
  while (left.length) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < left.length; i++) {
      const d = (left[i].x - x) ** 2 + (left[i].z - z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    const p = left.splice(best, 1)[0];
    order.push(p);
    x = p.x; z = p.z;
  }
  return order;
}

export function createTour({ dragon, map, places, playerInput, actions = null, onToast = null }) {
  const d = dragon.instance ?? dragon;
  const flight = d.flight;

  // The tour gets its own intent object and takes over `flight.input` while it
  // is running. Writing into the keyboard layer's state would corrupt it: the
  // player's `manual` flag and held-key set would then disagree until the next
  // key event.
  const input = { turn: 0, pitch: 0, sprint: false, manual: false };
  const state = {
    active: false,
    order: [],
    index: 0,
    grace: 0,
    // clearance over the taller of the ground here and at the landmark
    altitude: 62,
    coastal: false,
    elapsed: 0,
    roared: false,
  };

  const current = () => state.order[state.index] ?? null;

  function announce(immediate = false) {
    const p = current();
    if (p && onToast) onToast(`${p.name} · ${state.index + 1}/${state.order.length}`, { immediate });
  }

  function start(kind = 'landmarks') {
    if (state.active || !places.length) return false;
    if (flight.perched) flight.takeOff();
    if (flight.landing) flight.landing = null;
    state.coastal = kind === 'coastal';
    state.elapsed = 0;
    state.roared = false;
    state.order = state.coastal ? COASTAL_ROUTE : nearestNeighbour(places, flight.position);
    state.index = 0;
    state.active = true;
    // Starting with a flight key already down should not cancel the tour on
    // the very next frame; the same key *pressed later* should.
    state.grace = 0.5;
    input.turn = 0;
    input.pitch = 0;
    input.sprint = false;
    input.manual = true;
    flight.input = input;
    announce(true);
    return true;
  }

  function stop(reason = null) {
    if (!state.active) return;
    state.active = false;
    flight.input = playerInput;
    input.turn = 0;
    input.pitch = 0;
    input.sprint = false;
    input.manual = false;
    if (reason && onToast) onToast(reason, { immediate: true });
  }

  function advance() {
    state.index = (state.index + 1) % state.order.length;
    const p = current();
    if (state.coastal && p?.roar && !state.roared) {
      state.roared = true;
      actions?.press('roar');
    }
    announce();
  }

  /**
   * One simulation step of the autopilot. The caller runs this *before*
   * `dragon.update`, so the same frame the tour writes is the frame the flight
   * model reads.
   */
  function update(dt) {
    if (!state.active) return;
    state.elapsed += dt;
    if (state.coastal && state.elapsed >= 180 - 1e-7) {
      if (!state.roared) { state.roared = true; actions?.press('roar'); }
      stop('Coastal flight complete');
      return;
    }
    state.grace = Math.max(0, state.grace - dt);
    if (!state.order.length) return;
    // A flight key takes the animal back. Checked on the intent layer rather
    // than on raw key events, so holding W and tapping T starts the tour (grace)
    // while a press *during* the tour cancels it.
    if (state.grace <= 0 && playerInput.manual) { stop('Free flight'); return; }

    let target = current();
    let dx = 0, dz = 0, dist = 0;
    input.turn = 0;
    for (let guard = 0; guard < 2; guard++) {
      dx = target.x - flight.position.x;
      dz = target.z - flight.position.z;
      dist = Math.hypot(dx, dz);
      const err = wrap(Math.atan2(dx, dz) - flight.heading);

      // Arrive *inside* the discovery radius: the tour is also the easiest way
      // to chart the island, and turning away at a polite distance would fly
      // past every landmark without ever naming one.
      const arrived = dist < Math.max(60, target.r * 0.8);
      // passed it and it is now behind the wing: no point circling back through
      // a 180-degree turn for a landmark the camera has already flown past
      const behind = !state.coastal && dist < 400 && Math.abs(err) > 2.4;
      if (!arrived && !behind) {
        input.turn = clamp(err * 1.8, -1, 1);
        break;
      }
      advance();
      target = current();
      if (!target) return;
    }

    // Altitude is held against the landmark's own ground, not just the ground
    // below: a sea-level beacon and an ice palace on a 200 m shelf want the same
    // clearance, and 62 m is above every spire on the route. Sample the leg
    // ahead as well. Looking only at the two endpoints misses a ridge between
    // them until the pose guard rejects the step; the animal then burns seconds
    // against terrain instead of climbing over it.
    const altHere = map.heightAt(flight.position.x, flight.position.z);
    const altThere = map.heightAt(target.x, target.z);
    const span = Math.min(dist, 600);
    let altAhead = altHere;
    if (span > 0) {
      const ux = dx / dist, uz = dz / dist;
      const samples = Math.max(1, Math.ceil(span / 40));
      for (let i = 0; i <= samples; i++) {
        const d = span * i / samples;
        altAhead = Math.max(altAhead, map.heightAt(flight.position.x + ux * d, flight.position.z + uz * d));
      }
    }
    const aimAlt = Math.max(altHere, altThere, altAhead, 4) + state.altitude;
    input.pitch = clamp((aimAlt - flight.position.y) * 0.030, -0.85, 0.85);
    input.sprint = false;
    input.manual = true;
  }

  return {
    input,
    state,
    start,
    stop,
    update,
    get active() { return state.active; },
    get label() {
      if (!state.active) return null;
      const p = current();
      return p ? `${state.coastal ? 'coast' : 'tour'} ${state.index + 1}/${state.order.length}` : 'tour';
    },
    /** the landmark the autopilot is currently flying toward */
    get target() { return current(); },
  };
}
