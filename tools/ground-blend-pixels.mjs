// Actual-game framebuffer regression, not a shader preview or proxy scene.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve(process.argv[2]); mkdirSync(out,{recursive:true});
const port=process.env.GROUND_PORT || '5231';
const asset=process.env.GROUND_ASSET || 'forest_floor';
const browser=await puppeteer.launch({
  executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:true,args:['--enable-gpu','--use-angle=metal','--mute-audio'],
});
try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&m.text().includes('THREE.WebGLProgram')) errors.push(m.text());});
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  await page.goto(`http://127.0.0.1:${port}/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author-material`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__ready',{timeout:90000,polling:100});
  const results=await page.evaluate(async asset=>{
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady;
    __setTime(4.5); __pause(true);
    __teleport(42,__ground(42,614)+12,614,Math.PI);
    __cam([13,29,632],[26,18.97741248135747,588]);
    const {renderer,scene,camera,THREE}=__three, terrain=__world.map.terrain;
    const {createGroundMaterialBlend}=await import('/src/world/ground-material-blend.js');
    const original=terrain.material, geometry=terrain.geometry;
    const attributes={...geometry.attributes}, groups=JSON.stringify(geometry.groups);
    const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const pixels=()=>{
      renderer.render(scene,camera);ctx.drawImage(renderer.domElement,0,0);
      return ctx.getImageData(0,0,1600,900).data;
    };
    const differences=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4) if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3]) n++;return n;};
    const before=pixels(), trial=createGroundMaterialBlend(terrain,asset);await trial.ready;
    const during=pixels(), changed=differences(before,during);
    const blendMaterial=terrain.material;
    const cacheKey=blendMaterial.customProgramCacheKey();
    const textures=Object.values(blendMaterial.userData.groundBlend).map(u=>u.value).filter(v=>v?.isTexture);
    const normalBefore=geometry.attributes.normal;
    trial.dispose(); trial.dispose();
    const restored=pixels(), restoredDifferences=differences(before,restored);
    const second=createGroundMaterialBlend(terrain,asset);await second.ready;
    const reloaded=pixels(), reloadDifferences=differences(during,reloaded);
    second.dispose();
    // A real game camera far outside the four 12m root zones must be unchanged.
    __cam([-445,39,410],[-490,9,350]);
    const outsideBefore=pixels(), outside=createGroundMaterialBlend(terrain,asset);await outside.ready;
    const outsideDuring=pixels(), outsideDifferences=differences(outsideBefore,outsideDuring);
    let outsideMaxChannelDelta=0;
    const outsideChangedSamples=[];
    for(let i=0;i<outsideBefore.length;i+=4) {
      const delta=Math.max(...[0,1,2,3].map(c=>Math.abs(outsideBefore[i+c]-outsideDuring[i+c])));
      outsideMaxChannelDelta=Math.max(outsideMaxChannelDelta,delta);
      if(delta && outsideChangedSamples.length<20) outsideChangedSamples.push({
        x:(i/4)%1600,y:Math.floor(i/4/1600),before:Array.from(outsideBefore.slice(i,i+4)),during:Array.from(outsideDuring.slice(i,i+4))
      });
    }
    outside.dispose();
    return {changed,restoredDifferences,reloadDifferences,outsideDifferences,outsideMaxChannelDelta,outsideChangedSamples,
      materialRestored:terrain.material===original,geometryIdentity:terrain.geometry===geometry,
      attributesIdentity:Object.entries(attributes).every(([k,v])=>geometry.attributes[k]===v),
      normalIdentity:geometry.attributes.normal===normalBefore,groupsUnchanged:JSON.stringify(geometry.groups)===groups,
      cacheKey,textureCount:textures.length,glError:renderer.getContext().getError(),
      programsRunnable:renderer.info.programs.every(p=>p.diagnostics?.runnable!==false)};
  },asset);
  writeFileSync(resolve(out,'report.json'),JSON.stringify({
    status:results.outsideDifferences===0?'PENDING':'FAIL',
    gate:'outside terrain must be pixel-exact (zero changed pixels), not relaxed',
    results,errors},null,2)+'\n');
  assert(results.changed>0,'actual ground pixels must change');
  assert.equal(results.restoredDifferences,0,'dispose restores original game framebuffer exactly');
  assert.equal(results.reloadDifferences,0,'reload reproduces exact candidate game framebuffer');
  assert.equal(results.outsideDifferences,0,'original terrain outside root zones stays pixel-exact');
  for(const key of ['materialRestored','geometryIdentity','attributesIdentity','normalIdentity','groupsUnchanged','programsRunnable']) assert(results[key],key);
  assert.equal(results.glError,0);assert.equal(results.textureCount,3);
  assert.deepEqual(errors,[]);
  writeFileSync(resolve(out,'report.json'),JSON.stringify({status:'PASS',results,errors},null,2)+'\n');
  console.log(JSON.stringify({status:'PASS',results}));
} finally {await browser.close();}
