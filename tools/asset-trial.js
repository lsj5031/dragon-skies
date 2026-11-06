import * as T from 'three';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Dragon, setMembraneSun } from '../src/dragon/dragon.js';

const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setSize(1200, 700);
renderer.setPixelRatio(1);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.NoToneMapping;
document.body.append(renderer.domElement);
const scene = new T.Scene();
scene.background = new T.Color('#a7b1bd');
const camera = new T.PerspectiveCamera(36, 1200 / 700, 0.01, 1000);
const sunDir = new T.Vector3(-0.78, 0.30, 0.42).normalize();
setMembraneSun(sunDir);
const lights = [
  { type: 'DirectionalLight', color: '#ffe2b4', intensity: 2.85, position: sunDir.clone().multiplyScalar(400).toArray() },
  { type: 'HemisphereLight', color: '#f7d8e4', groundColor: '#b3a894', intensity: 1.5, position: [0, 1, 0] },
  { type: 'DirectionalLight', color: '#e4e0cc', intensity: 0.42, position: [60, -300, 90] },
  { type: 'DirectionalLight', color: '#ffcf9a', intensity: 0.85, position: [270, 75, -150] },
];
for (const l of lights) {
  const light = l.groundColor ? new T.HemisphereLight(l.color, l.groundColor, l.intensity) : new T.DirectionalLight(l.color, l.intensity);
  light.position.fromArray(l.position);
  scene.add(light);
}
let current, mixer, clips = [], baseline, normalization;
const draw = () => { scene.updateMatrixWorld(true); renderer.render(scene, camera); };
const inspect = root => {
  const bones = [], meshes = [], materials = [];
  root.traverse(o => {
    if (o.isBone) bones.push({ name: o.name, parent: o.parent?.name });
    if (!o.isMesh) return;
    const g = o.geometry;
    meshes.push({ name: o.name, vertices: g.attributes.position.count, triangles: (g.index?.count ?? g.attributes.position.count) / 3, skinned: !!o.isSkinnedMesh, joints: o.skeleton?.bones.map(b => b.name) ?? [] });
    for (const m of [].concat(o.material)) materials.push({ name: m.name, type: m.type, color: m.color?.getHexString(), textures: ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].filter(k => m[k]).map(k => ({ slot: k, width: m[k].image?.width, height: m[k].image?.height })) });
  });
  return { bones, meshes, materials, clips: clips.map(c => ({ name: c.name, duration: c.duration, tracks: c.tracks.length, targets: c.tracks.map(t => t.name) })) };
};
window.convert = async () => {
  const manager = new T.LoadingManager();
  const ready = new Promise(resolve => { manager.onLoad = resolve; });
  const loader = new ColladaLoader(manager);
  const source = await loader.loadAsync('/asset-trial/cethiel/dragon.dae');
  await ready;
  const allClips = [];
  for (const name of ['idle', 'walk', 'attack', 'die']) {
    const animation = await loader.loadAsync(`/asset-trial/cethiel/dragon_${name}.dae`);
    // Collada UUID targets belong to each imported hierarchy. Map by authored node name.
    const nameById = new Map();
    animation.scene.traverse(o => nameById.set(o.uuid, o.name));
    for (const clip of animation.scene.animations) {
      for (const track of clip.tracks) {
        const dot = track.name.indexOf('.');
        const nodeName = nameById.get(track.name.slice(0, dot));
        const target = source.scene.getObjectByName(nodeName);
        if (!target) throw new Error(`Unmapped Collada track ${track.name} (${nodeName})`);
        track.name = `${target.uuid}${track.name.slice(dot)}`;
      }
      clip.name = name;
      allClips.push(clip);
    }
  }
  source.scene.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(source.scene, { binary: true, animations: allClips });
  return Array.from(new Uint8Array(glb));
};
window.loadTrial = async (name) => {
  if (current) scene.remove(current);
  baseline = null;
  mixer = null;
  clips = [];
  const wrapper = new T.Group();
  if (name === 'baseline') {
    baseline = new Dragon({ start: new T.Vector3(), heading: 0 });
    Object.assign(baseline.controls, { flapAmp: 0.85, flapPhase: 0.45, bank: 0, pitch: 0.04, jaw: 0.55 });
    for (let i = 0; i < 90; i++) baseline.repose(1 / 60);
    wrapper.add(baseline.group);
  } else {
    const gltf = await new GLTFLoader().loadAsync(name === 'cethiel' ? '/asset-trial/cethiel/dragon-converted.glb' : '/asset-trial/mattbas/dragon.glb');
    wrapper.add(gltf.scene);
    clips = gltf.animations;
    mixer = new T.AnimationMixer(gltf.scene);
    if (clips[0]) mixer.clipAction(clips[0]).play();
    mixer.setTime(0);
  }
  wrapper.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(wrapper);
  const size = box.getSize(new T.Vector3()), center = box.getCenter(new T.Vector3());
  const scale = 10 / Math.max(...size.toArray());
  wrapper.scale.setScalar(scale);
  wrapper.position.copy(center).multiplyScalar(-scale);
  normalization = { originalBounds: { min: box.min.toArray(), max: box.max.toArray() }, scale, translation: wrapper.position.toArray(), policy: 'Longest reference-pose extent = 10; fixed transform thereafter. No per-frame auto-fit.' };
  current = wrapper;
  scene.add(current);
  document.getElementById('label').textContent = name;
  draw();
  return { name, normalization, ...inspect(wrapper) };
};
window.captureTrial = ({ angle = 0.65, elevation = 0.3, distance = 19, time = 0, clip = 0, target = [0, 0, 0], fov = 36 } = {}) => {
  if (mixer && clips[clip]) {
    mixer.stopAllAction();
    mixer.clipAction(clips[clip]).reset().play();
    mixer.setTime(time);
  }
  camera.fov = fov;
  camera.position.set(Math.sin(angle) * Math.cos(elevation), Math.sin(elevation), Math.cos(angle) * Math.cos(elevation)).multiplyScalar(distance).add(new T.Vector3(...target));
  camera.lookAt(...target);
  camera.updateProjectionMatrix();
  draw();
  const bonePose = [];
  current.traverse(o => { if (o.isBone) bonePose.push({ name: o.name, position: o.getWorldPosition(new T.Vector3()).toArray(), quaternion: o.quaternion.toArray() }); });
  return { angle, elevation, distance, time, clip: clips[clip]?.name ?? null, camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), target, fov, near: camera.near, far: camera.far }, lights, renderer: { width: 1200, height: 700, pixelRatio: 1, outputColorSpace: renderer.outputColorSpace, toneMapping: renderer.toneMapping, exposure: renderer.toneMappingExposure }, normalization, bonePose, triangles: renderer.info.render.triangles };
};
window.trialReady = true;
