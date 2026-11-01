// Pinned original 46-tooth animated-head and second-wall gates, transport only.
import { readFileSync } from 'node:fs';
let source = readFileSync(new URL('./contactcombined43-head.mjs',import.meta.url),'utf8')
  .replace("fileURLToPath(new URL('..',import.meta.url))",JSON.stringify(new URL('../',import.meta.url).pathname))
  .replace("import.meta.resolve('puppeteer-core')",JSON.stringify(import.meta.resolve('puppeteer-core')))
  .replaceAll("'5284'","'5286'");
// Install this workstream's owner on each actual actor, once. The adversarial
// head transform and second-wall responses remain the original strict tests.
source=source.replace("await import('data:text/javascript;base64,'+Buffer.from(source)",
  `source=source
    .replace("const { createCollision } = await import('/src/world/collision.js');",
      "const { createCollision } = await import('/src/world/collision.js'); const {installStanceFeedback}=await import('/src/assettrial/stancefeedback44-pose.js');")
    .replace("const f = d.flight;", "const f = d.flight; installStanceFeedback(d,new EventTarget()).setEnabled(true);")
    .replace("collision:c}),f=d.flight;", "collision:c}),f=d.flight; installStanceFeedback(d,new EventTarget()).setEnabled(true);")
    .replace("actor.repose(0);collision.beginStep(flight);",
      "installStanceFeedback(actor,new EventTarget()).setEnabled(true);actor.repose(0);collision.beginStep(flight);");
  await import('data:text/javascript;base64,'+Buffer.from(source)`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
