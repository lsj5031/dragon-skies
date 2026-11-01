const iframe=document.querySelector('#game'),status=document.querySelector('#status');
let trial,game;
const views={whole:[[49,28,626],[24,12,586]],ground:[[31,12,609],[23,8,588]],
  forest:[[38,19,608],[23,13,585]]};
function label(){
  status.textContent=trial?`${trial.state.status}, ${trial.state.triangles} triangles, ${trial.state.showing?'ON':'OFF'}${trial.state.error?' / '+trial.state.error:''}`:'OFF, no forest asset request';
  document.querySelector('#toggle').disabled=trial?.state.status!=='loaded';
  document.querySelector('#toggle').textContent=trial?.state.showing?'Hide forest':'Show forest';
}
function view(name=document.querySelector('#view').value){
  document.querySelector('#view').value=name;game.__cam(...views[name]);label();
}
async function load(options={}){
  trial?.dispose();
  const next=trial=game.__createCanopy64({scene:game.__three.scene,heightAt:game.__ground,
    canvas:game.__three.renderer.domElement,...options});
  label();await next.ready;label();return next.state;
}
function show(on){trial?.show(on);game.__cam();label();}
function dispose(){trial?.dispose();game?.__cam();label();}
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
  window.__canopy64={load,show,view,dispose,game,get trial(){return trial;}};
}
boot().catch(error=>{status.textContent=error.message;});
document.querySelector('#load').onclick=()=>void load();
document.querySelector('#toggle').onclick=()=>show(!trial.state.showing);
document.querySelector('#view').onchange=()=>view();
document.querySelector('#dispose').onclick=dispose;
function teardown(){clearTimeout(bootTimer);dispose();}
addEventListener('pagehide',teardown,{once:true});
import.meta.hot?.dispose(teardown);
