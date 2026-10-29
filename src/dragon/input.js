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
export function createInput({ target = window, onBurst = null, enabled = () => true } = {}) {
  const down = new Set();
  const state = {
    turn: 0,        // -1 right .. +1 left
    pitch: 0,       // -1 dive .. +1 climb
    sprint: false,
    manual: false,
    held: Infinity, // seconds since release; Infinity means no manual course
  };

  const KEYMAP = {
    a: 'left', arrowleft: 'left',
    d: 'right', arrowright: 'right',
    w: 'dive', arrowup: 'dive',
    s: 'climb', arrowdown: 'climb',
    shift: 'sprint',
    ' ': 'burst',
  };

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
    if (!enabled()) return;
    const k = (e.key ?? '').toLowerCase();
    if (e.target?.closest?.('input, select, textarea') ||
      (k === ' ' && e.target?.closest?.('button'))) return;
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
    reset({ holdCourse = false } = {}) { down.clear(); read(); state.held = holdCourse ? 0 : Infinity; },
  };
}
