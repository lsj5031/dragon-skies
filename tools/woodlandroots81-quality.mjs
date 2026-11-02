import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve(process.argv[2]),d=JSON.parse(readFileSync(resolve(out,'placement81/placement.json'))).data;
const stats=d.stats,report={pass:stats.every(s=>s.opposedFaces===0),gate:'no acquired lower-root face normal reverses more than90degrees relative to source',
 opposedFaceNormals:stats.reduce((n,s)=>n+s.opposedFaces,0),affectedActors:stats.filter(s=>s.opposedFaces).length,
 maximumEdgeStretch:Math.max(...stats.map(s=>s.maxStretch)),minimumEdgeStretch:Math.min(...stats.map(s=>s.minStretch)),
 ownedRootAttributeAndIndexBytes:d.ownedAttributeBytes,
 note:'Opposed normals are a conservative distortion rejection, not a proof of inverted volume. Support/UV/flare checks alone do not establish geometric or visual quality.'};
writeFileSync(resolve(out,'quality81.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.pass)process.exitCode=1;
