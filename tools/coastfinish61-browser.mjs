export {launch} from './atrium36-browser.mjs';
// No release prewarm. Keep the original application deadlines and readiness.
export async function open(browser,path){
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if(r.url().includes('/@vite/client'))return void r.respond({status:200,
      contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    void r.continue();
  });
  await page.goto('http://127.0.0.1:5325'+path,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__ready',{polling:100,timeout:90000});
  await page.evaluate(async()=>{__pause(true);await __world.collision.assetsReady;});
  return page;
}
