import './framing39.js';
import { installCharacterLook } from './characterlook41-materials.js';

if (import.meta.env.DEV) {
  const trial = installCharacterLook(window.__dragon.instance.group, window.__three.renderer.domElement);
  window.__characterlook41 = trial;
  trial.setEnabled(new URLSearchParams(location.search).get('look') === 'trial');
  window.__characterlook41Ready = true;
  import.meta.hot?.dispose(() => trial.dispose());
}
