import { installStanceFeedback } from './stancefeedback44-pose.js';

export function installStanceFeedbackWithExactSupport(d, canvas) {
  const stance = installStanceFeedback(d, canvas);
  const collision = d.flight.collision, registration = collision.useExactLimbSupport;
  let stop = null, wanted = false;
  const state = stance.state;
  function restore() { stop?.(); stop = null; state.exact = false; }
  function setEnabled(value) {
    if (state.disposed) return;
    wanted = Boolean(value);
    if (wanted && !stop) {
      stop = d.flight.collision.useExactLimbSupport(d.flight);
      state.exact = true;
      state.unavailable = null;
    } else if (!wanted) restore();
    stance.setEnabled(wanted);
  }
  const lost = () => restore();
  const restored = () => {
    if (!wanted) return;
    // The acquired-scene owner disposes its index on real context loss.
    // Never restore a contact override onto a different collision registry.
    if (collision.useExactLimbSupport !== registration) {
      wanted = false; stance.setEnabled(false);
      state.unavailable = 'collision registration changed';
      return;
    }
    try { setEnabled(true); }
    catch (error) {
      restore(); wanted = false; stance.setEnabled(false);
      state.unavailable = String(error.message);
    }
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return { state, setEnabled, dispose() {
    restore(); wanted = false; stance.dispose();
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  } };
}
