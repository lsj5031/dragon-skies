import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const dir=new URL('../public/shoreground58/coast_land_rocks_03/',import.meta.url);
const json=JSON.parse(readFileSync(new URL('coast_land_rocks_03_1k.gltf',dir)));
const bin=readFileSync(new URL(json.buffers[0].uri,dir)),p=json.meshes[0].primitives[0];
const array=i=>{const a=json.accessors[i],v=json.bufferViews[a.bufferView],T=a.componentType===5126?Float32Array:Uint32Array;return new T(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));};
const pos=array(p.attributes.POSITION),index=array(p.indices),ids=new Uint32Array(pos.length/3),weld=new Map(),representatives=[],edges=new Map(),stride=2**20;
for(let i=0;i<ids.length;i++){const key=[pos[i*3],pos[i*3+1],pos[i*3+2]].map(v=>Math.round(v*1e5)).join(',');if(!weld.has(key)){weld.set(key,weld.size);representatives.push(i);}ids[i]=weld.get(key);}
for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){const a=ids[index[i+j]],b=ids[index[i+(j+1)%3]],key=Math.min(a,b)*stride+Math.max(a,b);edges.set(key,(edges.get(key)||0)+1);}
const boundary=new Set();for(const [key,count]of edges)if(count===1){boundary.add(representatives[Math.floor(key/stride)]);boundary.add(representatives[key%stride]);}
const report={source:'coast_land_rocks_03.bin',sha256:createHash('sha256').update(bin).digest('hex'),analysis:'Position-welded 1e-5 native boundary analysis only; source arrays unchanged',vertices:ids.length,triangles:index.length/3,rim:[...boundary].sort((a,b)=>a-b)};
if(!report.rim.length)throw Error('Native boundary required');
writeFileSync(new URL('RIM59.json',dir),JSON.stringify(report)+'\n');
console.log(JSON.stringify({...report,rim:report.rim.length}));
