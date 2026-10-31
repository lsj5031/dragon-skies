import './atrium36.js';

// Dedicated, default-off architecture camera experiment. C/H/manual views
// retain their original rigs; no release URL or gameplay setting enables it.
if (import.meta.env.DEV) {
  window.__three.camRig.framing39 = new URLSearchParams(location.search).get('framing') !== '0';
  window.__world.map.group.userData.atrium36Enter();
  window.__pause(true);
  window.__framing39Ready = true;
}
