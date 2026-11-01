import './contactvisual42.js';
import { installPlantedStance } from './plantedstance43-pose.js';

if (import.meta.env.DEV) {
  const api = installPlantedStance(__dragon.instance, __three.renderer.domElement);
  window.__plantedstance43 = api;
  api.setEnabled(new URLSearchParams(location.search).get('stance') === 'planted');
  window.__plantedstance43Ready = true;
  import.meta.hot?.dispose(() => api.dispose());
}
