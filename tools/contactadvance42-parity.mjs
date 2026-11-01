import { readFileSync } from 'node:fs';
const self=new URL('./posetransaction41-parity.mjs',import.meta.url);
let source=readFileSync(self,'utf8')
  .replaceAll('09277dec6efbb17fe8a1246543910eb37b0e649c','ac13dace6b34cbe1157c80a64779ff6886b6913a')
  .replace(/from '(\.\.\/src\/[^']+)'/g,(_,p)=>`from ${JSON.stringify(new URL(p,self).href)}`)
  .replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replaceAll("JSON.stringify(import.meta.resolve('three'))",
    `JSON.stringify(${JSON.stringify(import.meta.resolve('three'))})`)
  .replace("const root = new URL('..', import.meta.url).pathname;",
    `const root=${JSON.stringify(new URL('..',self).pathname)};`)
  .replace("readFileSync(new URL('./contact9-bounds-regression.mjs', import.meta.url), 'utf8')",
    `readFileSync(${JSON.stringify(new URL('./contact9-bounds-regression.mjs',self).pathname)}, 'utf8')`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
