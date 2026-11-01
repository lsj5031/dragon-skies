import { Vector3 } from 'three';
import { resample } from '../dragon/util.js';

// A finite tapered folded sail, not cloth inflated between parallel rods.
// The authored reference has two wing joints and a pre-shaped skinned surface;
// these targets test that structural constraint, not an asset retarget.
export function createReferenceWingPose() {
  const target=new Vector3(),tip=new Vector3(),bend=new Vector3();
  const tips=[
    [.76,.24,-2.05],[.85,.02,-1.89],[.90,-.25,-1.57],
    [.84,-.49,-1.16],[.72,-.61,-.69],
  ];
  const arm=[new Vector3(),new Vector3(),new Vector3()];
  return (w,side,bodyQ,shoulder,blend)=>{
    target.set(side*.86,.18,-.70).applyQuaternion(bodyQ).add(shoulder);
    w.elbow.lerp(target,blend);
    let distance=target.subVectors(w.elbow,w.wrist).dot(w.hingeNormal);
    w.elbow.addScaledVector(w.hingeNormal,-Math.max(0,distance));
    arm[0].copy(w.shoulder);arm[1].copy(w.elbow);arm[2].copy(w.wrist);
    resample(arm,w.armRibs[0].length,w.armRibs[0]);
    for(let f=0;f<5;f++){
      const [x,y,z]=tips[f],finger=w.fingers[f];
      tip.set(side*x,y,z).applyQuaternion(bodyQ).add(shoulder);
      bend.set(side*.06,.13,-.09).applyQuaternion(bodyQ);
      for(let k=1;k<4;k++){
        const u=[0,.36,.72,1][k];
        target.lerpVectors(w.wrist,tip,u).addScaledVector(bend,Math.sin(Math.PI*u));
        finger[k].lerp(target,blend);
        distance=target.subVectors(finger[k],w.wrist).dot(w.hingeNormal);
        finger[k].addScaledVector(w.hingeNormal,Math.max(0,-distance));
      }
      resample(finger,w.ribPoints[f].length,w.ribPoints[f]);
    }
  };
}
