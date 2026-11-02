import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland94:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland93:true})')
 .replace("if(r.url().includes('/ground-trial/grass_path_2/'))","if(r.url().includes('/woodland94/forrest_ground_03/forrest_ground_03_diff_1k.jpg'))")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland93/')||u.includes('/woodland94/')")
 .replace('if(o.isInstancedMesh)list.push','if(o.isInstancedMesh&&!o.name.startsWith("woodland93-"))list.push')
 .replace('const actors=signature(),placements=JSON.stringify(baseline.placements);',`
  const actors=signature(),placements=JSON.stringify(baseline.placements);
  const baselineLog=h.trial.group.getObjectByName('woodland91-authored-litter').children[0].matrix.toArray();
 `)
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  const soil=h.trial.group.getObjectByName('woodland94-source-height-soil'),logs=h.trial.group.getObjectByName('woodland91-authored-litter');
  if(h.trial.group.getObjectByName('woodland93-native-leaf-patch')||logs.children.length!==1||JSON.stringify(logs.children[0].matrix.toArray())!==JSON.stringify(baselineLog))throw Error('Wrong source retained or supportedlog changed');
  if(s.triangles!==baseline.triangles-54400+soil.geometry.index.count/3)throw Error('Source height triangle budget mismatch');
  const meshes=[logs.children[0].children[0],soil],geometries=[...new Set(meshes.map(m=>m.geometry))],materials=[...new Set(meshes.map(m=>m.material))],
   textures=[...new Set(materials.flatMap(m=>Object.values(m).filter(v=>v?.isTexture)))],depths=[...new Set(meshes.map(m=>m.customDepthMaterial))];
  if(geometries.length!==2||materials.length!==2||textures.length!==6||depths.length!==1)throw Error('Soil resource ownership mismatch');
  const disposals={geometry:[],material:[],texture:[],depth:[]};
  for(const [key,items] of Object.entries({geometry:geometries,material:materials,texture:textures,depth:depths}))items.forEach((o,i)=>{disposals[key][i]=0;o.addEventListener('dispose',()=>disposals[key][i]++);});
  const raw=new Uint16Array(await (await fetch('/woodland94/forrest_ground_03/height129.u16')).arrayBuffer()),p=soil.geometry.attributes.position,uv=soil.geometry.attributes.uv,outline=s.woodland94.outline;
  function dist(x,z){let yes=false,near=Infinity;for(let i=0,j=outline.length-1;i<outline.length;j=i++){const [a,b]=outline[i],[c,d]=outline[j],dx=c-a,dz=d-b;if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));near=Math.min(near,Math.hypot(x-a-t*dx,z-b-t*dz));}return yes?near:-near;}
  let maximum=0,maximumError=0;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),t=Math.max(0,Math.min(1,dist(x,z)/.14)),expected=.0015+(raw[i]-s.woodland94.sourceHeightMinimum)/65535*.035*t*t*(3-2*t),actual=p.getY(i)-g.__ground(x,z);
   maximumError=Math.max(maximumError,Math.abs(actual-expected));maximum=Math.max(maximum,actual);
   if(Math.abs(x-(18+uv.getX(i)*2))>.00001||Math.abs(z-(581.5-uv.getY(i)*2))>.00001)throw Error('Source native UV scale changed');
  }
  if(maximumError>.00003||maximum>.037||maximum<.005)throw Error('Authored soil relief not actual source or contact exceeds bound');
  const geometryHashes=[];
  for(const geo of geometries){const item={};for(const [key,a] of Object.entries({...geo.attributes,index:geo.index})){const digest=await crypto.subtle.digest('SHA-256',a.array.buffer.slice(a.array.byteOffset,a.array.byteOffset+a.array.byteLength));item[key]=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');}geometryHashes.push(item);}
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(Object.values(disposals).flat().some(n=>n!==1))throw Error('Soil resources not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,disposals,maximum,maximumError,state:s.woodland94}')
 .replace("report.checks.push('load OFF leaves","writeFileSync(resolve(out,'whole-final94.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;\n report.checks.push('load OFF leaves")
 .replace('subtract19156 overlay triangles/16MiB masks','replace320green leaves with original native2m35mm authored-height forestsoil; all source UV/height/contact samples and once-only ownership');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
