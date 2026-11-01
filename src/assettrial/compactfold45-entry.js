import './contactvisual42.js';
import { createCompactFoldTrial } from './compactfold45.js';
import { createFoldSilhouetteTrial } from './foldsilhouette44.js';

if (import.meta.env.DEV) {
  const mode = new URLSearchParams(location.search).get('fold');
  const trial = mode === 'layered'
    ? createFoldSilhouetteTrial(window.__dragon.instance)
    : createCompactFoldTrial(window.__dragon.instance);
  window.__compactfold45 = trial;
  // Also expose the existing capture facility's readiness/state contract.
  window.__foldsilhouette44 = trial;
  trial.setEnabled(mode === 'compact' || mode === 'layered');
  import.meta.hot?.dispose(() => trial.dispose());
  window.__foldsilhouette44Ready = true;
}
