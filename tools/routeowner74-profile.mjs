import {Session} from 'node:inspector/promises';
import {SourceMap} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {instrumentCollision} from './settleowner72-profile.mjs';

export function routeProfiler(out){
 const times={},session=new Session(),phases=[];
 const startStep=Number(process.env.ROUTE74_START??0);
 if(!Number.isInteger(startStep)||startStep<0||startStep>448)throw Error('Invalid bounded profile start');
 let active=false,sourceMap,current,windowStarted=0;
 session.connect();
 const save=()=>writeFileSync(resolve(out,'owners.json'),JSON.stringify({phases,
  scope:'Actual uninterrupted production graph from boot. Inclusive owners overlap. Bounded diagnostic, not route acceptance.'},null,2));
 return {
  instrument:source=>instrumentCollision(source,times),
  setBundle(text){
   const encoded=text.match(/sourceMappingURL=data:application\/json;base64,([^\s]+)/)?.[1];
   if(!encoded)throw Error('Source map required for original source-line attribution');
   sourceMap=new SourceMap(JSON.parse(Buffer.from(encoded,'base64').toString()));
  },
  async begin(phase){
   for(const k of Object.keys(times))delete times[k];
   current={phase,owners:times};phases.push(current);
  },
  beforeStep(phase,index){
   if(phase==='second-settle'&&index===startStep){
    current.prefixSteps=index;current.prefixOwners=structuredClone(times);
    for(const k of Object.keys(times))delete times[k];
    return (async()=>{
     await session.post('Profiler.enable');
     await session.post('Profiler.setSamplingInterval',{interval:1000});
     await session.post('Profiler.start');active=true;windowStarted=performance.now();
    })();
   }
  },
  stopAfter(phase,steps){return phase==='second-settle'&&steps>=startStep+32;},
  async end(row){
   current.owners=structuredClone(times);current.steps=row.completedSteps;
   current.elapsedMs=row.elapsedMs;current.status=row.status;
   if(active){
    current.windowElapsedMs=performance.now()-windowStarted;
    current.windowStartStep=startStep;current.windowSteps=row.completedSteps-startStep;
    const {profile}=await session.post('Profiler.stop');active=false;
    writeFileSync(resolve(out,'second-settle.cpuprofile'),JSON.stringify(profile));
    const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parents=new Map();
    for(const n of profile.nodes)for(const c of n.children??[])parents.set(c,n.id);
    const totals=new Map(),stacks=new Map();
    const frame=n=>{
     const f=n.callFrame;
     const mapped=f.url.includes('production-graph.mjs')?sourceMap.findEntry(f.lineNumber,f.columnNumber):null;
     return {function:f.functionName||'<anonymous>',source:mapped?.originalSource??f.url,
      line:(mapped?.originalLine??f.lineNumber)+1,column:(mapped?.originalColumn??f.columnNumber)+1};
    };
    for(let i=0;i<(profile.samples??[]).length;i++){
     const id=profile.samples[i],ms=(profile.timeDeltas?.[i]??1000)/1000;
     const f=frame(nodes.get(id)),key=JSON.stringify(f),r=totals.get(key)??{...f,selfMs:0,samples:0};
     r.selfMs+=ms;r.samples++;totals.set(key,r);
     const stack=[];let n=id;while(n!==undefined){stack.push(frame(nodes.get(n)));n=parents.get(n);}
     const sk=JSON.stringify(stack),s=stacks.get(sk)??{stack,ms:0,samples:0};s.ms+=ms;s.samples++;stacks.set(sk,s);
    }
    writeFileSync(resolve(out,'ranked-stacks.json'),JSON.stringify({
     elapsedUs:profile.endTime-profile.startTime,
     linePolicy:'Raw source-map lines refer to observationally transformed source. Use routeowner74-report.mjs for verified original lines.',
     self:[...totals.values()].sort((a,b)=>b.selfMs-a.selfMs),
     stacks:[...stacks.values()].sort((a,b)=>b.ms-a.ms)
    },null,2));
   }
   save();
  },
  close(){session.disconnect();}
 };
}
