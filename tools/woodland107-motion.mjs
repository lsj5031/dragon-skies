import * as THREE from 'three';

// Fixed-step sphere probes, not proof of the complete animated rig or native GPU.
export function probeMotion107(c,meshes){
 const rows=[],a=new THREE.Vector3(),b=new THREE.Vector3(),d=new THREE.Vector3(),normal=new THREE.Vector3();
 for(const mesh of meshes){
  const p=mesh.geometry.attributes.position,ix=mesh.geometry.index;let top=-Infinity,point,n;
  for(let i=0;i<ix.count;i+=3){
   a.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,ix.getX(i+1)).applyMatrix4(mesh.matrixWorld);d.fromBufferAttribute(p,ix.getX(i+2)).applyMatrix4(mesh.matrixWorld);
   normal.crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize();if(normal.y<0)normal.negate();
   const y=(a.y+b.y+d.y)/3;
   if(normal.y>.7&&y>top){top=y;point=a.clone().add(b).add(d).multiplyScalar(1/3);n=normal.clone();}
  }
  if(!point)throw Error('107 motion probe lacks an exposed top face');
  for(const radius of [.08,3.4]){
   const position=point.clone().addScaledVector(n,radius+.5),step=radius===3.4?.15:.02,steps=Math.ceil((radius+1)/step);let pushes=0,minimumClearance=Infinity;
   // Use the same12 contact iterations as createCollision.resolve, not a
   // single nearest-face push on this curved, triangulated surface.
   const settle=()=>{let contacts=0;for(let i=0;i<12;i++){if(!c.projectSphere(position,radius))break;contacts++;}return contacts;};
   const check=()=>{const distance=c.nearest(position,radius+.25);if(distance>=0)minimumClearance=Math.min(minimumClearance,distance-radius);if(c.insideAbove(position)||distance>=0&&distance<radius-1e-6)throw Error('107 sphere probe penetrated '+mesh.name+' radius '+radius+' clearance '+(distance-radius));};
   for(let i=0;i<steps;i++){position.addScaledVector(n,-step);pushes+=settle();check();}
   if(!pushes||position.clone().sub(point).dot(n)<0)throw Error('107 crossing probe passed through authored surface');
   const crossing={steps,step,pushes,minimumClearance,attemptedEndSignedDistance:radius+.5-steps*step,finalSignedDistance:position.clone().sub(point).dot(n)};
   position.copy(point).addScaledVector(n,radius+.002);settle();const tangent=new THREE.Vector3().crossVectors(n,new THREE.Vector3(0,0,1)).normalize();pushes=0;minimumClearance=Infinity;
   for(let i=0;i<20;i++){position.addScaledVector(tangent,step);pushes+=settle();check();}
   rows.push({mesh:mesh.name,radius,crossing,grazing:{steps:20,step,pushes,minimumClearance}});
  }
 }
 return {pass:true,rows,scope:'14local crossing and14grazing fixed-step sphere paths, radii.08and actual nominal body3.4m; NOT continuous full-rig acceptance'};
}
