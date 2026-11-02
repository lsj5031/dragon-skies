import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland95:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland94:true})')
 .replace("if(r.url().includes('/ground-trial/grass_path_2/'))","if(r.url().includes('/woodland94/forrest_ground_03/forrest_ground_03_diff_1k.jpg'))")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland94/')")
 .replace('const actors=signature(),placements=JSON.stringify(baseline.placements);',`
  const actors=signature(),placements=JSON.stringify(baseline.placements);
  const baselineLog=h.trial.group.getObjectByName('woodland91-authored-litter').children[0].matrix.toArray();
  const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),v=>v.toString(16).padStart(2,'0')).join('');
  const originalHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))originalHashes[k]=await hash(a.array);
 `)
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  const owner=h.trial.terrain95,logs=h.trial.group.getObjectByName('woodland91-authored-litter');
  if(h.trial.group.getObjectByName('woodland94-source-height-soil')||h.trial.group.getObjectByName('woodland93-native-leaf-patch')||logs.children.length!==1||JSON.stringify(logs.children[0].matrix.toArray())!==JSON.stringify(baselineLog))throw Error('Separate soil assignment retained or supported log changed');
  if(s.triangles!==baseline.triangles-22184+s.woodland95.addedTerrainTriangles)throw Error('Continuous terrain triangle accounting mismatch');
  const geometries=[logs.children[0].children[0].geometry,owner.geometry],materials=[logs.children[0].children[0].material];
  const textures=[...new Set([...Object.values(materials[0]).filter(v=>v?.isTexture),...owner.maps])],depths=[logs.children[0].children[0].customDepthMaterial];
  const disposals={geometry:[],material:[],texture:[],depth:[]};
  for(const [key,items] of Object.entries({geometry:geometries,material:materials,texture:textures,depth:depths}))items.forEach((o,i)=>{disposals[key][i]=0;o.addEventListener('dispose',()=>disposals[key][i]++);});
  const raw=new Uint16Array(await (await fetch('/woodland94/forrest_ground_03/height129.u16')).arrayBuffer()),p=owner.geometry.attributes.position;
  const originalP=geometry.attributes.position,sourceMinimum=2334,edges=new Map(),oldEdges=new Map();
  const addEdges=(geo,map)=>{const ids=geo.index.array;for(let i=0;i<ids.length;i+=3)for(let e=0;e<3;e++){const a=ids[i+e],b=ids[i+(e+1)%3],key=a<b?a+':'+b:b+':'+a;map.set(key,(map.get(key)??0)+1);}};
  addEdges(geometry,oldEdges);addEdges(owner.geometry,edges);
  const boundary=map=>[...map].filter(([k,n])=>n===1).map(([k])=>k).sort();
  if([...edges.values()].some(n=>n!==1&&n!==2)||JSON.stringify(boundary(edges))!==JSON.stringify(boundary(oldEdges)))throw Error('Terrain refinement created a crack, seam or nonmanifold edge');
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t;
  let maximum=0,maximumError=0,maximumGroundDelta=-Infinity,minimumGroundDelta=Infinity,displaced=0,outsideOriginalChanges=0;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),weight=smooth(Math.min(x-18,20-x,z-579.5,581.5-z)/.45);
   const u=Math.max(0,Math.min(128,(x-18)*64)),v=Math.max(0,Math.min(128,(581.5-z)*64)),a=Math.min(127,Math.floor(u)),b=Math.min(127,Math.floor(v)),tx=u-a,tz=v-b;
   const sample=lerp(lerp(raw[b*129+a],raw[b*129+a+1],tx),lerp(raw[(b+1)*129+a],raw[(b+1)*129+a+1],tx),tz);
   const expected=(sample-sourceMinimum)/65535*.035*weight,actual=p.getY(i)-owner.baseY[i];
   maximumError=Math.max(maximumError,Math.abs(actual-expected));maximum=Math.max(maximum,actual);
   if(weight){displaced++;const delta=p.getY(i)-g.__ground(x,z);maximumGroundDelta=Math.max(maximumGroundDelta,delta);minimumGroundDelta=Math.min(minimumGroundDelta,delta);}
   if(i<originalP.count&&!weight&&[0,1,2].some(k=>p.array[i*3+k]!==originalP.array[i*3+k]))outsideOriginalChanges++;
  }
  if(maximumError>.000003||maximum>.035||maximum<.005||outsideOriginalChanges)throw Error('Authored terrain height/contact check '+JSON.stringify({maximumError,maximum,outsideOriginalChanges}));
  const geometryHashes=[];for(const geo of geometries){const item={};for(const [k,a] of Object.entries({...geo.attributes,index:geo.index}))item[k]=await hash(a.array);geometryHashes.push(item);}
 `)
 .replace("if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');",`
  if(t.geometry!==owner.geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Visual geometry owner or original collision changed');
  materials.push(t.material);disposals.material.push(0);t.material.addEventListener('dispose',()=>disposals.material[1]++);
  const unchangedHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))unchangedHashes[k]=await hash(a.array);
  if(JSON.stringify(unchangedHashes)!==JSON.stringify(originalHashes))throw Error('Original terrain source bytes modified');
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(Object.values(disposals).flat().some(n=>n!==1))throw Error('Terrain source resources not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('terrainGeometryExact:true,collisionExact:true','originalTerrainGeometryBytesExact:true,visualTerrainReplacedOnlyWhenShown:true,collisionExact:true')
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,originalHashes,disposals,maximum,maximumError,maximumGroundDelta,minimumGroundDelta,displaced,outsideOriginalChanges,conformingBoundaryExact:true,state:s.woodland95}')
 .replace("report.checks.push('load OFF leaves","writeFileSync(resolve(out,'whole-final95.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;\n report.checks.push('load OFF leaves")
 .replace('subtract19156 overlay triangles/16MiB masks','remove ONE separate overlay;ONE connected terrain owner;shared index boundary;authored native height;exact original bytes;source/resource disposal')
 .replace('terrain geometry and collision identity/functions/count unchanged','visual terrain owned only while ON; original geometry bytes and collision identity/functions/count unchanged');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
