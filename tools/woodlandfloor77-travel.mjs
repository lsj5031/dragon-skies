import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const baseline='/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1408/B/travel-corrected/travel.json';
let source=readFileSync(new URL('./woodlandcoherence70-travel.mjs',import.meta.url),'utf8');
source=source.replaceAll('5345','5349').replace('for(const vista of [false,true])','for(const vista of [true])')
 .replaceAll("'#vista'","'#variation'").replaceAll("'#lod'","'#pockets'")
 .replaceAll('after70','after77').replaceAll('before69','before76').replace("(vista?'70':'69')","(vista?'77':'76')")
 .replace("'./atrium36-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href))
 .replace('await page.screenshot({path:file});',"writeFileSync(file,Buffer.from(state.png.split(',')[1],'base64'));delete state.png;")
 .replace('showing:h.trial.state.showing};});','showing:h.trial.state.showing,atlasOpen:g.__world.hud.atlasOpen,png:(g.__three.renderer.getContext().finish(),g.__three.renderer.domElement.toDataURL("image/png"))};});')
 .replace("last=Date.now();writeFileSync(resolve(out,'travel.json')","if(name==='04-atlas')assert(state.atlasOpen);last=Date.now();writeFileSync(resolve(out,'travel.json')")
 .replace('const before=report.captures.filter(c=>!c.vista),after=report.captures.filter(c=>c.vista);',
 `report.reusedBaseline=${JSON.stringify(baseline)};const prior=JSON.parse(readFileSync(report.reusedBaseline));assert(prior.pass);const before=prior.captures.filter(c=>c.vista),after=report.captures.filter(c=>c.vista);`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
