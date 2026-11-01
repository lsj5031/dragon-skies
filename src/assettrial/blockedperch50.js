// Isolated, default-off developer recovery. Never accepts a rejected pose or
// changes collision geometry: abandon an infeasible perch through takeOff().
import {Vector3} from 'three';

export function createBlockedPerchRecovery(dragon) {
  const state={enabled:false,disposed:false,rejectedSeconds:0,hoverSeconds:0,recoveries:[]};
  const hoverRoot=dragon.flight.position.clone(),point=new Vector3();
  function floatingPaws() {
    const f=dragon.flight,collision=f.collision;
    if(!dragon.group||!collision?.contactHeight)return false;
    const gaps=[Infinity,Infinity,Infinity,Infinity];
    dragon.group.updateMatrixWorld(true);
    dragon.group.traverseVisible(o=>{
      const m=/^(?:toe|footclaw)(\d)/.exec(o.name);
      if(!o.isMesh||!m)return;
      const p=o.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
        const floor=collision.contactHeight(point.x,point.z,f.position.y);
        if(Number.isFinite(floor))gaps[+m[1]]=Math.min(gaps[+m[1]],point.y-floor);
      }
    });
    // This only rejects a bounded floating perch. It never certifies
    // contact, and does not replace the independent complete-triangle oracle.
    return gaps.every(gap=>gap>.1);
  }
  function observe(envelope,dt) {
    if(!state.enabled||state.disposed||!dragon.flight.perched) {
      state.rejectedSeconds=state.hoverSeconds=0;hoverRoot.copy(dragon.flight.position);return;
    }
    if(!Number.isFinite(dt)||dt<=0)return;
    state.rejectedSeconds=envelope?.poseRejected?state.rejectedSeconds+dt:0;
    if(hoverRoot.distanceTo(dragon.flight.position)>.25||!floatingPaws()){
      state.hoverSeconds=0;hoverRoot.copy(dragon.flight.position);
    }else state.hoverSeconds+=dt;
    if(state.rejectedSeconds+1e-9<.5&&state.hoverSeconds+1e-9<2)return;
    state.recoveries.push({root:dragon.flight.position.toArray(),
      rejectedSeconds:state.rejectedSeconds,hoverSeconds:state.hoverSeconds,
      reason:'sustained rejected or bounded floating perch, abort rather than certify contact'});
    state.rejectedSeconds=state.hoverSeconds=0;
    dragon.flight.takeOff();
  }
  return {state,observe,setEnabled(value) {
    if(state.disposed)return;
    state.enabled=Boolean(value);state.rejectedSeconds=state.hoverSeconds=0;
    hoverRoot.copy(dragon.flight.position);
  },dispose() {state.enabled=false;state.disposed=true;state.rejectedSeconds=state.hoverSeconds=0;}};
}
