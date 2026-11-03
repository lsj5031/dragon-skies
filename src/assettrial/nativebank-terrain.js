import * as THREE from 'three';
export const BANK_TRANSLATION=[-.1554737091064453,10.006274102403742,540.4402008056641];
export const BANK_CENTER=[23,588],BANK_RADIUS=8,BANK_RING=4;
const planes=r=>[[0,BANK_CENTER[0]-r,1],[0,BANK_CENTER[0]+r,-1],[2,BANK_CENTER[1]-r,1],[2,BANK_CENTER[1]+r,-1]];
function cut(poly,[axis,value,sign],inside=true){
 const out=[],distance=v=>(v.position[axis]-value)*sign*(inside?1:-1);
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);
  if(da>=-1e-9)out.push(a);
  if((da>1e-9&&db< -1e-9)||(da< -1e-9&&db>1e-9)){
   const t=da/(da-db),v={};for(const name of Object.keys(a))v[name]=a[name].map((x,k)=>x+(b[name][k]-x)*t);
   v.position[axis]=value;out.push(v);
  }
 }return out;
}
// Keep the original mesh's LOCAL attributes and winding. World XZ is used only
// for the cut, so original materials and object transforms remain unchanged.
export function subtractBankGeometry(mesh,radius=BANK_RADIUS+BANK_RING){
 mesh.updateWorldMatrix(true,false);
 const source=mesh.geometry,attrs=source.attributes,arrays=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]])),indices=[],groups=[],point=new THREE.Vector3();
 let untouchedTriangles=0,cutTriangles=0,removedTriangles=0;
 const read=id=>{const v={};for(const [name,a] of Object.entries(attrs))v[name]=Array.from({length:a.itemSize},(_,c)=>a.getComponent(id,c));v.worldPosition=point.fromArray(v.position).applyMatrix4(mesh.matrixWorld).toArray();return v;};
 const worldPlanes=planes(radius);
 const partition=(poly,plane,inside)=>{const converted=poly.map(v=>({...v,position:v.worldPosition,localPosition:v.position}));return cut(converted,plane,inside).map(v=>{const {localPosition,...rest}=v;return {...rest,worldPosition:rest.position,position:localPosition};});};
 const emit=(poly,materialIndex)=>{
  const start=indices.length;
  for(let k=1;k+1<poly.length;k++){
   const triangle=[poly[0],poly[k],poly[k+1]],a=new THREE.Vector3().fromArray(triangle[0].position),b=new THREE.Vector3().fromArray(triangle[1].position),c=new THREE.Vector3().fromArray(triangle[2].position);
   if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-24)continue;
   for(const v of triangle){indices.push(arrays.position.length/3);for(const name of Object.keys(attrs))arrays[name].push(...v[name]);}
  }
  if(indices.length>start){const last=groups.at(-1);if(last?.materialIndex===materialIndex)last.count+=indices.length-start;else groups.push({start,count:indices.length-start,materialIndex});}
 };
 const count=source.index?.count??attrs.position.count;
 for(let i=0;i<count;i+=3){
  const poly=[0,1,2].map(k=>read(source.index?source.index.getX(i+k):i+k)),materialIndex=source.groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex??0;
  if(worldPlanes.some(([axis,value,sign])=>poly.every(v=>(v.worldPosition[axis]-value)*sign< -1e-9))){emit(poly,materialIndex);untouchedTriangles++;continue;}
  let remainder=poly,emitted=indices.length;
  for(const plane of worldPlanes){emit(partition(remainder,plane,false),materialIndex);remainder=partition(remainder,plane,true);if(!remainder.length)break;}
  if(indices.length>emitted)cutTriangles++;else removedTriangles++;
 }
 const geometry=new THREE.BufferGeometry();for(const [name,a] of Object.entries(attrs))geometry.setAttribute(name,new THREE.Float32BufferAttribute(arrays[name],a.itemSize));
 geometry.setIndex(indices);for(const g of groups)geometry.addGroup(g.start,g.count,g.materialIndex);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 geometry.userData.bankSubtraction={untouchedTriangles,cutTriangles,removedTriangles,outputTriangles:indices.length/3,radius,policy:'retain every exterior surface, remove only the authorized XZ prism; original scanned rocks are open surfaces, no fabricated solid caps'};
 return geometry;
}
export function clipBankGeometry(mesh,radius=BANK_RADIUS){
 mesh.updateWorldMatrix(true,false);const source=mesh.geometry,attrs=source.attributes,arrays=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]])),p=new THREE.Vector3(),normal=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
 for(let i=0;i<source.index.count;i+=3){
  let poly=[0,1,2].map(k=>{const id=source.index.getX(i+k),v={};for(const [name,a] of Object.entries(attrs))v[name]=Array.from({length:a.itemSize},(_,c)=>a.getComponent(id,c));p.fromArray(v.position).applyMatrix4(mesh.matrixWorld).toArray(v.position);if(v.normal)p.fromArray(v.normal).applyMatrix3(normal).normalize().toArray(v.normal);return v;});
  for(const plane of planes(radius))poly=cut(poly,plane);
  for(let k=1;k+1<poly.length;k++)for(const v of [poly[0],poly[k],poly[k+1]])for(const name of Object.keys(attrs))arrays[name].push(...v[name]);
 }
 const geometry=new THREE.BufferGeometry();for(const [name,a] of Object.entries(attrs))geometry.setAttribute(name,new THREE.Float32BufferAttribute(arrays[name],a.itemSize));
 geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}

