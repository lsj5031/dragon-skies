import { readFileSync } from 'node:fs';
// Observation-only runtime patch, included in report provenance. No collision
// branches, cover radii, padding or solver responses change.
const coverObservers = [
  ['world.source = s;', 'world.source = s; world.debugName = o.name;'],
  ['history.position.copy(f.position);', `history.position.copy(f.position);
    if (window.__ownerFloor) {
      const bounds = [Infinity,Infinity,Infinity,Infinity], names = [];
      for (let i=0;i<coverCount;i++) {
        const s=worldCover[i], m=/^(?:leg|toe|footclaw)(\\d)/.exec(s.debugName);
        if (!m) continue;
        const bottom=s.center.y+offset.y-s.r-window.__ownerFloor;
        if (bottom<bounds[+m[1]]) { bounds[+m[1]]=bottom; names[+m[1]]=s.debugName; }
      }
      window.__ownerCover={bounds,names};
    }`],
];
const observe = () => {
  const d=__dragon.instance,T=__three.THREE;
  const source=__world.map.group.getObjectByName('courtyard35-sponza');
  const hit=new T.Raycaster(d.flight.position.clone(),new T.Vector3(0,-1,0),0,100)
    .intersectObject(source,true).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
  if(!hit)throw Error('Actual authored floor required');
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(hit.face.normal.clone().transformDirection(hit.object.matrixWorld),hit.point);
  window.__ownerFloor=hit.point.y;window.__ownerRows=[];
  window.__ownerObserve=()=>{
    const feet=[Infinity,Infinity,Infinity,Infinity],v=new T.Vector3();let min=Infinity,triangles=0;
    d.group.updateMatrixWorld(true);
    d.group.traverseVisible(o=>{
      if(!o.isMesh)return;
      const p=o.geometry.attributes.position,m=/^(?:leg|toe|footclaw)(\d)/.exec(o.name);
      triangles+=(o.geometry.index?.count??p.count)/3;
      for(let i=0;i<p.count;i++){
        const y=plane.distanceToPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
        min=Math.min(min,y);if(m)feet[+m[1]]=Math.min(feet[+m[1]],y);
      }
    });
    const e=__world.collision.lastEnvelope;
    __ownerRows.push({time:__setTime(0),root:d.flight.position.toArray(),minimum:min,feet,triangles,
      perched:d.flight.perched,applied:__stancefeedback44.state.applied,
      accepted:e.accepted,recovering:e.recovering,poseRejected:e.poseRejected,
      cover:window.__ownerCover});
  };
};
let source = readFileSync(new URL('./plantedstance43-trial.mjs', import.meta.url), 'utf8')
  .replaceAll('5285', '5286').replaceAll('plantedstance43', 'stancefeedback44')
  .replace("from './atrium36-browser.mjs'", `from ${JSON.stringify(new URL('./atrium36-browser.mjs', import.meta.url).href)}`)
  .replace("new URL('../'+p,import.meta.url)", `new URL(p,${JSON.stringify(new URL('../', import.meta.url).href)})`)
  .replace('q=high&contact=posed', 'q=high&contact=posed&advance=contact');
source=source.replace("=== '/src/main.js'", "=== '/src/main.js' || new URL(r.url()).pathname === '/src/world/collision.js'")
  .replace("body: body.replace('renderer.compile(scene, camera);'",
    `body: new URL(r.url()).pathname === '/src/world/collision.js' ?
      ${JSON.stringify(coverObservers)}.reduce((s,[from,to])=>s.replace(from,to),body) :
      body.replace('collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight);',
      'collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight); window.__ownerObserve?.();')
      .replace('renderer.compile(scene, camera);'`)
  .replace('    window.__transitionTrusted = [];', `    (${observe.toString()})();\n    window.__transitionTrusted = [];`)
  .replace("['01-approach', 240], ['02-landing', 480]", "['01-approach', 1], ['02-descent', 59], ['02-touchdown', 180], ['02-landing', 480]")
  .replace("  report.lifecycle = await page.evaluate", `  report.observations = await page.evaluate(()=>__ownerRows);
  report.observerProvenance = ${JSON.stringify(coverObservers)};
  report.authoredFloorSafety = report.observations.every(o=>o.minimum>=0&&o.triangles===79088);
  assert(report.authoredFloorSafety, 'every actual rendered triangle stays above authored floor at every observed step');
  report.lifecycle = await page.evaluate`)
  .replace('report.error = e.stack;', "report.error = e.stack.replace(/data:text\\/javascript;base64,[A-Za-z0-9+/=]+/g,'stancefeedback44-generated-trial.mjs');");
// Keep all original gates; record ordered departure/lifecycle even if stance
// acquisition fails, rather than stopping evidence collection at the pair.
source = source.replace("      assert(after.pose.stance.applied, 'actual four-paw pose committed');",
  "      report.acquired = after.pose.stance.applied;")
  .replace("      assert.notEqual(after.sha256, report.pairs[0].sha256, 'actual visible pose change');",
    "      report.visibleChange = after.sha256 !== report.pairs[0].sha256;")
  .replace("  assert(report.contactBand.passed,", "  assert(report.acquired && report.visibleChange, 'actual four-paw pose committed');\n  assert(report.contactBand.passed,");
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
