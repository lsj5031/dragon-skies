import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland96:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland95:true})')
 .replace("if(r.url().includes('/ground-trial/grass_path_2/'))","if(r.url().includes('/woodland94/forrest_ground_03/forrest_ground_03_diff_1k.jpg'))")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland94/')")
 .replace('const actors=signature(),placements=JSON.stringify(baseline.placements);',`
  const actors=signature(),placements=JSON.stringify(baseline.placements);
  const baselineLog=h.trial.group.getObjectByName('woodland91-authored-litter').children[0].matrix.toArray();
  const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),v=>v.toString(16).padStart(2,'0')).join('');
  const originalHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))originalHashes[k]=await hash(a.array);
  const nativeFetch=g.fetch,sourceRequests=[];g.fetch=(url,...args)=>{sourceRequests.push(String(url));return nativeFetch.call(g,url,...args);};
 `)
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  g.fetch=nativeFetch;
  if(sourceRequests.some(u=>u.includes('height129')||u.includes('/woodland93/')))throw Error('Rejected small source-height/leaf assignment still requested');
  const owner=h.trial.ground96,logs=h.trial.group.getObjectByName('woodland91-authored-litter');
  if(h.trial.terrain95||h.trial.group.getObjectByName('woodland94-source-height-soil')||h.trial.group.getObjectByName('woodland93-native-leaf-patch')||logs.children.length!==1||JSON.stringify(logs.children[0].matrix.toArray())!==JSON.stringify(baselineLog))throw Error('Rejected assignment retained or supported log changed');
  if(s.triangles!==baseline.triangles-36684||s.woodland96.addedGeometryBytes!==0)throw Error('Original terrain triangle subtraction mismatch');
  const centers=[...s.woodland74.actors.map(a=>[a.original[12],a.original[14]]),...s.placements.filter(p=>p.kind.includes('fir')).map(p=>[p.x,p.z])];
  if(centers.length!==208||centers.some(([x,z])=>owner.weight(x,z)!==1))throw Error('ForestGround03 does not cover the full fixed208tree grove');
  const log=logs.children[0].children[0],geometries=[log.geometry],materials=[log.material,owner.material],textures=[...new Set([...Object.values(log.material).filter(v=>v?.isTexture),...owner.maps])],depths=[log.customDepthMaterial];
  const disposals={geometry:[],material:[],texture:[],depth:[]};
  for(const [key,items] of Object.entries({geometry:geometries,material:materials,texture:textures,depth:depths}))items.forEach((o,i)=>{disposals[key][i]=0;o.addEventListener('dispose',()=>disposals[key][i]++);});
  const geometryHashes=[];for(const geo of geometries){const item={};for(const [k,a] of Object.entries({...geo.attributes,index:geo.index}))item[k]=await hash(a.array);geometryHashes.push(item);}
  if(geometryHashes[0].position!=='e85cdc952976feba73a5eb45ff8191267829f6af4ab6962120b548e22b313c69')throw Error('Supported original log geometry changed');
  const p=geometry.attributes.position,idx=geometry.index.array;let minimumGroundDelta=Infinity,maximumGroundDelta=-Infinity,substrateSamples=0;
  for(let i=0;i<idx.length;i+=3){
   const ids=[idx[i],idx[i+1],idx[i+2]],x=ids.reduce((n,j)=>n+p.getX(j),0)/3,z=ids.reduce((n,j)=>n+p.getZ(j),0)/3;
   if(x< -170||x>100||z<390||z>650)continue;
   const y=ids.reduce((n,j)=>n+p.getY(j),0)/3,delta=y-g.__ground(x,z);substrateSamples++;
   minimumGroundDelta=Math.min(minimumGroundDelta,delta);maximumGroundDelta=Math.max(maximumGroundDelta,delta);
  }
 `)
 .replace("if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');",`
  if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');
  const unchangedHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))unchangedHashes[k]=await hash(a.array);
  if(JSON.stringify(unchangedHashes)!==JSON.stringify(originalHashes))throw Error('Original terrain source bytes changed');
  const uniforms=r.properties.get(t.material).uniforms;
  if(Object.keys(uniforms).some(k=>/groveField89|grassDiffuse|litterDiffuse|floor95/.test(k)))throw Error('Competing floor shader retained');
  for(const [i,name] of ['Diffuse','Normal','Arm'].entries())if(uniforms['floor96'+name]?.value!==owner.maps[i]||owner.maps[i].image.width!==1024||owner.maps[i].image.height!==1024)throw Error('Original1k PBR maps not bound');
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(Object.values(disposals).flat().some(n=>n!==1))throw Error('Owned source resources not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,originalHashes,disposals,sourceRequests,all208TreeCentersCovered:true,substrateSamples,minimumGroundDelta,maximumGroundDelta,additionalReliefMeters:0,state:s.woodland96}')
 .replace("report.checks.push('load OFF leaves",`writeFileSync(resolve(out,'whole-final96.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;
 report.checks.push('load OFF leaves`)
 .replace('subtract19156 overlay triangles/16MiB masks','remove95refinement and competing floor assignments; full208tree native source PBR coverage; original terrain/log hashes; owned disposal');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
process.exit(process.exitCode??0);
