import './atrium36.js';

// Dedicated dev entry, no product bootstrap or URL behavior is changed.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('bodyCalibration') === 'posed') {
  while (!window.__world?.map.group.userData.atrium36Enter)
    await new Promise(resolve => setTimeout(resolve, 10));
  const d = window.__dragon.instance, c = window.__world.collision;
  const restore = c.usePosedBodyEnvelope(d.flight);
  c.lastEnvelope = c.protectObject(d.group, d.flight);
  window.__bodyCalibration40 = { mode: 'complete-posed-triangle-covers', restore,
    productionRadius: c.radius, accepted: false };
  import.meta.hot?.dispose(restore);
}
