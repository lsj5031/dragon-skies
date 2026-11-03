import {createServer} from 'vite';
import {createReadStream,statSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {isAbsolute} from 'node:path';
const file=process.argv[2],port=Number(process.argv[3]||5351);
if(!file||!isAbsolute(file))throw Error('Pass the absolute local diagnostic GLB path');
const size=statSync(file).size;
const subset=process.argv[4];
if(subset&&!isAbsolute(subset))throw Error('Subset path must be absolute');
const routes=new Map([['/__forestscene/pine-forest-scene.glb',file],...(subset?[['/__forestscene/authored-proxy-subset.glb',subset]]:[])]);
const renderSlice=process.argv[5];
const pineMask=process.argv[6];
const grove=process.argv[7];
const ground=process.argv[8];
if(ground){if(!isAbsolute(ground))throw Error('Ground material path must be absolute');routes.set('/__forestscene/ground-material.json',ground+'/ground-material.json');for(const entry of JSON.parse(readFileSync(ground+'/ground-material.json')).files){if(!/^[a-z0-9_-]+\.png$/.test(entry.file))throw Error('Invalid ground texture filename');routes.set('/__forestscene/ground/'+entry.file,ground+'/'+entry.file);}}
if(grove){if(!isAbsolute(grove))throw Error('Grove path must be absolute');routes.set('/__forestscene/authored-grove.glb',grove);routes.set('/__forestscene/grove-provenance.json',grove.replace(/authored-grove\.glb$/,'grove-provenance.json'));}
if(pineMask){if(!isAbsolute(pineMask))throw Error('Pine mask path must be absolute');routes.set('/__forestscene/pine-twig-translucency.png',pineMask);}
if(renderSlice){if(!isAbsolute(renderSlice))throw Error('Render slice path must be absolute');routes.set('/__forestscene/authored-render-slice.glb',renderSlice);routes.set('/__forestscene/render-slice-provenance.json',renderSlice.replace(/authored-render-slice\.glb$/,'render-slice-provenance.json'));}
function serve(req,res,next){
 const target=routes.get(req.url.split('?')[0]);if(!target)return next();
 if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end();}
 let bytes;try{bytes=statSync(target).size;}catch{res.statusCode=404;return res.end('Local diagnostic file absent');}
 res.setHeader('Content-Type',target.endsWith('.json')?'application/json':target.endsWith('.png')?'image/png':'model/gltf-binary');res.setHeader('Content-Length',bytes);res.setHeader('Cache-Control','no-store');
 if(req.method==='HEAD')return res.end();
 const stream=createReadStream(target);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
}
const server=await createServer({root:fileURLToPath(new URL('../',import.meta.url)),server:{host:'127.0.0.1',port,strictPort:true},plugins:[{name:'local-forest-derivative',configureServer(server){server.middlewares.use(serve);}}]});
await server.listen();console.log(JSON.stringify({port,file,size,url:`http://127.0.0.1:${port}/src/assettrial/forestscene-runtime.html`}));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await server.close();process.exit(0);});
