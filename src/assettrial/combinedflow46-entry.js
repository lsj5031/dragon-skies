import './contactvisual42.js';
import { installStanceFeedbackWithExactSupport } from './exactpaw45-pose.js';
import { createCompactFoldTrial } from './compactfold45.js';

if (import.meta.env.DEV) {
  const dragon = window.__dragon.instance, canvas = window.__three.renderer.domElement;
  const exact = installStanceFeedbackWithExactSupport(dragon, canvas);
  const fold = createCompactFoldTrial(dragon, {
    membraneFold: new URLSearchParams(location.search).get('membrane') === 'pleat',
    fullWingFold: new URLSearchParams(location.search).get('wing') === 'reference',
  });
  const collision = dragon.flight.collision, registration = collision.useExactLimbSupport;
  const state = { disposed: false, unavailable: null };
  let wantedFold = false;
  function setFoldEnabled(value) {
    if (state.disposed) return;
    wantedFold = Boolean(value);
    fold.setEnabled(wantedFold);
  }
  const lost = () => fold.setEnabled(false);
  const restored = () => {
    if (collision.useExactLimbSupport !== registration) {
      wantedFold = false;
      state.unavailable = 'collision registration changed';
    }
    fold.setEnabled(wantedFold);
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  const api = { dragon, exact, fold, state, setFoldEnabled,
    setExactEnabled(value) { if (!state.disposed) exact.setEnabled(value); },
    dispose() {
      if (state.disposed) return;
      state.disposed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      fold.dispose(); exact.dispose();
    } };
  window.__combinedflow46 = api;
  // Existing natural-contact capture contract, same actual player instance.
  window.__exactpaw45 = exact;
  const params = new URLSearchParams(location.search);
  api.setExactEnabled(params.get('exact') === 'limb');
  setFoldEnabled(params.get('fold') === 'compact');
  window.__exactpaw45Ready = window.__combinedflow46Ready = true;
  import.meta.hot?.dispose(() => api.dispose());
}
