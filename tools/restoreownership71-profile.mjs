// Diagnostic-only owner timing and necessary-condition transaction token.
// Never installs a runtime bypass. Proposal partitions persist on rollback.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';

export function instrumentCollision(body) {
 const replace=(from,to)=>{
  if(!body.includes(from))throw Error('Missing owner boundary '+from);
  body=body.replace(from,to);
 };
 replace('  const worldCover = [];', `  const worldCover = [];
  const __tokens = new WeakMap();
  const __same = (a,b) => a.length===b.length && a.every((v,i)=>Object.is(v,b[i]));
  const __context = (group,f,history,support) => {
    const geometry=[], matrices=[], topology=[], refitState=[], predecessors=[];
    group.traverseVisible(o=>{
      if(!o.isMesh || !o.geometry?.attributes.position)return;
      const g=o.geometry,p=g.attributes.position,idx=g.index;
      geometry.push(o,g,p,p.array,p.itemSize,p.count,p.normalized);
      for(const v of p.array)geometry.push(v);
      geometry.push(idx,idx?.array,idx?.itemSize,idx?.count,idx?.normalized);
      for(const v of idx?.array??[])geometry.push(v);
      matrices.push(o,o.name,o.visible,...o.matrixWorld.elements);
      const cached= /^footclaw\\d/.test(o.name)?tightContactCache.get(g):posedCoverCache.get(g);
      const stack=[...(cached?.patches??cached?.nodes??[])].filter(Boolean),seen=new Set();
      topology.push(o);
      for(const s of cached?.spheres??[])topology.push(s);
      while(stack.length){
        const n=stack.pop();if(seen.has(n))continue;seen.add(n);
        topology.push(n,n.parent,n.start,n.end,n.edge,...(n.children??[]),n.tight,
          ...(n.tightLeaves??[]));
        refitState.push(n,n.center?.x,n.center?.y,n.center?.z,n.r,...(n.triangle?.flat()??[]));
        if(n.children)stack.push(...n.children);if(n.tight)stack.push(n.tight);
      }
    });
    for(const s of history?.covers??[]){
      const old=s.saved?.get(s.source);
      predecessors.push(s,s.source,s.saved,old,old?.center.x,old?.center.y,old?.center.z,old?.r);
    }
    return {geometry,matrices,topology,refitState,predecessors,
      identity:[group,f,history,history?.covers,history?.arrivalRevision,f.arrivalRevision,
        f.finiteSupportLanding,f.perched],
      world:[ground,cells,fineCells,scanCells,triCount,componentCount],
      root:[f.position.x,f.position.y,f.position.z],
      support:[exactSupports.get(f),support,support?.normal.x,support?.normal.y,
        support?.normal.z,support?.constant]};
  };
  const __probe = (group,f,history,support) => {
    const start=performance.now(),saved=__tokens.get(f),now=__context(group,f,history,support);
    const reasons=saved?Object.keys(now).filter(k=>!__same(now[k],saved[k])):['no-token'];
    const all=globalThis.__restoreTokens??={probes:0,eligible:0,reasons:{},ms:0};
    all.probes++;all.eligible+=Number(!reasons.length);all.ms+=performance.now()-start;
    for(const reason of reasons)all.reasons[reason]=(all.reasons[reason]??0)+1;
  };`);
 replace('    let limbMinimum = Infinity;', `    let limbMinimum = Infinity;
    if(restored && geometricCoverRefinement && posedBodies.has(f))__probe(group,f,history,support);
    const __meshClock=performance.now();`);
 replace('    const built = performance.now();', `    const built = performance.now();
    globalThis.__restoreRecord("mesh-refit-and-world-publication:"+__owner,built-__meshClock);`);
 replace('    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();',
  '    globalThis.__restoreRecord("proposal-hierarchy:"+__owner,performance.now()-built);\n    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();');
 replace('    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;',
  '    const __sweepClock=performance.now();\n    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;');
 replace('    const transaction = pendingPoses.get(f);',
  '    globalThis.__restoreRecord("complete-final-sweep:"+__owner,performance.now()-__sweepClock);\n    const transaction = pendingPoses.get(f);');
 replace('    f.position.add(offset);\n    if (f.state) f.state.altitude = f.position.y;',
  '    const __publishClock=performance.now();\n    f.position.add(offset);\n    if (f.state) f.state.altitude = f.position.y;');
 replace('    if (pushes) {\n      f.targetAlt', `    globalThis.__restoreRecord("accepted-publication:"+__owner,performance.now()-__publishClock);
    if(geometricCoverRefinement && posedBodies.has(f)){
      const clock=performance.now();__tokens.set(f,__context(group,f,history,support));
      globalThis.__restoreRecord("diagnostic-token-capture",performance.now()-clock);
    }
    if (pushes) {
      f.targetAlt`);
 for(const name of ['projectPosedBody','protectObject']){
  const pattern=new RegExp('(  const '+name+' = \\([^\\n]*\\) => \\{)');
  if(!pattern.test(body))throw Error('Missing diagnostic owner '+name);
  body=body.replace(pattern,'$1 const __clock=performance.now();'+
   (name==='protectObject'?'const __owner=restored?"restored":pendingPoses.has(f)?"proposal":"accepted";':'')+'try {');
  const begin=body.indexOf('  const '+name+' = '),stop=body.indexOf('\n  };',begin);
  body=body.slice(0,stop)+'\n    } finally { globalThis.__restoreRecord("'+name+'"'+
   (name==='protectObject'?'+":"+__owner':'')+',performance.now()-__clock); }'+body.slice(stop);
 }
 return `globalThis.__restoreRecord=(name,ms)=>{
   const phase=globalThis.__s52?.phase??"fixture",all=globalThis.__restoreTimes??={};
   const row=all[phase]??={},v=row[name]??={calls:0,ms:0};v.calls++;v.ms+=ms;
   if(name==="protectObject:proposal"&&v.calls%16===0)
     console.log("COLLISION_COUNTS "+JSON.stringify({phase,times:all,tokens:globalThis.__restoreTokens,at:performance.now()}));
 };\n`+body;
}

const target=new URL('./atrium36-browser.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 if(url!==target)return nextLoad(url,context);
 let source=readFileSync(new URL('./atrium36-browser.mjs',import.meta.url),'utf8');
 source="import {instrumentCollision} from './restoreownership71-profile.mjs';\n"+source;
 const start=source.indexOf('    if (process.env.COLLISION_COUNTS &&');
 const end=source.indexOf("    if (r.url().includes('/@vite/client'))",start);
 source=source.slice(0,start)+`
    if(new URL(r.url()).pathname==='/src/world/collision.js'){
      const body=instrumentCollision(await (await fetch(r.url())).text());
      return void r.respond({status:200,contentType:'application/javascript',body});
    }
 `+source.slice(end);
 return {format:'module',shortCircuit:true,source};
}});
