import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('..',import.meta.url));
let source=execFileSync('git',['-C',root,'show',
  'ac13dace6b34cbe1157c80a64779ff6886b6913a:tools/posetransaction41-head.mjs'],{encoding:'utf8'});
assert.equal(createHash('sha256').update(source).digest('hex'),
  '8c03463d1409a4738e4af0c243d5b63ce8a032b1e73738d028e6392c4017001c');
source=source.replace("from 'puppeteer-core'",`from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
  .replaceAll('5280','5284')
  .replaceAll('if (enabled) c.useAcceptedPoseTransaction(f);',
    'if (enabled) { c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f); }')
  .replace('c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);',
    'c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);');
source=source.replace('    return { cases: results, translationCases,', "    const wall = new THREE.Mesh(new THREE.BoxGeometry(.08,100,100));\n    const floor = new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));\n    const collision=createCollision({sources:[floor,wall]});\n    const actor=new Dragon({lod:'near',start:new THREE.Vector3(-15,8,0),collision}),flight=actor.flight;\n    actor.repose(0);collision.beginStep(flight);collision.protectObject(actor.group,flight);\n    collision.usePosedBodyEnvelope(flight);collision.protectObject(actor.group,flight);\n    collision.useAcceptedPoseTransaction(flight);collision.useContactAwareAdvancement(flight);\n    collision.beginStep(flight);flight.position.y=-20;collision.resolve(flight,1/120);\n    collision.beginPose(actor);actor.repose(0);collision.protectObject(actor.group,flight);\n    const oldRoot=flight.position.toArray();\n    collision.beginStep(flight);flight.position.x=15;flight.position.y+=.05;\n    collision.resolve(flight,1/120);collision.beginPose(actor);actor.repose(0);\n    const envelope=collision.protectObject(actor.group,flight),box=new THREE.Box3(),point=new THREE.Vector3();\n    let triangles=0;\n    actor.group.updateMatrixWorld(true);\n    actor.group.traverseVisible(o=>{\n      if(!o.isMesh)return;\n      const p=o.geometry.attributes.position;\n      triangles+=(o.geometry.index?.count??p.count)/3;\n      for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));\n    });\n    const secondWall={oldRoot,root:flight.position.toArray(),envelope,triangles,min:box.min.toArray(),max:box.max.toArray()};\n    if(!(box.min.y>0&&box.max.x<-.04&&triangles===79088&&envelope.accepted&&!envelope.recovering))\n      throw Error('Actual rendered-vertex departing floor / entering second wall rejection failed: '+JSON.stringify(secondWall));\n    return { cases: results, translationCases, secondWall,");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
