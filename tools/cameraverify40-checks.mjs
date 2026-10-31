// Serialized into the hash-pinned inherited harness by the own-origin adapter.
export async function candidateChecks(page, out, resetIndex) {
  const geometry = await page.evaluate(resetIndex => {
    const { THREE: T } = __three;
    const scene = __world.map.group.getObjectByName('courtyard35-sponza');
    if (!scene) throw Error('Missing actual authored architecture');
    scene.updateMatrixWorld(true);
    const ray = new T.Raycaster(), a = new T.Vector3(), b = new T.Vector3();
    const corners = s => {
      const h = s.near * Math.tan(s.fov * Math.PI / 360), w = h * s.aspect;
      const q = new T.Quaternion().fromArray(s.q), p = new T.Vector3().fromArray(s.p);
      return [[-w,-h], [w,-h], [w,h], [-w,h]].map(([x,y]) =>
        new T.Vector3(x,y,-s.near).applyQuaternion(q).add(p).toArray());
    };
    const hits = [], trace = __framingTrace;
    let tested = 0, skippedReset = 0;
    function segment(from, to, index, corner) {
      a.fromArray(from); b.fromArray(to);
      const length = a.distanceTo(b); if (length < 1e-9) return;
      ray.set(a, b.sub(a).normalize()); ray.near = 1e-7; ray.far = length - 1e-7;
      tested++;
      let hit = ray.intersectObject(scene, true)[0];
      if (!hit) {
        a.fromArray(to); b.fromArray(from); ray.set(a, b.sub(a).normalize());
        hit = ray.intersectObject(scene, true)[0];
      }
      if (hit) hits.push({index, corner, object:hit.object.name,
        distance:hit.distance, point:hit.point.toArray(), from, to});
    }
    for (let i = 0; i < trace.length; i++) {
      const c = corners(trace[i]);
      for (let j = 0; j < 4; j++) segment(c[j], c[(j+1)%4], i, `edge-${j}`);
      // Explicit fixture entry is a discontinuity; no flight sweep across it.
      if (i && i !== resetIndex) {
        const old = corners(trace[i-1]);
        for (let j = 0; j < 4; j++) segment(old[j], c[j], i, j);
      } else if(i) skippedReset++;
    }
    let control;
    scene.traverseVisible(o => {
      if(control || !o.isMesh) return;
      const p=o.geometry.attributes.position, idx=o.geometry.index;
      for(let i=0;i<(idx?.count??p.count);i+=3) {
        const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
        const normal=new T.Vector3().crossVectors(v[1].clone().sub(v[0]),v[2].clone().sub(v[0]));
        if(normal.lengthSq()<1e-12) continue;
        normal.normalize(); const mid=v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1/3);
        const before=hits.length;
        segment(mid.clone().addScaledVector(normal,.1).toArray(),mid.clone().addScaledVector(normal,-.1).toArray(),-1,'actual-triangle-control');
        control={object:o.name,triangle:i/3,detected:hits.length>before,witness:hits.pop()};
        break;
      }
    });
    if(!control?.detected) throw Error('Actual authored triangle negative control not detected');
    return {samples:trace.length, testedSegments:tested, skippedReset, control,
      near:trace.map(s=>s.near).filter((v,i,a)=>a.indexOf(v)===i), hits,
      pass:hits.length===0,
      contract:'Four actual near-plane corners swept each 120Hz tick plus four perimeter edges; actual authored meshes, both ray directions. Only explicit entry reset excluded. Not continuous filled-plane/nonlinear rotational or global proof.'};
  }, resetIndex);
  const interfaces = [];
  const state = () => page.evaluate(() => ({
    mode:__three.camRig.mode, inverted:__world.input.state.invertPitch,
    tour:__world.tour.active, tourOwns:__dragon.instance.flight.input===__world.tour.input,
    audio:__world.audio.status,
    soundLabel:document.querySelector('#sound-toggle')?.textContent,
    atlas:__world.hud.atlasOpen, position:__dragon.state.position.toArray(),
    revision:__dragon.instance.flight.arrivalRevision,
    blend:__dragon.instance._supportBlend, perched:__dragon.instance.flight.perched,
    landing:__dragon.instance.flight.landing,
  }));
  const require = (condition, message) => { if(!condition) throw Error(message); };
  await page.evaluate(() => {
    window.__candidate40Events=[];
    for(const kind of ['keydown','keyup','click'])
      document.addEventListener(kind,e=>__candidate40Events.push({kind,key:e.key,trusted:e.isTrusted}),true);
  });
  for (const [key, expected] of [['c','orbit'],['c','cinematic'],['h','head'],['h','cinematic']]) {
    await page.keyboard.press(key); const s=await state();
    interfaces.push({key,...s}); require(s.mode===expected, 'actual C/H camera mode');
  }
  const beforeI=await state(); await page.keyboard.press('i'); const afterI=await state();
  require(beforeI.inverted!==afterI.inverted,'I toggles actual pitch state');
  await page.keyboard.press('i');
  const beforeU=await state(); await page.keyboard.press('u'); const afterU=await state();
  require(beforeU.audio.unlocked&&afterU.audio.muted!==beforeU.audio.muted,'U toggles actual audio mute');
  await page.keyboard.press('u');
  await page.keyboard.press('v'); const tour=await state();
  require(tour.tour&&tour.tourOwns,'V owns actual coastal tour input');
  await page.keyboard.press('v'); require(!(await state()).tour,'V stops coastal tour');
  await page.keyboard.press('m'); const atlas=await state();
  require(atlas.atlas,'M opens atlas');
  await page.evaluate(()=>{__pause(false);__advanceFrame(.05);__pause(true);});
  require(JSON.stringify(atlas.position)===JSON.stringify((await state()).position),'atlas freezes flight');
  await page.screenshot({path:out+'/candidate-08-atlas.png'});
  const beforeArrival=await state();
  await page.click('#atlas-destinations button[data-place="scarlet"]');
  const arrival=await state();
  require(!arrival.atlas && arrival.revision===beforeArrival.revision+1,'actual atlas button arrival');
  require(!arrival.perched&&!arrival.landing&&arrival.blend===0,'arrival clears support history');
  await page.evaluate(()=>__three.renderer.render(__three.scene,__three.camera));
  await page.screenshot({path:out+'/candidate-09-arrival.png'});
  const events=await page.evaluate(()=>__candidate40Events);
  require(events.length>0&&events.every(e=>e.trusted),'actual trusted DOM inputs');
  return {geometry, interfaces, pitch:{beforeI,afterI}, audio:{beforeU,afterU}, tour, atlas, arrival, events};
}
