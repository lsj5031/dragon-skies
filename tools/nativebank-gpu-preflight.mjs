/** Native headed Chrome gate. No SwiftShader/headless retry or lock override. */
// Run: node tools/nativebank-gpu-preflight.mjs ATTEMPT/B/FRESH_OUTPUT
// Requires ATTEMPT/browser-released. Exit2 means blocked, not a benchmark.
// Native-ready only validates prerequisites; it does not measure RAF costs.
import puppeteer from 'puppeteer-core';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync,appendFileSync,rmSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function parseConsoleState(registry){
 const state={locked:'unknown',onConsole:'unknown'};
 for(const [field,key] of [['locked','CGSSessionScreenIsLocked'],['onConsole','kCGSSessionOnConsoleKey']]){
  const match=registry.match(new RegExp('"'+key+'"\\s*=\\s*(Yes|No)'));
  if(match)state[field]=match[1]==='Yes';
 }
 return state;
}
export function classifyNativeRenderer(webgl){
 const renderer=webgl.unmaskedRenderer??'';
 if(/swiftshader|llvmpipe|softpipe|software|microsoft basic|lavapipe/i.test(renderer))return false;
 return webgl.available&&/ANGLE Metal Renderer:|NVIDIA|AMD Radeon|Intel.*(?:Graphics|Iris)|Apple (?:M\d|GPU)/i.test(renderer)?true:'unknown';
}
async function run(){
const out=resolve(process.argv[2]),release=resolve(out,'../../browser-released');
mkdirSync(out,{recursive:true});
const report={status:'pending',headless:false,viewport:[1600,900],nativeGPU:'unknown',lock:{locked:'unknown',onConsole:'unknown'},softwareFallback:false,measurementStarted:false};
let browser,profile;
const save=()=>writeFileSync(resolve(out,'preflight.json'),JSON.stringify(report,null,2));
try{
 if(!existsSync(release))throw Error('Parent browser release marker is absent: '+release);
 report.releaseMarker=release;
 try{
  const registry=execFileSync('/usr/sbin/ioreg',['-n','Root','-d','1'],{encoding:'utf8'});
  report.lock=parseConsoleState(registry);
 }catch(e){report.lock.error=e.message;}
 if(report.lock.locked===true)throw Error('Console explicitly locked; no override attempted');
 if(report.lock.onConsole===false)throw Error('Session explicitly off-console; no override attempted');
 profile=mkdtempSync(resolve(out,'chrome-'));
 const options={executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:false,userDataDir:profile,timeout:30000,
  ignoreDefaultArgs:['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],
  args:['--enable-gpu','--use-angle=metal','--window-size=1600,900']};
 report.options={...options,userDataDir:'isolated temporary profile'};save();
 browser=await puppeteer.launch(options);
 const child=browser.process();report.browserPID=child.pid;
 const event=e=>appendFileSync(resolve(out,'browser-processes.jsonl'),JSON.stringify({at:new Date().toISOString(),pid:child.pid,...e})+'\n');
 event({event:'launch'});child.once('exit',(code,signal)=>event({event:'exit',code,signal}));
 report.chrome=await browser.version();
 const cdp=await browser.target().createCDPSession();
 const gpu=await cdp.send('SystemInfo.getInfo');
 report.gpu={devices:gpu.gpu.devices,featureStatus:gpu.gpu.featureStatus,auxAttributes:gpu.gpu.auxAttributes};
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});await page.bringToFront();
 await page.setContent('<html><body style="margin:0"><canvas width="1600" height="900"></canvas></body></html>');
 report.webgl=await page.evaluate(()=>{
  const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
  if(!gl)return {available:false,focused:document.hasFocus(),visibility:document.visibilityState};
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  gl.clearColor(.08,.12,.16,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.finish();
  return {available:true,renderer:gl.getParameter(gl.RENDERER),vendor:gl.getParameter(gl.VENDOR),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,unmaskedVendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,version:gl.getParameter(gl.VERSION),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],focused:document.hasFocus(),visibility:document.visibilityState,contextLost:gl.isContextLost()};
 });
 await page.screenshot({path:resolve(out,'renderer-probe.png')});
 const renderer=report.webgl.unmaskedRenderer??'';
 report.nativeGPU=classifyNativeRenderer(report.webgl);
 if(report.nativeGPU!==true)throw Error('Native GPU unavailable or unverified; no performance fallback: '+(renderer||'no WebGL renderer'));
 if(report.webgl.visibility!=='visible'||!report.webgl.focused)throw Error('Headed native browser is not visible/focused');
 report.status='native-ready';
}catch(e){report.status='blocked';report.reason=e.message;process.exitCode=2;}
finally{
 if(browser)await browser.close().catch(e=>{report.closeError=e.message;process.exitCode=1;});
 if(profile)rmSync(profile,{recursive:true,force:true});
 report.profileRemoved=!profile||!existsSync(profile);save();
 console.log(JSON.stringify(report));
}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await run();
