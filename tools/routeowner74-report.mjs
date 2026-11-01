import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {SourceMap} from 'node:module';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]);
const bundle=readFileSync(resolve(out,'production-graph.mjs'),'utf8');
const payload=JSON.parse(Buffer.from(bundle.match(/sourceMappingURL=data:application\/json;base64,([^\s]+)/)[1],'base64'));
const map=new SourceMap(payload),profile=JSON.parse(readFileSync(resolve(out,'second-settle.cpuprofile')));
const receipt=JSON.parse(readFileSync(resolve(out,'adapter.json')));
const driver=readFileSync(resolve(root,'tools/covertraversal68-game.mjs'),'utf8').split('\n');
if(createHash('sha256').update(driver.join('\n')).digest('hex')!==receipt.driverSha256)
 throw Error('Original retained route driver changed since profile');
const originals=new Map(),transformed=new Map(payload.sources.map((s,i)=>[s,payload.sourcesContent[i].split('\n')]));
for(const [file,expected]of Object.entries(receipt.sourceHashes)){
 const text=readFileSync(resolve(root,file),'utf8');
 if(createHash('sha256').update(text).digest('hex')!==expected)throw Error('Source changed since profile: '+file);
 originals.set(file,text.split('\n'));
}
function matchLine(lines,text){
 const exact=[];for(let i=0;i<lines.length;i++)if(lines[i].trim()===text.trim())exact.push(i+1);
 if(exact.length===1)return {line:exact[0],attribution:'exact original line text'};
 const prefix=[];
 for(let i=0;i<lines.length;i++){
  const s=lines[i].trim();
  if(s.length>=12&&text.trim().startsWith(s))prefix.push(i+1);
 }
 if(prefix.length===1)return {line:prefix[0],attribution:'original line prefix, observational suffix inserted'};
 return null;
}
function frame(node){
 const f=node.callFrame,name=f.functionName||'<anonymous>';
 if(!f.url.includes('production-graph.mjs'))return {function:name,source:f.url,line:f.lineNumber+1,column:f.columnNumber+1};
 const m=map.findEntry(f.lineNumber,f.columnNumber);
 if(!m)return {function:name,source:f.url,line:f.lineNumber+1,attribution:'generated only'};
 const text=transformed.get(m.originalSource)?.[m.originalLine]??'';
 let source=m.originalSource,location=matchLine(originals.get(source)??[],text);
 if(!location){
  const fromDriver=matchLine(driver,text);
  if(fromDriver){source='tools/covertraversal68-game.mjs';location=fromDriver;}
 }
 return {function:name,source,line:location?.line??null,
  attribution:location?.attribution??'unresolved, use archived transformed source line',
  transformedLine:m.originalLine+1,transformedText:text.trim(),
  generatedLine:f.lineNumber+1,generatedColumn:f.columnNumber+1};
}
const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parents=new Map();
for(const n of profile.nodes)for(const id of n.children??[])parents.set(id,n.id);
const self=new Map(),stacks=new Map();
for(let i=0;i<(profile.samples??[]).length;i++){
 const ms=(profile.timeDeltas?.[i]??1000)/1000,stack=[];let id=profile.samples[i];
 while(id!==undefined){stack.push(frame(nodes.get(id)));id=parents.get(id);}
 const add=(map,key,initial)=>{const r=map.get(key)??initial;r.ms+=ms;r.samples++;map.set(key,r);};
 add(self,JSON.stringify(stack[0]),{...stack[0],ms:0,samples:0});
 add(stacks,JSON.stringify(stack),{stack,ms:0,samples:0});
}
const report={profileUs:profile.endTime-profile.startTime,counts:receipt.counts,
 sourceHashesVerified:true,linePolicy:'Match source-map transformed line to original source text/prefix. Never label an injected line as an original line.',
 self:[...self.values()].sort((a,b)=>b.ms-a.ms),stacks:[...stacks.values()].sort((a,b)=>b.ms-a.ms)};
writeFileSync(resolve(out,'source-ranked-stacks.json'),JSON.stringify(report,null,2));
console.log({out,self:report.self.slice(0,14)});
