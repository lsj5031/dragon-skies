import './groundshadow46-entry.js';
import { createShadowFootprintTrial } from './shadowfootprint47.js';

if (import.meta.env.DEV) {
  const map = window.__world.map;
  const trial = createShadowFootprintTrial({ ...window.__three,
    courtyard: map.group.getObjectByName('courtyard35-sponza'),
    lighting: map.group.userData.atriumLight37 });
  window.__shadowfootprint47 = trial;
  trial.setEnabled(new URLSearchParams(location.search).get('shadowfootprint') === 'trial');
  window.__shadowfootprint47Ready = true;
  import.meta.hot?.dispose(() => trial.dispose());
}
