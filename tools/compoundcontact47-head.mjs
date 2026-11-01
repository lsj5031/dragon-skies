import { readFileSync } from 'node:fs';
// Pinned original adversaries and thresholds, with exact support enabled only
// where an actual registered floor exists. Wall/roof covers are never removed.
let source=readFileSync(new URL('./contactcombined43-head.mjs',import.meta.url),'utf8')
  .replace("fileURLToPath(new URL('..',import.meta.url))",JSON.stringify(new URL('../',import.meta.url).pathname))
  .replace("import.meta.resolve('puppeteer-core')",JSON.stringify(import.meta.resolve('puppeteer-core')))
  .replaceAll("'5284'","'5292'");
source=source.replace("await import('data:text/javascript;base64,'+Buffer.from(source)",
  `source=source
    .replace("createCollision({ sources: [wall] })",
      "createCollision({ sources: [wall, new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2))] })")
    .replace("if (enabled) { c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f); }",
      "if (enabled) { c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f); c.useExactLimbSupport(f); c.protectObject(d.group,f); }")
    .replace("kind==='wall'?[wall]:kind==='floor'?[floor]:kind==='roof'?[roof]:[floor,roof]",
      "kind==='wall'?[wall,floor]:kind==='floor'?[floor]:[floor,roof]")
    .replace("c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);",
      "c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f); c.useExactLimbSupport(f);c.protectObject(d.group,f);")
    .replace("collision.useAcceptedPoseTransaction(flight);collision.useContactAwareAdvancement(flight);",
      "collision.useAcceptedPoseTransaction(flight);collision.useContactAwareAdvancement(flight);collision.useExactLimbSupport(flight);collision.protectObject(actor.group,flight);");
  await import('data:text/javascript;base64,'+Buffer.from(source)`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
