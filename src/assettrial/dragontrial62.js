import * as THREE from 'three';
import { Dragon, setMembraneSun } from '../dragon/dragon.js';
import { createHeroTrial62 } from './dragontrial62-loader.js';

const canvas = document.querySelector('#hero');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.setClearColor('#64717e');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, .1, 1000);
const sunDir = new THREE.Vector3(-.78, .30, .42).normalize();
setMembraneSun(sunDir);
const sun = new THREE.DirectionalLight('#ffe2b4', 2.85);
sun.position.copy(sunDir).multiplyScalar(400); scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#f7d8e4', '#b3a894', 1.5));
const bounce = new THREE.DirectionalLight('#e4e0cc', .42);
bounce.position.set(.2, -1, .3).multiplyScalar(300); scene.add(bounce);
const rim = new THREE.DirectionalLight('#ffcf9a', .85);
rim.position.set(.9, .25, -.5).multiplyScalar(300); scene.add(rim);
const dragon = new Dragon({ start: new THREE.Vector3(), seed: 1 });
dragon.update(1 / 120);
dragon.group.position.set(0, 0, 0); dragon.group.quaternion.identity();
scene.add(dragon.group);
const initial = new THREE.Box3().setFromObject(dragon.group);
const center = initial.getCenter(new THREE.Vector3());
// A shared display wrapper centers the original without altering its source.
const baseline = new THREE.Group();
baseline.add(dragon.group); scene.add(baseline);
dragon.group.position.sub(center);
let trial, time = 0, orbit = 0, playing = false, frame, previous = 0, revision = 0;
const status = document.querySelector('#status'), toggle = document.querySelector('#toggle');
function label() {
  status.textContent = trial ? `${trial.state.status} · ${trial.state.asset} · ${trial.state.role} · t=${time.toFixed(3)}s${trial.state.error ? ' · ' + trial.state.error : ''}` : 'OFF, original retained. No candidate requested.';
  toggle.disabled = trial?.state.status !== 'loaded';
  toggle.textContent = trial?.state.showing ? 'Show original' : 'Show asset';
}
function render() {
  const view = document.querySelector('#view').value;
  const positions = { body: [14, 6, 18], face: [3.3, 2.2, 9.5], wings: [0, 16, -4] };
  const aims = { body: [0, 0, 0], face: [0, .65, 4.7], wings: [0, 0, 0] };
  camera.position.fromArray(positions[view]).applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit);
  camera.lookAt(...aims[view]);
  camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  renderer.render(scene, camera); label();
}
async function load(asset = document.querySelector('#asset').value) {
  document.querySelector('#asset').value = asset;
  const current = ++revision;
  trial?.dispose();
  trial = createHeroTrial62({ scene, original: baseline, renderer, asset });
  const next = trial;
  label(); await next.ready;
  if (current !== revision) return next.state;
  next.update(time); next.show(true); render();
  return next.state;
}
function setState({ t = time, angle = orbit, showing = trial?.state.showing, view } = {}) {
  time = t; orbit = angle;
  if (view) document.querySelector('#view').value = view;
  trial?.update(time); trial?.show(showing); render();
}
function dispose() {
  revision++; trial?.dispose(); setPlaying(false); label(); render();
}
function setPlaying(on) {
  playing = on;
  document.querySelector('#play').textContent = playing ? 'Pause motion / orbit' : 'Play authored motion / orbit';
}
document.querySelector('#load').onclick = () => void load();
toggle.onclick = () => setState({ showing: !trial.state.showing });
document.querySelector('#view').onchange = () => render();
document.querySelector('#dispose').onclick = dispose;
document.querySelector('#play').onclick = () => {
  setPlaying(!playing);
};
function tick(now) {
  const dt = previous ? Math.min((now - previous) / 1000, .05) : 0;
  previous = now;
  if (playing) { time += dt; orbit += dt * .18; trial?.update(time); render(); }
  frame = requestAnimationFrame(tick);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); render();
}
addEventListener('resize', resize);
addEventListener('pagehide', () => {
  dispose(); cancelAnimationFrame(frame); removeEventListener('resize', resize);
  const owned = new Set();
  baseline.traverse(o => {
    if (o.geometry) owned.add(o.geometry);
    for (const m of [o.material].flat().filter(Boolean)) {
      owned.add(m); for (const t of Object.values(m)) if (t?.isTexture) owned.add(t);
    }
  });
  for (const r of owned) r.dispose();
  renderer.dispose();
}, { once: true });
window.__hero62 = { scene, camera, renderer, baseline, dragon, load, setState, dispose,
  get trial() { return trial; }, get time() { return time; }, get orbit() { return orbit; } };
resize(); frame = requestAnimationFrame(tick);
const candidate = new URLSearchParams(location.search).get('candidate');
if (['mattbas', 'guiea'].includes(candidate)) {
  document.querySelector('#asset').value = candidate;
  void load(candidate);
}
