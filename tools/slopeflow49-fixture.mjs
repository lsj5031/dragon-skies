import {rectangle, meshFor, witness} from './contactaccept48-witness.mjs';
import * as T from 'three';

// Browser-only test fixture, never imported by production. Same two indexed
// triangles are rendered, registered as solids, and independently clipped.
export function createSlopeFixture() {
  const surface = rectangle('slopeflow49-finite-6.84deg',
    [-650, 100, 500], [1, 0, 0], [0, .12, 1], 240, 240 * Math.hypot(1, .12));
  const mesh = meshFor(surface);
  // Read back the actual rendered Float32 vertices. At these world coordinates
  // their rounding is measurable; the independent oracle must use that plane.
  const p=mesh.geometry.attributes.position;
  const a=new T.Vector3().fromBufferAttribute(p,0),b=new T.Vector3().fromBufferAttribute(p,1),
    c=new T.Vector3().fromBufferAttribute(p,2);
  surface.center.copy(a).add(c).multiplyScalar(.5);
  surface.u.copy(c).sub(b);surface.width=surface.u.length();surface.u.normalize();
  surface.v.copy(b).sub(a);surface.depth=surface.v.length();surface.v.normalize();
  surface.normal.copy(surface.u).cross(surface.v).normalize();
  if(surface.normal.y<0)surface.normal.negate();
  mesh.material = new T.MeshStandardMaterial({color:0xb48056, roughness:1, side:T.DoubleSide});
  mesh.receiveShadow = true;
  const grid = new T.GridHelper(240, 24, 0x59402d, 0x997455);
  grid.rotation.x = Math.atan(.12);
  // Grid is decoration only; collision/oracle use mesh, not this guide.
  grid.position.copy(surface.center); grid.position.y += .006;
  // THREE's X rotation tilts +Z down; reverse it to match the measured mesh.
  grid.rotation.x *= -1;
  function contacts(group) {
    const paws=Array.from({length:4},(_,leg)=>({leg,minimum:Infinity,covered:0}));
    group.updateMatrixWorld(true);
    group.traverseVisible(o=>{
      const m=/^(?:toe|footclaw)(\d)/.exec(o.name);
      if(!o.isMesh||!m)return;
      const w=witness(o,[surface]),p=paws[+m[1]];
      p.minimum=Math.min(p.minimum,w.minimum);p.covered+=w.covered;
    });
    return {paws,band:[0,.03],allInBand:paws.every(p=>p.covered>0&&p.minimum>=0&&p.minimum<=.03)};
  }
  return {surface, mesh, grid, contacts, witness:group=>witness(group,[surface])};
}
