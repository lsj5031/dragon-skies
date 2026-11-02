import {createContacts103} from './canopysource103-contact.js';
import {PATCH74} from './canopysource74-patch.js';

export function ownRockMaterial104(rocks,material){
  const roots=rocks?.children.filter(o=>o.position.x>=PATCH74.minX&&o.position.x<=PATCH74.maxX&&o.position.z>=PATCH74.minZ&&o.position.z<=PATCH74.maxZ)??[],records=[];
  for(const root of roots)root.traverse(mesh=>{if(mesh.isMesh)records.push({mesh,material:mesh.material});});
  if(roots.length!==2||records.length!==2||material?.name!=='rock_moss_set_02'||!material.map?.image||!material.normalMap?.image||!material.roughnessMap?.image)throw Error('104 requires two original in-parcel solids and complete native PineForest PBR');
  const state={roots:2,meshes:records.length,sourceMaterial:material.name,showing:false,extraTriangles:0,extraTextures:0,extraGeometryBytes:0,
    policy:'shared original PineForest PBR on retained collidable large geometry and native small rocks; reference replacement only, no shader/grade/tint/UV/solid changes',
    limitation:'large coastal silhouette and original UVs retained for collision parity; PineForest atlas is not authored for those UVs/large texel scale; material trial, not a native hero-rock replacement'};
  let disposed=false;
  const show=on=>{
    if(disposed&&on)return;
    for(const r of records)r.mesh.material=on?material:r.material;
    state.showing=!!on;
  };
  return {state,show,dispose(){if(disposed)return;show(false);disposed=true;}};
}

export async function createMaterial104(args){
  await createContacts103(args);
  const base=args.state.woodland103,assembly=args.group.getObjectByName('woodland103-pine-forest-contact');
  const owner=ownRockMaterial104(args.rocks,assembly.children[0].material);
  delete args.state.woodland103;
  args.state.woodland104={...base,coherence:owner.state,triangleDeltaFrom103:0,
    policy:'remove cold-coastal/warm-contact material split using one licensed PineForest PBR; all103 actors/geometry/UV/collision unchanged; opt-in material fallback, no invisible replacement obstacle'};
  delete args.state.woodland104.triangleDeltaFrom102;
  return owner;
}