// Cut one hole in the existing game terrain, retain the exact source core, and
// triangulate a ring using EVERY boundary vertex from both clipped surfaces.
export function joinBankTerrain(original,native,radius=BANK_RADIUS,{sourceRing=false}={}){
 const sizes={};for(const g of [original,native.geometry])for(const [k,a] of Object.entries(g.attributes))sizes[k]=Math.max(sizes[k]??0,a.itemSize);
 const arrays=Object.fromEntries(Object.keys(sizes).map(k=>[k,[]])),outside=[],core=[],ring=[],cache=new Map(),outerBoundary=new Map(),innerBoundary=new Map(),cutVertices=new Map();
 const read=(g,id,matrix)=>{const v={};for(const [k,size] of Object.entries(sizes)){const a=g.attributes[k];v[k]=Array.from({length:size},(_,c)=>a&&c<a.itemSize?a.getComponent(id,c):k==='color'?1:0);}if(matrix)new THREE.Vector3().fromArray(v.position).applyMatrix4(matrix).toArray(v.position);return v;};
 const emit=v=>{const key=Object.keys(sizes).map(k=>v[k].map(Math.fround).join(',')).join('|');if(cache.has(key))return cache.get(key);const id=arrays.position.length/3;for(const k of Object.keys(sizes))arrays[k].push(...v[k]);cache.set(key,id);return id;};
 const triangle=(list,a,b,c)=>{const x=(b.position[0]-a.position[0])*(c.position[2]-a.position[2])-(b.position[2]-a.position[2])*(c.position[0]-a.position[0]);if(Math.abs(x)<1e-12)return;list.push(emit(a),emit(x>0?c:b),emit(x>0?b:c));};
 const fan=(list,poly)=>{for(let k=1;k+1<poly.length;k++)triangle(list,poly[0],poly[k],poly[k+1]);};
 const boundary=(map,poly,r)=>{for(const v of poly){const [x,,z]=v.position;if(Math.abs(Math.abs(x-BANK_CENTER[0])-r)<1e-6||Math.abs(Math.abs(z-BANK_CENTER[1])-r)<1e-6)map.set(x.toFixed(6)+','+z.toFixed(6),v);}};
 // Reuse original vertices/attributes without modifying their backing arrays.
 const originalVertices=new Map(),colourTriangles=[],originalVertex=id=>{if(!originalVertices.has(id))originalVertices.set(id,read(original,id));return originalVertices.get(id);};
 for(let i=0;i<original.index.count;i+=3){
  const poly=[0,1,2].map(k=>originalVertex(original.index.getX(i+k)));
  const xs=poly.map(v=>v.position[0]),zs=poly.map(v=>v.position[2]),r=radius+BANK_RING;
  if(Math.max(...xs)<BANK_CENTER[0]-r||Math.min(...xs)>BANK_CENTER[0]+r||Math.max(...zs)<BANK_CENTER[1]-r||Math.min(...zs)>BANK_CENTER[1]+r){fan(outside,poly);continue;}
  colourTriangles.push(poly);let remainder=poly;
  for(const plane of planes(r)){const piece=cut(remainder,plane,false);for(const v of piece)if(planes(r).some(([axis,value])=>Math.abs(v.position[axis]-value)<1e-7))cutVertices.set(v.position.join(','),v);fan(outside,piece);remainder=cut(remainder,plane);if(!remainder.length)break;}
  boundary(outerBoundary,remainder,r);
 }
 const originalHeight=(x,z)=>{
  for(const [a,b,c] of colourTriangles){const [ax,,az]=a.position,[bx,,bz]=b.position,[cx,,cz]=c.position,det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(det)<1e-12)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det;if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)return a.position[1]*u+b.position[1]*v+c.position[1]*(1-u-v);}
  throw Error('Missing original outer boundary height');
 };
 native.updateWorldMatrix(true,false);const g=native.geometry,nativeRadius=sourceRing?radius+BANK_RING:radius;
 for(let i=0;i<g.index.count;i+=3){
  let poly=[0,1,2].map(k=>read(g,g.index.getX(i+k),native.matrixWorld));
  const xs=poly.map(v=>v.position[0]),zs=poly.map(v=>v.position[2]);
  if(Math.max(...xs)<BANK_CENTER[0]-nativeRadius||Math.min(...xs)>BANK_CENTER[0]+nativeRadius||Math.max(...zs)<BANK_CENTER[1]-nativeRadius||Math.min(...zs)>BANK_CENTER[1]+nativeRadius)continue;
  for(const plane of planes(nativeRadius))poly=cut(poly,plane);
  if(sourceRing&&poly.length>=3){
   // One bounded source-triangle overlay, not refinement of the old ring.
   // Both sides receive the union of their outer cut points. The original
   // exterior owns seam heights; interior vertices retain authored heights.
   const centre=Object.fromEntries(Object.keys(sizes).map(k=>[k,poly[0][k].map((_,j)=>poly.reduce((n,v)=>n+v[k][j],0)/poly.length)])),expanded=[];
   for(let e=0;e<poly.length;e++){
    const a=poly[e],b=poly[(e+1)%poly.length];expanded.push(a);
    if(!planes(nativeRadius).some(([axis,value])=>Math.abs(a.position[axis]-value)<1e-7&&Math.abs(b.position[axis]-value)<1e-7))continue;
    const dx=b.position[0]-a.position[0],dz=b.position[2]-a.position[2],length=dx*dx+dz*dz;
    const points=[...outerBoundary.values()].map(v=>({v,t:((v.position[0]-a.position[0])*dx+(v.position[2]-a.position[2])*dz)/length})).filter(({v,t})=>t>1e-7&&t<1-1e-7&&Math.abs((v.position[0]-a.position[0])*dz-(v.position[2]-a.position[2])*dx)<1e-7).sort((a,b)=>a.t-b.t);
    for(const {t} of points)expanded.push(Object.fromEntries(Object.keys(sizes).map(k=>[k,a[k].map((x,j)=>x+(b[k][j]-x)*t)])));
   }
   for(const v of expanded)if(planes(nativeRadius).some(([axis,value])=>Math.abs(v.position[axis]-value)<1e-7)){v.position[1]=originalHeight(v.position[0],v.position[2]);cutVertices.set(v.position.join(','),v);}
   if(expanded.length===3)triangle(core,...expanded);else for(let e=0;e<expanded.length;e++)triangle(core,centre,expanded[e],expanded[(e+1)%expanded.length]);
   boundary(innerBoundary,expanded,nativeRadius);
  }else{fan(core,poly);boundary(innerBoundary,poly,radius);}
 }
 const ordered=(map,r)=>[...map.values()].sort((a,b)=>{
  const t=v=>{const x=v.position[0]-(BANK_CENTER[0]-r),z=v.position[2]-(BANK_CENTER[1]-r),w=r*2;if(Math.abs(z)<1e-6)return x;if(Math.abs(x-w)<1e-6)return w+z;if(Math.abs(z-w)<1e-6)return 3*w-x;return 4*w-z;};
  return t(a)-t(b);
 });
 const outer=ordered(outerBoundary,radius+BANK_RING),inner=ordered(innerBoundary,nativeRadius);
 // The ring uses the game material, not the native material. Sample its vertex
 // color from the original terrain at the same XZ, retaining native heights.
 if(original.attributes.color)for(const v of inner)for(const [a,b,c] of colourTriangles){
  const x=v.position[0],z=v.position[2],[ax,,az]=a.position,[bx,,bz]=b.position,[cx,,cz]=c.position;
  const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(det)<1e-12)continue;
  const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,w=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det;
  if(u>=-1e-6&&w>=-1e-6&&u+w<=1+1e-6){v.color=a.color.map((n,i)=>n*u+b.color[i]*w+c.color[i]*(1-u-w));break;}
 }
 if(outer.length<4||inner.length<4||!core.length)throw Error('Native bank boundary is incomplete');
 const all=[...outer,...inner],flat=v=>new THREE.Vector2(v.position[0],v.position[2]);
 // Earcut may discard collinear XZ boundary points whose heights differ.
 // Split each surviving edge at those points, then fan from an interior vertex.
 for(const ids of sourceRing?[]:THREE.ShapeUtils.triangulateShape(outer.map(flat),[inner.map(flat)])){
  const tri=ids.map(i=>all[i]),poly=[];
  for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],dx=b.position[0]-a.position[0],dz=b.position[2]-a.position[2],length=dx*dx+dz*dz;
   const points=all.map(v=>({v,t:((v.position[0]-a.position[0])*dx+(v.position[2]-a.position[2])*dz)/length})).filter(({v,t})=>t>1e-7&&t<1-1e-7&&Math.abs((v.position[0]-a.position[0])*dz-(v.position[2]-a.position[2])*dx)<1e-7).sort((a,b)=>a.t-b.t);
   poly.push(a,...points.map(p=>p.v));
  }
  const centre={};for(const k of Object.keys(sizes))centre[k]=tri[0][k].map((_,i)=>tri.reduce((n,v)=>n+v[k][i],0)/3);
  for(let i=0;i<poly.length;i++)triangle(ring,centre,poly[i],poly[(i+1)%poly.length]);
 }
 // Sequential half-plane partitions can introduce a point on an edge of an
 // adjacent retained triangle, even beyond the square's corner. Conform those
 // exterior edges too; interpolate the original face attributes, not a cap.
 const conformingOutside=[],cuts=[...cutVertices.values()],fromArray=id=>Object.fromEntries(Object.entries(sizes).map(([k,n])=>[k,arrays[k].slice(id*n,id*n+n)]));
 for(let i=0;i<outside.length;i+=3){
  const ids=outside.slice(i,i+3),xs=ids.map(id=>arrays.position[id*3]),zs=ids.map(id=>arrays.position[id*3+2]),minX=Math.min(...xs)-1e-7,maxX=Math.max(...xs)+1e-7,minZ=Math.min(...zs)-1e-7,maxZ=Math.max(...zs)+1e-7;
  const nearby=cuts.filter(v=>v.position[0]>=minX&&v.position[0]<=maxX&&v.position[2]>=minZ&&v.position[2]<=maxZ);
  if(!nearby.length){conformingOutside.push(...ids);continue;}
  const tri=ids.map(fromArray),poly=[];
  for(let e=0;e<3;e++){
   const a=tri[e],b=tri[(e+1)%3],d=b.position.map((x,k)=>x-a.position[k]),length=d.reduce((n,x)=>n+x*x,0),points=[];
   for(const v of nearby){
    if(v.position.some((x,k)=>x<Math.min(a.position[k],b.position[k])-1e-7||x>Math.max(a.position[k],b.position[k])+1e-7))continue;
    const t=v.position.reduce((n,x,k)=>n+(x-a.position[k])*d[k],0)/length;
    if(t<=1e-7||t>=1-1e-7||v.position.some((x,k)=>Math.abs(x-a.position[k]-t*d[k])>1e-7))continue;
    if(!points.some(p=>Math.abs(p.t-t)<1e-7))points.push({t,v:Object.fromEntries(Object.keys(sizes).map(k=>[k,a[k].map((x,j)=>x+(b[k][j]-x)*t)]))});
   }
   poly.push(a,...points.sort((a,b)=>a.t-b.t).map(p=>p.v));
  }
  if(poly.length===3){conformingOutside.push(...ids);continue;}
  const centre=Object.fromEntries(Object.keys(sizes).map(k=>[k,tri[0][k].map((_,j)=>tri.reduce((n,v)=>n+v[k][j],0)/3)]));
  for(let k=0;k<poly.length;k++)triangle(conformingOutside,centre,poly[k],poly[(k+1)%poly.length]);
 }
 const geometry=new THREE.BufferGeometry();for(const k of Object.keys(sizes))geometry.setAttribute(k,new THREE.Float32BufferAttribute(arrays[k],sizes[k]));
 geometry.setIndex([...conformingOutside,...core,...ring]);geometry.addGroup(0,conformingOutside.length,0);geometry.addGroup(conformingOutside.length,core.length,1);geometry.addGroup(conformingOutside.length+core.length,ring.length,0);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,report:{outsideTriangles:conformingOutside.length/3,nativeCoreTriangles:core.length/3,seamTriangles:ring.length/3,outerBoundaryVertices:outer.length,innerBoundaryVertices:inner.length,sourceOriginalUnmodified:true,sourceTrianglePatch:sourceRing,method:sourceRing?'bounded authored-triangle patch, original exterior, shared outer cut-point union':'exact clipped native core, original exterior, constrained boundary-matched ring',geometryBytes:Object.values(geometry.attributes).reduce((n,a)=>n+a.array.byteLength,geometry.index.array.byteLength)}};
}
