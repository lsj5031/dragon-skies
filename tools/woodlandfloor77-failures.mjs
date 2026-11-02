import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandlod69-native-failures.mjs',import.meta.url),'utf8');
source=source.replaceAll('5343','5349').replaceAll('woodland69:true','woodland77:true')
 .replaceAll('/woodlandlod69/fir_b_author_lod2.glb','/ground-trial/grass_path_2/grass_path_2_diff_1k.jpg')
 .replaceAll("u.includes('/woodlandlod69/')","u.includes('/ground-trial/grass_path_2/')")
 .replaceAll('native LOD2','77floor source')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
