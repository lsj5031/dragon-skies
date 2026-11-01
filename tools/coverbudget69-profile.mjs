import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
const target=new URL('./atrium36-browser.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 if(url!==target)return nextLoad(url,context);
 let source=readFileSync(new URL('./atrium36-browser.mjs',import.meta.url),'utf8')
  .replace('{appendFileSync}', '{appendFileSync,readFileSync}');
 const start=source.indexOf("    if (process.env.COLLISION_COUNTS &&");
 const end=source.indexOf("    if (r.url().includes('/@vite/client'))",start);
 source=source.slice(0,start)+`
    if (new URL(r.url()).pathname === '/src/world/collision.js') {
      let body=process.env.BUDGET_SOURCE?
        readFileSync(process.env.BUDGET_SOURCE,'utf8').replace("from 'three'", "from '/node_modules/three/build/three.module.js'"):
        await (await fetch(r.url())).text();
      for(const name of ['coverHierarchy','projectPosedBody','protectObject','beginPose']) {
        const pattern=new RegExp('(  const '+name+' = (?:\\\\([^\\\\n]*\\\\)|\\\\w+) => \\\\{)');
        body=body.replace(pattern, '$1 const __clock=performance.now();'+
          (name==='protectObject'?'const __owner=pendingPoses.has(f)?"proposal":"accepted-or-rollback";':'')+'try {');
        const begin=body.indexOf('  const '+name+' = ');
        const stop=body.indexOf('\\n  };',begin);
        body=body.slice(0,stop)+
          '\\n    } finally { '+
          (name==='protectObject'?'globalThis.__budgetRecord("protect-"+__owner,performance.now()-__clock);':'')+
          'globalThis.__budgetRecord("'+name+'"'+
          (name==='coverHierarchy'?' + (posed?"-proposal":"-accepted")':'')+
          ',performance.now()-__clock); }'+body.slice(stop);
      }
      body=body.replace('    group.traverseVisible(o => {',
        '    const __build=performance.now();\\n    group.traverseVisible(o => {');
      body=body.replace('    const built = performance.now();',
        '    globalThis.__budgetRecord("refit-and-world-publication",performance.now()-__build);\\n    const built = performance.now();');
      body=body.replace('    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();',
        '    const __solve=performance.now();\\n    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();');
      body=body.replace('    const transaction = pendingPoses.get(f);',
        '    globalThis.__budgetRecord("posed-solving-including-terrain",performance.now()-__solve);\\n    const transaction = pendingPoses.get(f);');
      body=body.replace('      transaction.rollback();',
        '      {const t=performance.now();transaction.rollback();globalThis.__budgetRecord("rollback-restore",performance.now()-t);}');
      body=body.replace('      const fallback = protectObject(group, f);',
        '      const __fallback=performance.now();\\n      const fallback = protectObject(group, f);\\n      globalThis.__budgetRecord("recursive-rollback",performance.now()-__fallback);');
      body=body.replace(/          for \\(const patch of cached.patches\\) refitPatch[^\\n]+/,
        line=>'          {const __refit=performance.now();\\n'+line+'\\n          globalThis.__budgetRecord("patch-refit",performance.now()-__refit);}');
      body=body.replace('    for (let i=0;i<coverCount;i++) {\\n      const s=worldCover[i];\\n      s.saved.set',
        '    const __publish=performance.now();\\n    for (let i=0;i<coverCount;i++) {\\n      const s=worldCover[i];\\n      s.saved.set');
      body=body.replace('    if (pushes) {\\n      f.targetAlt',
        '    globalThis.__budgetRecord("accepted-publication-including-tree",performance.now()-__publish);\\n    if (pushes) {\\n      f.targetAlt');
      body='globalThis.__budgetRecord=(name,ms)=>{const phase=globalThis.__s52?.phase??"setup";const all=globalThis.__budgetTimes??={};const row=all[phase]??={};const v=row[name]??={calls:0,ms:0};v.calls++;v.ms+=ms;if(name==="protectObject"&&v.calls%32===0)console.log("COLLISION_COUNTS "+JSON.stringify({phase,times:all,at:performance.now()}));};\\n'+body;
      return void r.respond({status:200,contentType:'application/javascript',body});
    }
`+source.slice(end);
 source=source.replace('  return puppeteer.launch(', '  const browser=await puppeteer.launch(');
 const launchEnd=source.indexOf('\n}\nexport async function open');
 source=source.slice(0,launchEnd)+`
  if(process.env.BUDGET_WINDOW_MS)setTimeout(()=>void browser.close(),Number(process.env.BUDGET_WINDOW_MS)).unref();
  return browser;`+source.slice(launchEnd);
 return {format:'module',shortCircuit:true,source};
}});
