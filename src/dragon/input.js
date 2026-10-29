/**
 * Keyboard flight input.
 *
 * Deliberately an *intent* layer rather than direct control: the keys set what
 * the dragon wants to do and the flight model (coordinated turns, springs, wing
 * beat) turns that into motion. Release everything and the autopilot takes over
 * again from wherever the player left it.
 *
 *   A / D        bank and turn left / right
 *   W            nose down, dive and accelerate
 *   S            nose up, flare and slow down
 *   Shift        tuck the wings and sprint
 *   Space        a hard burst of wing beats
 */
export function createInput({ target = window, onBurst = null, onMood = null } = {}) {
  const down = new Set();
  const state = {
    turn: 0,        // -1 right .. +1 left
    pitch: 0,       // -1 dive .. +1 climb
    sprint: false,
    manual: false,
    held: 0,        // seconds since any flight key was pressed
  };

  const KEYMAP = {
    a: 'left', arrowleft: 'left',
    d: 'right', arrowright: 'right',
    w: 'dive', arrowup: 'dive',
    s: 'climb', arrowdown: 'climb',
    shift: 'sprint',
    ' ': 'burst',
  };

  const flightKey = (k) => k === 'left' || k === 'right' || k === 'dive' || k === 'climb' || k === 'sprint';

  const read = () => {
    let turn = 0, pitch = 0;
    if (down.has('left')) turn += 1;
    if (down.has('right')) turn -= 1;
    if (down.has('dive')) pitch -= 1;
    if (down.has('climb')) pitch += 1;
    state.turn = turn;
    state.pitch = pitch;
    state.sprint = down.has('sprint');
    const active = turn !== 0 || pitch !== 0 || state.sprint;
    if (active) state.held = 0;
    state.manual = active;
  };

  const onKeyDown = (e) => {
    const k = (e.key ?? '').toLowerCase();
    const m = KEYMAP[k];
    if (!m) return;
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    if (m === 'burst') { onBurst?.(); return; }
    down.add(m);
    read();
  };
  const onKeyUp = (e) => {
    const m = KEYMAP[(e.key ?? '').toLowerCase()];
    if (!m || m === 'burst') return;
    down.delete(m);
    read();
  };
  const onBlur = () => { down.clear(); read(); };

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);

  return {
    state,
    /** called once per simulation step so the grace period behaves in sim time */
    update(dt) {
      if (state.manual) state.held = 0;
      else state.held += dt;
    },
    reset() { down.clear(); read(); },
  };
}
