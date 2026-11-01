import {serialize} from 'node:v8';
import {writeFileSync} from 'node:fs';
// Preserve cycles, typed-array bytes and shared source identity. Functions are
// owner references, NOT restorable closures; never advertise this as a restart.
export function writeBoundary(path,roots){
 const seen=new Map(),functions=new Set();
 function copy(v){
  if(typeof v==='function'){
   functions.add(v.name||'<anonymous>');
   if(!seen.has(v))seen.set(v,{$function:v.name});
   return seen.get(v);
  }
  if(v===null||typeof v!=='object')return v;
  if(seen.has(v))return seen.get(v);
  if(ArrayBuffer.isView(v)||v instanceof ArrayBuffer)return v;
  if(v instanceof Promise||v instanceof WeakMap||v instanceof WeakSet){
   const out={$unsupported:v instanceof Promise?'Promise continuation':v.constructor.name};
   seen.set(v,out);return out;
  }
  const out=Array.isArray(v)?[]:v instanceof Map?new Map():v instanceof Set?new Set():{$class:v.constructor?.name};
  seen.set(v,out);
  if(v instanceof Map){for(const [k,x]of v)out.set(copy(k),copy(x));}
  else if(v instanceof Set){for(const x of v)out.add(copy(x));}
  else for(const [k,x]of Object.entries(v))out[k]=copy(x);
  return out;
 }
 const data=serialize(copy(roots));writeFileSync(path,data);
 return {bytes:data.length,objects:seen.size,functionOwners:[...functions].sort(),
  resumable:false,unsupported:'Executable closure environments, Promise continuations and unexposed WeakMap/WeakSet entries'};
}
