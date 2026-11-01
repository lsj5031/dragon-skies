import './contactvisual42.js';
import { installStanceFeedbackWithExactSupport } from './exactpaw45-pose.js';
if (import.meta.env.DEV) {
  const api = installStanceFeedbackWithExactSupport(__dragon.instance, __three.renderer.domElement);
  window.__exactpaw45 = api;
  api.setEnabled(new URLSearchParams(location.search).get('exact') === 'limb');
  window.__exactpaw45Ready = true;
  import.meta.hot?.dispose(() => api.dispose());
}
