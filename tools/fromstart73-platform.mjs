// CPU presentation platform only. Gameplay factories/updates are not replaced.
import {readFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
export function installPlatform(root,receipt){
 const unsupported=receipt.unsupportedPresentation??={},count=name=>{
  unsupported[name]=(unsupported[name]??0)+1;
 };
 let seed=73;
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 class Target{
  listeners=new Map();
  addEventListener(k,f){const a=this.listeners.get(k)??[];a.push(f);this.listeners.set(k,a);}
  removeEventListener(k,f){this.listeners.set(k,(this.listeners.get(k)??[]).filter(v=>v!==f));}
  dispatchEvent(e){for(const f of [...(this.listeners.get(e.type)??[])])f.call(this,e);return true;}
 }
 const elements=new Map();
 const drawing=['clearRect','fillRect','strokeRect','beginPath','closePath','moveTo','lineTo',
  'arc','ellipse','fill','stroke','fillText','strokeText','save','restore','translate','rotate',
  'scale','setTransform','resetTransform','rect','clip','quadraticCurveTo','bezierCurveTo','drawImage'];
 class Element extends Target{
  constructor(tag='div'){
   super();this.tagName=tag.toUpperCase();this.style={};this.dataset={};this.children=[];
   this.width=300;this.height=150;this.clientWidth=1600;this.clientHeight=900;
   this.ownerDocument=document;this.isConnected=true;
   const classes=new Set();this.classList={add:(...a)=>a.forEach(x=>classes.add(x)),
    remove:(...a)=>a.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),
    toggle:(x,v)=>{v??=!classes.has(x);v?classes.add(x):classes.delete(x);return v;}};
  }
  set id(v){this._id=v;elements.set(v,this);}get id(){return this._id;}
  set innerHTML(v){
   this._html=v;
   for(const m of v.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){
    const e=new Element(m[1]);e.id=m[2];this.append(e);
    for(const a of ['width','height']){const n=m[0].match(new RegExp(a+'="(\\d+)"'));if(n)e[a]=Number(n[1]);}
   }
  }get innerHTML(){return this._html??'';}
  append(...es){for(const e of es){this.children.push(e);e.parentNode=this;}}
  appendChild(e){this.append(e);return e;}
  remove(){this.parentNode?.children.splice(this.parentNode.children.indexOf(this),1);}
  setAttribute(k,v){this[k]=v;}getAttribute(k){return this[k]??null;}
  querySelector(s){return s.startsWith('#')?elements.get(s.slice(1)):this.children.find(e=>e.tagName===s.toUpperCase())??null;}
  querySelectorAll(s){return this.children.filter(e=>s.includes('button')&&e.tagName==='BUTTON');}
  closest(s){return s.split(',').some(t=>t.trim().toUpperCase()===this.tagName)?this:null;}
  focus(){document.activeElement=this;}
  getRootNode(){return document;}
  getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight};}
  setPointerCapture(){}releasePointerCapture(){}
  getContext(kind){
   if(kind!=='2d')throw Error('Unsupported presentation owner: '+kind);
   if(this.context)return this.context;
   const c={canvas:this,createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    getImageData:(x,y,w,h)=>{count('Canvas2D pixel rasterization');return c.createImageData(w,h);},
    putImageData:image=>{this.imageData=image;},measureText:s=>({width:s.length*8}),
    createRadialGradient:()=>({addColorStop(){count('Canvas2D gradient rasterization');}}),
    createLinearGradient:()=>({addColorStop(){count('Canvas2D gradient rasterization');}})};
   for(const name of drawing)c[name]=()=>count('Canvas2D.'+name);
   return this.context=c;
  }
 }
 const document=new Target();globalThis.document=document;
 document.createElement=tag=>new Element(tag);
 document.createElementNS=(ns,tag)=>new Element(tag);
 document.getElementById=id=>{if(!elements.has(id)){const e=new Element(id==='scene'?'canvas':'div');e.id=id;}return elements.get(id);};
 document.querySelector=s=>s.startsWith('#')?document.getElementById(s.slice(1)):null;
 document.head=new Element('head');document.body=new Element('body');
 document.documentElement=new Element('html');document.hidden=false;document.visibilityState='visible';
 const window=new Target();globalThis.window=window;globalThis.self=globalThis;
 globalThis.addEventListener=window.addEventListener.bind(window);
 globalThis.removeEventListener=window.removeEventListener.bind(window);
 globalThis.dispatchEvent=window.dispatchEvent.bind(window);
 globalThis.location={search:'?q=high',href:'http://adapter.local/?q=high',origin:'http://adapter.local'};
 Object.assign(globalThis,{innerWidth:1600,innerHeight:900,devicePixelRatio:1,
  requestAnimationFrame:f=>{receipt.rafScheduled=(receipt.rafScheduled??0)+1;return 1;},
  cancelAnimationFrame:()=>{},getComputedStyle:()=>({touchAction:'none'}),
  ProgressEvent:class extends Event{constructor(type,values={}){super(type);Object.assign(this,values);}}});
 const nativeFetch=globalThis.fetch;
 globalThis.fetch=async(input,options)=>{
  const u=typeof input==='string'?input:input.url??String(input);
  if(u.startsWith('blob:')||u.startsWith('data:'))return nativeFetch(input,options);
  let file=u.startsWith('file:')?fileURLToPath(u):resolve(root,
   new URL(u,location.href).pathname.replace(/^\//,''));
  if(!u.startsWith('file:')&&!new URL(u,location.href).pathname.startsWith('/src/'))
   file=resolve(root,'public',new URL(u,location.href).pathname.replace(/^\//,''));
  if(relative(root,file).startsWith('..'))throw Error('Asset outside assigned worktree: '+file);
  const data=await readFile(file);receipt.assetReads=(receipt.assetReads??0)+1;
  return new Response(data,{status:200});
 };
 globalThis.createImageBitmap=async blob=>{
  count('ImageBitmap pixel decoding');
  const b=new Uint8Array(await blob.arrayBuffer());let width=1,height=1;
  for(let i=2;i+8<b.length;){
   if(b[i]!==255){i++;continue;}const marker=b[i+1],len=(b[i+2]<<8)|b[i+3];
   if([192,193,194].includes(marker)){height=(b[i+5]<<8)|b[i+6];width=(b[i+7]<<8)|b[i+8];break;}
   i+=2+Math.max(2,len);
  }
  return {width,height,close(){}};
 };
 class Image extends Element{
  constructor(){super('img');}
  set src(url){this._src=url;queueMicrotask(async()=>{
   try{const r=await fetch(url);const image=await createImageBitmap(await r.blob());
    this.width=image.width;this.height=image.height;this.dispatchEvent({type:'load'});this.onload?.();}
   catch(error){this.dispatchEvent({type:'error',error});this.onerror?.(error);}
  });}get src(){return this._src;}
 }
 globalThis.Image=Image;
 const originalCreate=document.createElement;
 document.createElement=tag=>tag==='img'?new Image():originalCreate(tag);
 document.createElementNS=(ns,tag)=>document.createElement(tag);
 globalThis.__cpuRenderer=class{
  constructor({canvas}){this.domElement=canvas;this.info={render:{calls:0},memory:{}};}
  setPixelRatio(){}setSize(){}setClearColor(){}
  compile(){count('WebGL shader compilation');}
  render(){count('WebGL render/onBeforeRender environment');this.info.render.calls++;}
 };
 return {key:(key,down=true)=>window.dispatchEvent({type:down?'keydown':'keyup',key,
  repeat:false,isTrusted:false,target:document.body,preventDefault(){}}),
  randomState:()=>seed};
}
