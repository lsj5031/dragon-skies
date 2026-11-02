import {readFileSync} from 'node:fs';
let adapter=readFileSync(new URL('./woodland101-lifecycle.mjs',import.meta.url),'utf8');
// Resolve executable URL expressions, not the earlier quoted replacement keys.
for(const [expression,value] of [
 ["new URL('./woodland100-lifecycle.mjs',import.meta.url)",new URL('./woodland100-lifecycle.mjs',import.meta.url).pathname],
 ["new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname",new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname],
 ["new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",new URL('./woodlanddepth71-browser.mjs',import.meta.url).href]
]){
 const i=adapter.lastIndexOf(expression);if(i<0)throw Error('Missing lifecycle adapter URL');
 adapter=adapter.slice(0,i)+JSON.stringify(value)+adapter.slice(i+expression.length);
}
adapter=adapter.replaceAll('woodland101','woodland102')
 .replaceAll('woodland102-connected-low-cover','woodland102-area-low-cover')
 .replace(".replaceAll('woodland99:true','woodland100:true')",".replaceAll('woodland99:true','woodland101:true')")
 .replaceAll('woodland(?:100|101)-','woodland(?:101|102)-')
 .replaceAll('if(s.woodland100||s.woodland99||s.woodland98||s.woodland97)','if(s.woodland101||s.woodland100||s.woodland99||s.woodland98||s.woodland97)')
 .replaceAll('q.masses.plants>17','q.masses.plants>13')
 .replaceAll('q.addedTriangles>2037781','q.addedTriangles>1334252')
 .replaceAll('q.alphaTriangles>1350000','q.alphaTriangles>1009452')
 .replaceAll('q.triangleDeltaFrom100','q.triangleDeltaFrom101')
 .replaceAll('whole-final101.png','whole-final102.png');
await import('data:text/javascript;base64,'+Buffer.from(adapter).toString('base64'));
