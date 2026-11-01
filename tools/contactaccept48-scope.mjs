import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createCollision} from '../src/world/collision.js';
import {rectangle,meshFor,witness} from './contactaccept48-witness.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
const start=source.indexOf('  const onSupport = '),end=source.indexOf('  const snapshotRig',start);
assert(start>0&&end>start);
const mutated=source.slice(0,start)+'  const onSupport = (t, plane) => plane && t[10] > .5;\n'+source.slice(end);
const mutant=await import('data:text/javascript;base64,'+Buffer.from(mutated.replace("from 'three'",
 `from ${JSON.stringify(import.meta.resolve('three'))}`)).toString('base64'));
function exercise(create){
 const floor=rectangle('registered-floor',[0,20,0],[1,0,0],[0,0,1],16,16);
 const slope=rectangle('noncoplanar-slope',[8,21,0],[1,.25,0],[0,0,1],8*Math.hypot(1,.25),12);
 const c=create({sources:[meshFor(floor),meshFor(slope)]});
 const group=new T.Group(),foot=new T.Mesh(new T.BufferGeometry().setFromPoints([
  new T.Vector3(5.9,.9,-.1),new T.Vector3(6.1,.9,-.1),new T.Vector3(6,.9,.1)]));
 foot.name='toe0-scope';group.add(foot);group.position.y=20;
 const f={position:new T.Vector3(0,28,0),arrivalRevision:0,speed:0,verticalSpeed:0,pitch:0,targetAlt:28};
 const d={group,flight:f};
 c.beginStep(f);c.protectObject(group,f);
 c.usePosedBodyEnvelope(f);c.beginStep(f);c.protectObject(group,f);
 c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);c.useExactLimbSupport(f,0,0);
 c.protectObject(group,f);c.beginStep(f);c.beginPose(d);
 foot.position.y-=.6;
 const proposed=witness(group,[floor,slope]);
 const envelope=c.protectObject(group,f),presented=witness(group,[floor,slope]);
 return {proposed,envelope,presented};
}
const actual=exercise(createCollision),negativeControl=exercise(mutant.createCollision);
const report={actual,negativeControl,
 sourceSHA256:createHash('sha256').update(source).digest('hex'),
 mutation:'in-memory only: broaden coplanar support exemption to every upward triangle',
 sourceUntouched:true};
writeFileSync(resolve(out,'scope.json'),JSON.stringify(report,null,2));
assert(!actual.proposed.clear,'actual proposed penetration required');
assert(actual.presented.clear,'current source must protect noncoplanar surface');
assert(!negativeControl.presented.clear,'broadened exemption must fail physical witness');
assert(negativeControl.envelope.accepted,'negative control falsely accepts penetrated pose');
console.log('PASS: actual source protects noncoplanar solid; actual unsafe exemption mutant fails independent witness');
