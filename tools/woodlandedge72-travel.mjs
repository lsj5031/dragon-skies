import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandcoherence70-travel.mjs',import.meta.url),'utf8');
source=source.replaceAll('5345','5349')
 .replaceAll("'#vista'","'#edge'").replaceAll("'#lod'","'#compact'")
 .replaceAll('after70','after72').replaceAll('before69','before71')
 .replace("(vista?'70':'69')","(vista?'72':'71')")
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('await page.screenshot({path:file});',"writeFileSync(file,Buffer.from(state.png.split(',')[1],'base64'));delete state.png;")
 .replace('showing:h.trial.state.showing};});', 'showing:h.trial.state.showing,atlasOpen:g.__world.hud.atlasOpen,png:(g.__three.renderer.getContext().finish(),g.__three.renderer.domElement.toDataURL("image/png"))};});')
 .replace("last=Date.now();writeFileSync(resolve(out,'travel.json')","if(name==='04-atlas')assert(state.atlasOpen);last=Date.now();writeFileSync(resolve(out,'travel.json')");
// Existing time snapshot renders once. Read that render in the same JS turn;
// never stack a second render or a compositor screenshot behind it.
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
