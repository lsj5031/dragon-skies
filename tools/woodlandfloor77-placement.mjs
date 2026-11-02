import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandfloor75-placement.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland75','woodland77').replaceAll('woodland74:true','woodland76:true')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href))
 .replace('h.trial.show(true);const baselineMatrix=',"h.trial.show(true);const baselineFerns=before.woodland76.placements;const baselineMatrix=")
 .replace('return {before,after,loadMs,matrixEqual,layers,roots,','return {before,after,loadMs,baselineFerns,expectedFloorTriangles:triangles.size,matrixEqual,layers,roots,')
 .replace('ordinaryPBR:m.isMeshStandardMaterial','physicalScale:Math.abs(Math.hypot(a.uv.getX(1)-a.uv.getX(0),a.uv.getY(1)-a.uv.getY(0))*after.woodland77.layers[floors.indexOf(o)].tile-Math.hypot(p.getX(1)-p.getX(0),p.getZ(1)-p.getZ(0)))<1e-4,ordinaryPBR:m.isMeshStandardMaterial')
 .replace('l.uv1&&l.ordinaryPBR','l.uv1&&l.physicalScale&&l.ordinaryPBR')
 .replace('d.layers.length,2','d.layers.length,4').replace('l.triangles===224','l.triangles===d.expectedFloorTriangles')
 .replace('two standard PBR layers','four native-physical-scale standard PBR layers')
 .replace('s.fernTriangles+448','s.fernTriangles+4*d.expectedFloorTriangles')
 .replace('const d=report.data,s=d.after.woodland77;','const d=report.data,s=d.after.woodland77;assert.deepEqual(s.placements,d.baselineFerns);report.checks.push("exact76understory positions/yaws/scales retained, no plant increase");');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
