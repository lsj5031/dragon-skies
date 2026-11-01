import './contactvisual42.js';
import { createFoldSilhouetteTrial } from './foldsilhouette44.js';

if (import.meta.env.DEV) {
  const trial = createFoldSilhouetteTrial(window.__dragon.instance);
  window.__foldsilhouette44 = trial;
  trial.setEnabled(new URLSearchParams(location.search).get('fold') === 'layered');
  import.meta.hot?.dispose(() => trial.dispose());
  window.__foldsilhouette44Ready = true;
}
