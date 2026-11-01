import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
let source=execFileSync('git',['-C',root,'show',
  'ac13dace6b34cbe1157c80a64779ff6886b6913a:tools/posetransaction41-head.mjs'],{encoding:'utf8'});
source=source.replace("from 'puppeteer-core'",`from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
  .replaceAll('5280','5282')
  .replaceAll('if (enabled) c.useAcceptedPoseTransaction(f);',
    'if (enabled) { c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f); }')
  .replace('c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);',
    'c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
