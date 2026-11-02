import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandfloor75-placement.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland75','woodland76').replace('woodland74:true','woodland75:true')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('d.layers.length,2','d.layers.length,4').replace('two standard PBR layers','four rotated standard PBR layers')
 .replace('s.fernTriangles+448','s.fernTriangles+896')
 .replace('ordinaryPBR:m.isMeshStandardMaterial',
  'physicalScale:Math.abs(Math.hypot(a.uv.getX(1)-a.uv.getX(0),a.uv.getY(1)-a.uv.getY(0))*after.woodland76.layers[floors.indexOf(o)].tile-Math.hypot(p.getX(1)-p.getX(0),p.getZ(1)-p.getZ(0)))<1e-4,ordinaryPBR:m.isMeshStandardMaterial')
 .replace('l.uv1&&l.ordinaryPBR','l.uv1&&l.physicalScale&&l.ordinaryPBR')
 .replace("h.trial.show(true);const baselineMatrix=","h.trial.show(true);const coverage=()=>{let sum=0;h.trial.group.traverse(o=>{if(o.material?.alphaMap?.image?.data&&o.material.name.includes('woodland7')){const im=o.material.alphaMap.image;let a=0;for(let i=1;i<im.data.length;i+=4)a+=im.data[i]/255;sum+=a/(im.width*im.height);}});return sum*64*57;};const beforeCoverage=coverage();const baselineMatrix=")
 .replace('return {before,after,loadMs,matrixEqual,layers,roots,','return {before,after,loadMs,beforeCoverage,afterCoverage:coverage(),matrixEqual,layers,roots,')
 // Read the actual masks before disposal, not an emptied group afterward.
 .replace('h.trial.show(false);const hideExact=restored();h.trial.dispose();','const afterCoverage=coverage();h.trial.show(false);const hideExact=restored();h.trial.dispose();')
 .replace('afterCoverage:coverage(),','afterCoverage,')
 .replace("const d=report.data,s=d.after.woodland76;","const d=report.data,s=d.after.woodland76;assert(d.afterCoverage<d.beforeCoverage);assert.equal(d.before.woodland75.plants,s.plants);report.checks.push('actual textured mask area reduced from75; no increase in native understory count');");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
