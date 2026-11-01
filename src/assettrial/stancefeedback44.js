import './contactvisual42.js';
import { installStanceFeedback } from './stancefeedback44-pose.js';
if (import.meta.env.DEV) {
  const api = installStanceFeedback(__dragon.instance, __three.renderer.domElement);
  window.__stancefeedback44 = api;
  api.setEnabled(new URLSearchParams(location.search).get('stance') === 'feedback');
  window.__stancefeedback44Ready = true;
  import.meta.hot?.dispose(() => api.dispose());
}
