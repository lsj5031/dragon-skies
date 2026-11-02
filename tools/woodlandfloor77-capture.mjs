import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href))
 .replace("['whole','crown','ground']","['whole','ground']")
 .replace('for(const candidate of [false,true])','for(const version of [75,76,77])')
 .replace('async({view,candidate})','async({view,version})')
 .replace('candidate?{woodland72:true}:{woodland71:true}',"{['woodland'+version]:true}")
 .replace('b.count!==40','b.count!==200').replace('},{view,candidate});','},{view,version});')
 .replace("view+'-'+(candidate?'after72':'before71')","view+'-candidate'+version")
 .replace('if(!candidate)before=result.state;else','if(version===75)before=result.state;else')
 .replace('return {png,elapsedMs:','const gl=r.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info");return {renderer:{vendor:gl.getParameter(debug?.UNMASKED_VENDOR_WEBGL??gl.VENDOR),name:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)},png,elapsedMs:');
if(process.env.CORRECTED77)source=source.replace('[75,76,77]','[76,77]').replace('if(version===75)','if(version===76)');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
