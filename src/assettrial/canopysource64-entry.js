const iframe=document.querySelector('#game'),status=document.querySelector('#status');
let trial,game;
let playing=false;
function pauseInspection(){
  playing=false;game.__pause(true);
  document.querySelector('#play').textContent='Play game';
}
const views={whole:[[49,28,626],[24,12,586]],ground:[[31,12,609],[23,8,588]],
  forest:[[38,19,608],[23,13,585]]};
function label(){
  status.textContent=trial?`${trial.state.status}, ${trial.state.triangles} triangles, ${trial.state.showing?'ON':'OFF'}${trial.state.error?' / '+trial.state.error:''}`:'OFF, no forest asset request';
  document.querySelector('#toggle').disabled=trial?.state.status!=='loaded';
  document.querySelector('#toggle').textContent=trial?.state.showing?'Hide forest':'Show forest';
}
function view(name=document.querySelector('#view').value){
  pauseInspection();
  document.querySelector('#view').value=name;game.__cam(...views[name]);label();
}
async function load(options={}){
  pauseInspection();
  trial?.dispose();
  const next=trial=(options.nativeBank?game.__createNativeBank:game.__createCanopy64)({scene:game.__three.scene,heightAt:game.__ground,
    canvas:game.__three.renderer.domElement,renderer:game.__three.renderer,camera:game.__three.camera,existingSceneShadows:game.__coastShadows,terrain:game.__world.map.terrain,
    forest:game.__world.map.group.getObjectByName('forest'),rocks:game.__world.map.coast?.group,world:game.__world,...options});
  label();await next.ready;label();return next.state;
}
function show(on){pauseInspection();trial?.show(on);game.__cam();label();}
function dispose(){trial?.dispose();if(game?.__pause){pauseInspection();game.__cam();}label();}
let bootTimer;
const bootStart=performance.now();
async function boot(){
  game=iframe.contentWindow;
  if(!game.__ready){
    if(performance.now()-bootStart<90000){bootTimer=setTimeout(boot,100);return;}
    status.textContent='Original game did not become ready within 90 seconds';return;
  }
  const script=game.document.createElement('script');
  script.type='module';script.src='/src/assettrial/canopysource64-game.js';
  await new Promise((resolve,reject)=>{
    script.onload=resolve;script.onerror=()=>reject(Error('Forest factory failed to load'));
    game.document.body.append(script);
  });
  game.__pause(true);
  // Only the isolated inspection entry uses existing dev hooks. No flight or
  // cinematic camera implementation is edited, nor advanced between A/B frames.
  game.__teleport(38,game.__ground(38,604)+10,604,Math.PI);
  view();document.querySelector('#load').disabled=false;
  document.querySelector('#woodland').disabled=false;
  document.querySelector('#coherence').disabled=false;
  document.querySelector('#depth').disabled=false;
  document.querySelector('#lod').disabled=false;
  document.querySelector('#vista').disabled=false;
  document.querySelector('#compact').disabled=false;
  document.querySelector('#edge').disabled=false;
  document.querySelector('#owner').disabled=false;
  document.querySelector('#patch').disabled=false;
  document.querySelector('#floor').disabled=false;
  document.querySelector('#pockets').disabled=false;
  document.querySelector('#variation').disabled=false;
  document.querySelector('#cull').disabled=false;
  document.querySelector('#floor79').disabled=false;
  document.querySelector('#contact80').disabled=false;
  document.querySelector('#roots81').disabled=false;
  document.querySelector('#author82').disabled=false;
  document.querySelector('#rooted83').disabled=false;
  document.querySelector('#coastal84').disabled=false;
  document.querySelector('#leaves85').disabled=false;
  document.querySelector('#solid86').disabled=false;
  document.querySelector('#asset87').disabled=false;
  document.querySelector('#grove88').disabled=false;
  document.querySelector('#transition89').disabled=false;
  document.querySelector('#boundary90').disabled=false;
  document.querySelector('#litter91').disabled=false;
  document.querySelector('#support92').disabled=false;
  document.querySelector('#leaves93').disabled=false;
  document.querySelector('#soil94').disabled=false;
  document.querySelector('#terrain95').disabled=false;
  document.querySelector('#ground96').disabled=false;
  document.querySelector('#understory97').disabled=false;
  document.querySelector('#masses98').disabled=false;
  document.querySelector('#groups99').disabled=false;
  document.querySelector('#cover100').disabled=false;
  document.querySelector('#understory101').disabled=false;
  document.querySelector('#areas102').disabled=false;
  document.querySelector('#contact103').disabled=false;
  document.querySelector('#material104').disabled=false;
  document.querySelector('#tile105').disabled=false;
  document.querySelector('#world106').disabled=false;
  document.querySelector('#rocks107').disabled=false;
  document.querySelector('#native-bank').disabled=false;
  document.querySelector('#native-grove').disabled=false;
  document.querySelector('#source85').disabled=false;
  document.querySelector('#play').disabled=false;
  window.__canopy64={load,show,view,dispose,game,get trial(){return trial;}};
}
boot().catch(error=>{status.textContent=error.message;});
document.querySelector('#load').onclick=()=>void load();
document.querySelector('#woodland').onclick=()=>void load({woodland66:true});
document.querySelector('#coherence').onclick=()=>void load({woodland67:true});
document.querySelector('#depth').onclick=()=>void load({woodland68:true});
document.querySelector('#lod').onclick=()=>void load({woodland69:true});
document.querySelector('#vista').onclick=()=>void load({woodland70:true});
document.querySelector('#compact').onclick=()=>void load({woodland71:true});
document.querySelector('#edge').onclick=()=>void load({woodland72:true});
document.querySelector('#owner').onclick=()=>void load({woodland73:true});
document.querySelector('#patch').onclick=()=>void load({woodland74:true});
document.querySelector('#floor').onclick=()=>void load({woodland75:true});
document.querySelector('#pockets').onclick=()=>void load({woodland76:true});
document.querySelector('#variation').onclick=()=>void load({woodland77:true});
document.querySelector('#cull').onclick=()=>void load({woodland78:true});
document.querySelector('#floor79').onclick=()=>void load({woodland79:true});
document.querySelector('#contact80').onclick=()=>void load({woodland80:true});
document.querySelector('#roots81').onclick=()=>void load({woodland81:true});
document.querySelector('#author82').onclick=()=>void load({woodland82:true});
document.querySelector('#rooted83').onclick=()=>void load({woodland83:true});
document.querySelector('#coastal84').onclick=()=>void load({woodland84:true});
document.querySelector('#leaves85').onclick=()=>void load({woodland85:true});
document.querySelector('#solid86').onclick=()=>void load({woodland86:true});
document.querySelector('#asset87').onclick=()=>void load({woodland87:true});
document.querySelector('#grove88').onclick=()=>void load({woodland88:true});
document.querySelector('#transition89').onclick=()=>void load({woodland89:true});
document.querySelector('#boundary90').onclick=()=>void load({woodland90:true});
document.querySelector('#litter91').onclick=()=>void load({woodland91:true});
document.querySelector('#support92').onclick=()=>void load({woodland92:true});
document.querySelector('#leaves93').onclick=()=>void load({woodland93:true});
document.querySelector('#soil94').onclick=()=>void load({woodland94:true});
document.querySelector('#terrain95').onclick=()=>void load({woodland95:true});
document.querySelector('#ground96').onclick=()=>void load({woodland96:true});
document.querySelector('#understory97').onclick=()=>void load({woodland97:true});
document.querySelector('#masses98').onclick=()=>void load({woodland98:true});
document.querySelector('#groups99').onclick=()=>void load({woodland99:true});
document.querySelector('#cover100').onclick=()=>void load({woodland100:true});
document.querySelector('#understory101').onclick=()=>void load({woodland101:true});
document.querySelector('#areas102').onclick=()=>void load({woodland102:true});
document.querySelector('#contact103').onclick=()=>void load({woodland103:true});
document.querySelector('#material104').onclick=()=>void load({woodland104:true});
document.querySelector('#tile105').onclick=()=>void load({woodland105:true});
document.querySelector('#world106').onclick=()=>void load({woodland106:true});
document.querySelector('#rocks107').onclick=()=>void load({woodland107:true});
document.querySelector('#native-bank').onclick=()=>void load({nativeBank:true});
document.querySelector('#native-grove').onclick=()=>void load({nativeBank:true,nativeGrove:true,nativeGroveShadows:true,timeoutMs:100000});
document.querySelector('#source85').onclick=()=>void load({woodland85:true,original85:true});
document.querySelector('#play').onclick=()=>{
  playing=!playing;
  if(playing)game.__resume();else game.__pause(true);
  document.querySelector('#play').textContent=playing?'Pause game':'Play game';
  if(playing)game.focus();
};
document.querySelector('#toggle').onclick=()=>show(!trial.state.showing);
document.querySelector('#view').onchange=()=>view();
document.querySelector('#dispose').onclick=dispose;
function teardown(){clearTimeout(bootTimer);dispose();}
addEventListener('pagehide',teardown,{once:true});
import.meta.hot?.dispose(teardown);
