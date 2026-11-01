import './contactvisual42.js';
import { installStanceFeedbackWithExactSupport } from './exactpaw45-pose.js';
import { createGroundShadowTrial } from './groundshadow46.js';

if (import.meta.env.DEV) {
  const map = window.__world.map;
  const params = new URLSearchParams(location.search);
  const courtyard = map.group.getObjectByName('courtyard35-sponza');
  const exact = installStanceFeedbackWithExactSupport(
    window.__dragon.instance, window.__three.renderer.domElement);
  // Unlike the old exactpaw entry, a missing scene must not attempt to acquire
  // an exact floor override before this entry can expose its unavailable state.
  exact.setEnabled(courtyard?.userData.state.status === 'loaded' && params.get('exact') === 'limb');
  window.__exactpaw45 = exact;
  window.__exactpaw45Ready = true;
  const trial = createGroundShadowTrial({
    renderer: window.__three.renderer,
    courtyard,
    lighting: map.group.userData.atriumLight37,
  });
  window.__groundshadow46 = trial;
  trial.setEnabled(params.get('groundshadow') === 'trial');
  window.__groundshadow46Ready = true;
  import.meta.hot?.dispose(() => { trial.dispose(); exact.dispose(); });
}
