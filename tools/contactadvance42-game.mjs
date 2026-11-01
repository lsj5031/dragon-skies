import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
let source = execFileSync('git', ['-C', root, 'show',
  'ac13dace6b34cbe1157c80a64779ff6886b6913a:tools/posetransaction41-game.mjs'], { encoding: 'utf8' });
console.log('Pinned 5280 adapter SHA256', createHash('sha256').update(source).digest('hex'));
assert.equal(createHash('sha256').update(source).digest('hex'), '647f6b99d59b7a518665a1ad530736dca6208fd584f27d1cfd7d47cb94c9a4a7');
assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5282');
source = source.replace("const root = fileURLToPath(new URL('..', import.meta.url)), self = import.meta.url;",
  `const root=${JSON.stringify(root)}, self=${JSON.stringify(import.meta.url)};`)
  .replace("JSON.stringify(import.meta.resolve('puppeteer-core'))", `JSON.stringify(${JSON.stringify(import.meta.resolve('puppeteer-core'))})`)
  .replaceAll('5280', '5282');
if(process.env.CONTACT_ADVANCE==='1')source=source.replace(
  '__world.collision.useAcceptedPoseTransaction(__dragon.instance.flight);',
  '__world.collision.useAcceptedPoseTransaction(__dragon.instance.flight); __world.collision.useContactAwareAdvancement(__dragon.instance.flight);');
const witness = `
source=source.replace("body: body.replace('renderer.compile(scene, camera);',",
  "body: body.replace('collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight);', 'collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight); window.__physical42?.();').replace('renderer.compile(scene, camera);',");
source=source.replace("window.__edgeBounds = new THREE.Box3().setFromObject(g);", ${JSON.stringify(`
    window.__edgeBounds = new THREE.Box3().setFromObject(g);
    const hit=new THREE.Raycaster(__dragon.instance.flight.position.clone(),new THREE.Vector3(0,-1,0),0,100)
      .intersectObject(g,true).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
    if(!hit)throw Error('Independent authored floor plane missing');
    const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,hit.point),v=new THREE.Vector3();
    window.__physical42Rows=[];
    window.__physical42Plane={normal:normal.toArray(),point:hit.point.toArray(),triangle:hit.faceIndex,mesh:hit.object.name};
    window.__physical42=()=>{
      const d=__dragon.instance,f=d.flight;d.group.updateMatrixWorld(true);
      let minimum=Infinity,triangles=0,wingChecksum=0;
      d.group.traverseVisible(o=>{
        if(!o.isMesh)return;
        const p=o.geometry.attributes.position;
        triangles+=(o.geometry.index?.count??p.count)/3;
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
          minimum=Math.min(minimum,plane.distanceToPoint(v));
          if(/mem|wing/i.test(o.name))wingChecksum+=(i%17+1)*(p.getX(i)+2*p.getY(i)+3*p.getZ(i));
        }
      });
      __physical42Rows.push({time:__edgeTime(),position:f.position.toArray(),minimum,triangles,wingChecksum,
        rejected:__world.collision.lastEnvelope?.poseRejected,accepted:__world.collision.lastEnvelope?.accepted});
    };
    __physical42();
`)});
source=source.replace('  report.trusted = await page.evaluate',
  "  report.physical42=await page.evaluate(()=>({plane:__physical42Plane,rows:__physical42Rows}));\\n  report.trusted = await page.evaluate");
`;
source=source.replace('mkdirSync(process.argv[2], { recursive: true });',
  `adapter=adapter.replace('// Parent optional interface',${JSON.stringify(witness)}+'\\n// Parent optional interface');\nmkdirSync(process.argv[2], { recursive: true });`);
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
