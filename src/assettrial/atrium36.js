import '../main.js';
import { createCourtyardTrial } from './courtyard35.js';

// Dedicated developer entry. The complete acquired scene scales uniformly;
// the original dragon, terrain, controls, camera and solid policy do not.
if (import.meta.env.DEV) {
  while (!window.__ready) await new Promise(r => setTimeout(r, 10));
  const enter = () => {
    let floor = -Infinity;
    for (let dx = -87.5; dx <= 87.5; dx += 2.5)
      for (let dz = -87.5; dz <= 87.5; dz += 2.5)
        floor = Math.max(floor, window.__ground(-425 + dx, 400 + dz));
    const { THREE } = window.__three;
    window.__world.input.reset({ holdCourse: true });
    window.__world.actions.reset();
    window.__dragon.instance.flight.arrive(new THREE.Vector3(-447, floor + .03 + 14, 400), Math.PI / 2);
    window.__teleport(-447, floor + .03 + 14, 400, Math.PI / 2);
    window.__resume();
  };
  const baseline = new URLSearchParams(location.search).get('courtyard') === '0';
  const trial = baseline ? null : createCourtyardTrial({
    heightAt: window.__ground, maxExtent: 175, focus: 'atrium', onEnter: enter,
  });
  if (trial) window.__world.map.group.add(trial);
  const ready = trial ? trial.userData.ready : Promise.resolve({ status: 'off' });
  window.__world.map.group.userData.atrium36Ready = ready;
  await ready;
  await window.__world.collision.assetsReady;
  if (trial?.userData.state.status === 'loaded' &&
      new URLSearchParams(location.search).get('atriumLight') === 'trial') {
    const { createAtriumLighting } = await import('./atriumlight37.js');
    const lighting = createAtriumLighting({ ...window.__three, courtyard: trial,
      dragon: window.__dragon.instance.group, map: window.__world.map });
    window.__world.map.group.userData.atriumLight37 = lighting;
    import.meta.hot?.dispose(() => lighting.dispose());
  }
  window.__world.map.group.userData.atrium36State = trial?.userData.state ?? { status: 'off' };
  window.__world.map.group.userData.atrium36Enter = enter;
  if (!trial || trial.userData.state.status === 'loaded') enter();
}
