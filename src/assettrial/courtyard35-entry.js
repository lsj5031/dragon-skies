import '../main.js';
import { createCourtyardTrial } from './courtyard35.js';
if (import.meta.env.DEV) {
  while (!window.__ready) await new Promise(r => setTimeout(r, 10));
  if (new URLSearchParams(location.search).get('courtyard') !== '0') {
    const group = createCourtyardTrial({ heightAt: window.__ground });
    window.__world.map.group.add(group);
    window.__world.map.group.userData.courtyard35Ready = group.userData.ready;
  }
}
