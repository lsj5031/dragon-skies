// Same original membrane/crown strides. Reports scenery occlusion, not penetration.
export function gladeVisibility() {
  const { THREE: T, camera } = __three, d = __dragon.instance;
  const world = [__world.map.group, __world.marks.group, __world.rocks.mesh];
  const ray = new T.Raycaster(), p = new T.Vector3();
  const visibility = { crownSamples: 0, worldBlocked: 0, wingSamples: 0, wingWorldBlocked: 0 };
  d.group.updateMatrixWorld(true);
  d.group.traverseVisible(o => {
    if (!o.isMesh || !o.geometry?.attributes.position) return;
    const wing = o.name.startsWith('membrane'), crown = o.name === 'horns' || o.name === 'crest';
    if (!wing && !crown) return;
    const a = o.geometry.attributes.position;
    for (let i = 0; i < a.count; i += wing ? 23 : 20) {
      visibility[wing ? 'wingSamples' : 'crownSamples']++;
      p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
      ray.set(camera.position, p.clone().sub(camera.position).normalize());
      ray.far = camera.position.distanceTo(p) - .02;
      if (ray.intersectObjects(world, true).length) visibility[wing ? 'wingWorldBlocked' : 'worldBlocked']++;
    }
  });
  return { visibility, position: d.flight.position.toArray(),
    camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov } };
}
