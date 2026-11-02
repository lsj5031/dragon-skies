import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland93:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland92:true})')
 .replace("if(r.url().includes('/ground-trial/grass_path_2/'))","if(r.url().includes('/woodland93/native-leaves/diffuse.png'))")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland93/')")
 .replace('if(o.isInstancedMesh)list.push','if(o.isInstancedMesh&&!o.name.startsWith("woodland93-"))list.push')
 .replace('const actors=signature(),placements=JSON.stringify(baseline.placements);',`
  const actors=signature(),placements=JSON.stringify(baseline.placements);
  const baselineLog=h.trial.group.getObjectByName('woodland91-authored-litter').children[0].matrix.toArray();
 `)
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  if(s.triangles!==baseline.triangles-25322||s.woodland93.leaves!==320||s.woodland93.geometryBytes!==41160)throw Error('Leaf93 source budget mismatch');
  const logs=h.trial.group.getObjectByName('woodland91-authored-litter'),patch=h.trial.group.getObjectByName('woodland93-native-leaf-patch');
  if(logs.children.length!==1||JSON.stringify(logs.children[0].matrix.toArray())!==JSON.stringify(baselineLog))throw Error('Supported92log changed or bark retained');
  const batches=patch.children,log=logs.children[0].children[0],meshes=[log,...batches];
  if(batches.length!==6||batches.reduce((n,m)=>n+m.count,0)!==320)throw Error('Native bounded patch instance count mismatch');
  const geometries=[...new Set(meshes.map(m=>m.geometry))],materials=[...new Set(meshes.map(m=>m.material))],
    depths=[...new Set(meshes.map(m=>m.customDepthMaterial))],textures=[...new Set(materials.flatMap(m=>Object.values(m).filter(v=>v?.isTexture)))];
  if(geometries.length!==7||materials.length!==2||textures.length!==6||depths.length!==1)throw Error('Native patch resource ownership mismatch');
  const geometryHashes=[];
  for(const geo of geometries){
   const item={};
   for(const [key,a] of Object.entries({...geo.attributes,index:geo.index})){
    const digest=await crypto.subtle.digest('SHA-256',a.array.buffer.slice(a.array.byteOffset,a.array.byteOffset+a.array.byteLength));
    item[key]=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
   }
   geometryHashes.push(item);
  }
  const disposals={geometry:[],material:[],texture:[],depth:[],instances:[]};
  for(const [key,items] of Object.entries({geometry:geometries,material:materials,texture:textures,depth:depths,instances:batches}))
   items.forEach((o,i)=>{disposals[key][i]=0;o.addEventListener('dispose',()=>disposals[key][i]++);});
  const {Vector3,Matrix4}=await import('/node_modules/three/build/three.module.js'),v=new Vector3(),matrix=new Matrix4(),support=[];
  for(const batch of batches){
   const p=batch.geometry.attributes.position;
   for(let k=0;k<batch.count;k++){
    batch.getMatrixAt(k,matrix);let minimum=Infinity,maximum=0;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);const gap=v.y-g.__ground(v.x,v.z);minimum=Math.min(minimum,gap);maximum=Math.max(maximum,gap);}
    if(Math.abs(minimum)>.00002||maximum>.12)throw Error('Native leaf is buried, floating or not laid on soil');
    const scale=new Vector3().setFromMatrixScale(matrix);if(scale.distanceTo(new Vector3(1,1,1))>.000001)throw Error('Leaf native scale changed');
    support.push({minimum,maximum});
   }
  }
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(Object.values(disposals).flat().some(n=>n!==1))throw Error('Leaf resources not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,disposals,support}')
 .replace("report.checks.push('load OFF leaves", "writeFileSync(resolve(out,'whole-final93.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;\n report.checks.push('load OFF leaves")
 .replace('subtract19156 overlay triangles/16MiB masks','remove both bark props;exact supported92log;320native complete leaves;25322fewer triangles;all source hashes/native scales/ground contact and once-only instance/resource disposal');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
