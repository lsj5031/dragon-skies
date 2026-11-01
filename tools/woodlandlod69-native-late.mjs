// Original actual model-decode assertions, intercept the second (native LOD2)
// parse rather than the foreground LOD1. All cleanup assertions unchanged.
import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./canopysource64-late-decode.mjs',import.meta.url),'utf8');
const start=source.indexOf('      const moduleURL='),end=source.indexOf('      const proto=',start);
source=source.slice(0,start)+'      const GLTFLoader=g.__canopy64GLTFLoader;\n'+source.slice(end);
source=source.replaceAll('5333','5343')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href))
 .replace('const counts=[];','const counts=[];let calls=0;')
 .replace('result.scene.traverse(o=>{','if(++calls!==2)return result;\n        result.scene.traverse(o=>{')
 .replace('const pending=h.load();','const pending=h.load({woodland69:true});');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
