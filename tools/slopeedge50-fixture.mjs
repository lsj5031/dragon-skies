import * as T from 'three';
import {createSlopeFixture as original} from './slopeflow49-fixture.mjs';
import {rectangle,meshFor,witness} from './contactaccept48-witness.mjs';

// Exact original contactaccept48 local dimensions, explicitly translated to
// isolate this actual-game trial from the unmodified world's terrain.
export const translation = [-650,100,500];
export function createSlopeFixture() {
  if (typeof location === 'undefined' || new URLSearchParams(location.search).get('scenario') !== 'z') {
    const f=original();f.surfaces=[f.surface];return f;
  }
  const surfaces=[
    rectangle('registered-finite-floor',[0,20,0],[1,0,0],[0,0,1],16,16),
    rectangle('authored-slope-z',[0,21,8],[1,0,0],[0,-.3,1],12,8*Math.hypot(1,.3))
  ];
  const mesh=new T.Group();mesh.name='slopeedge50-translated-z';
  for(const s of surfaces) {
    s.center.add(new T.Vector3(...translation));
    const m=meshFor(s);
    // Bind the oracle to the actual Float32 rendered corners, as slopeflow49.
    const p=m.geometry.attributes.position,a=new T.Vector3().fromBufferAttribute(p,0),
      b=new T.Vector3().fromBufferAttribute(p,1),c=new T.Vector3().fromBufferAttribute(p,2);
    s.center.copy(a).add(c).multiplyScalar(.5);
    s.u.copy(c).sub(b);s.width=s.u.length();s.u.normalize();
    s.v.copy(b).sub(a);s.depth=s.v.length();s.v.normalize();
    s.normal.copy(s.u).cross(s.v).normalize();if(s.normal.y<0)s.normal.negate();
    m.material=new T.MeshStandardMaterial({color: s.name.includes('floor')?0x98785a:0xce7d3f,roughness:1,side:T.DoubleSide});
    mesh.add(m);
  }
  const contacts=group=>{
    const paws=Array.from({length:4},(_,leg)=>({leg,minimum:Infinity,covered:0}));
    group.traverseVisible(o=>{
      const m=/^(?:toe|footclaw)(\d)/.exec(o.name);if(!o.isMesh||!m)return;
      const w=witness(o,surfaces),p=paws[+m[1]];
      p.minimum=Math.min(p.minimum,w.minimum);p.covered+=w.covered;
    });
    return {paws,band:[0,.03],allInBand:paws.every(p=>p.covered>0&&p.minimum>=0&&p.minimum<=.03)};
  };
  return {mesh,grid:new T.Group(),surface:surfaces[0],surfaces,contacts,witness:group=>witness(group,surfaces)};
}
