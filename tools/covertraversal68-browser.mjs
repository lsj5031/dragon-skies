import puppeteer from 'puppeteer-core';
import {appendFileSync} from 'node:fs';
export async function launch() {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, protocolTimeout: 180000,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  // An explicitly incomplete diagnostic window, never a route acceptance gate.
  if (process.env.TRAVERSAL_WINDOW_MS) setTimeout(() => {
    console.error('Bounded traversal diagnostic ended; original route remains incomplete');
    void browser.close().catch(error=>console.error(error.message));
  }, Number(process.env.TRAVERSAL_WINDOW_MS)).unref();
  return browser;
}
export async function open(browser, path, fault) {
  const origin = process.env.ORIGIN || 'http://127.0.0.1:5270';
  const page = await browser.newPage();
  if (process.env.COLLISION_COUNTS) page.on('console', message => {
    if (message.text().startsWith('COLLISION_COUNTS ')) appendFileSync(process.env.COLLISION_COUNTS,
      message.text().slice('COLLISION_COUNTS '.length)+'\n');
  });
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setCacheEnabled(true);
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (process.env.COLLISION_COUNTS && new URL(r.url()).pathname === '/src/world/collision.js') {
      const response=await fetch(r.url());
      let source=await response.text();
      source=source.replace('return {roots, covers};','return {roots, covers, posed};');
      source=source.replace('if (!mayHit(node)) return;', `if (!mayHit(node)) {
        const stats=globalThis.__collisionCounts??={};
        stats.prunedSubtrees=(stats.prunedSubtrees??0)+1;
        stats.prunedLeaves=(stats.prunedLeaves??0)+node.end-node.start;
        const phase=globalThis.__s52?.phase,roots=stats.projectPosedBody??0;
        const first=globalThis.__traversalShadowFirst??={};
        if (phase==='second-approach'||phase==='second-settle') first[phase]??=roots;
        if (globalThis.__traversalShadow && roots===first[phase]) {
          const savedPoint=_point.clone(),savedNormal=_normal.clone();
          try {
            for(let i=node.start;i<node.end;i++){
              const s=tree.covers[i],old=tree.posed?s.previous:s,b=s.center.clone().add(move);
              globalThis.__collisionUnpruned=true;
              if ((old && contactFraction(old.center,b,old.r,s.r,s.support,false,null,signedSupport)!==1) ||
                  (old && signedSupport && signedTangentCorrection(old.center,b,old.r,s.r,signedSupport)!==null) ||
                  nearest(b,s.r+extra+.002,s.support)>=0 || insideAbove(b) ||
                  nearest(s.center,s.r+extra+.002,s.support)>=0 || insideAbove(s.center))
                throw Error('Persistent actual-history subtree equality mismatch');
              stats.subtreeShadowComparisons=(stats.subtreeShadowComparisons??0)+1;
            }
          } finally {
            globalThis.__collisionUnpruned=false;
            _point.copy(savedPoint);_normal.copy(savedNormal);
          }
        }
        return;
      }`);
      source=source.replace('    const started = performance.now();\n    const nearSolid', `
        {const c=globalThis.__collisionCounts??={};
          const owner=pendingPoses.has(f)?'posedProposalActors':'acceptedOrRollbackActors';
          c[owner]=(c[owner]??0)+1;}
        const started = performance.now();
    const nearSolid`);
      source=source.replace('      const fallback = protectObject(group, f);',
        '      {const c=globalThis.__collisionCounts;c.rollbackActors=(c.rollbackActors??0)+1;}\n      const fallback = protectObject(group, f);');
      source=source.replace('    const proposed = position.clone().sub(history.position);',
        '    {const c=globalThis.__collisionCounts??={};c.rootActors=(c.rootActors??0)+1;}\n    const proposed = position.clone().sub(history.position);');
      source=source.replace('    if (geometricCoverRefinement &&\n        !sweepMayHit',
        '    if (!globalThis.__collisionUnpruned && geometricCoverRefinement &&\n        !sweepMayHit');
      source=source.replace('    if (!sweepMayHit(a, b, r, endRadius, support, support, false))',
        '    if (!globalThis.__collisionUnpruned && !sweepMayHit(a, b, r, endRadius, support, support, false))');
      source='globalThis.__traversalShadow='+JSON.stringify(process.env.TRAVERSAL_SHADOW==='1')+';\n'+source;
      source=source.replace('    if (ownerClear) return null;',
        '    if (ownerClear) {const c=globalThis.__collisionCounts??={};c.sharedOwnerClears=(c.sharedOwnerClears??0)+1;return null;}');
      if (process.env.PERSISTENT_COVERS === '1') {
        source=source.replace('    const built = performance.now();', `
    { const counts=globalThis.__collisionCounts, n=counts?.protectObject??0;
      if(n%32===0) console.log('COLLISION_COUNTS '+JSON.stringify({
        kind:'persistent-cover-owners',phase:globalThis.__s52?.phase??'setup',
        owner:pendingPoses.has(f)?'proposal':'accepted-or-rollback',
        roots:counts?.projectPosedBody,protects:n,coverCount,
        meshes:globalThis.__persistentMeshes,at:performance.now()}));
      globalThis.__persistentMeshes=[];
    }
    const built = performance.now();`);
        source=source.replace('      const scale = o.matrixWorld.getMaxScaleOnAxis();', `
      if((globalThis.__collisionCounts?.protectObject??0)%32===0) {
        const stack=[...(cached.patches??cached.nodes??[])].filter(Boolean), seen=new Set();
        while(stack.length){const node=stack.pop();if(seen.has(node))continue;seen.add(node);
          if(node.children)stack.push(...node.children);if(node.tight)stack.push(node.tight);}
        (globalThis.__persistentMeshes??=[]).push({mesh:o.name,leaves:cached.spheres.length,nodes:seen.size,
          version:p.version,owner:cached===tightContactCache.get(o.geometry)?'tight-claw':
            posedBodies.has(f)?'posed-patch':'ordinary'});
      }
      const scale = o.matrixWorld.getMaxScaleOnAxis();`);
      }
      source=source.replace('inspectRootSweep: (f, proposed) => {',
        `inspectRootSweep: (f, proposed) => {
          const c=globalThis.__collisionCounts??={};c.validation=(c.validation??0)+1;`);
      if (process.env.COLLISION_SHADOW === '1') {
        source=source.replace('    if (geometricCoverRefinement &&\n        !sweepMayHit',
          '    if (!globalThis.__collisionUnpruned && geometricCoverRefinement &&\n        !sweepMayHit');
        source=source.replace('    if (!sweepMayHit(a, b, r, endRadius, support, support, false))',
          '    if (!globalThis.__collisionUnpruned && !sweepMayHit(a, b, r, endRadius, support, support, false))');
        for (const name of ['contactFraction','signedTangentCorrection'])
          source=source.replace(`  const ${name} = (`,
          `  const ${name} = (...args) => {
            const value = ${name}Unwrapped(...args);
            const phase = globalThis.__s52?.phase;
            if (phase==='second-approach' || phase==='second-settle') {
              const roots=globalThis.__collisionCounts.projectPosedBody;
              const first=globalThis.__collisionShadowRoots??={};
              first[phase]??=roots;
              if (roots===first[phase]) {
                const trace='${name}'==='contactFraction' && args[6] ? {} : null, originalArgs=[...args];
                if ('${name}'==='contactFraction') originalArgs[6]=trace;
                else originalArgs[6]=false;
                globalThis.__collisionUnpruned=true;
                let oracle;
                try { oracle=${name}Unwrapped(...originalArgs); }
                finally { globalThis.__collisionUnpruned=false; }
                if (JSON.stringify(oracle)!==JSON.stringify(value) ||
                    (trace && JSON.stringify(trace)!==JSON.stringify(args[6])))
                  throw Error('Actual persistent-history broadphase parity mismatch');
                const c=globalThis.__collisionCounts;c.shadowComparisons=(c.shadowComparisons??0)+1;
              }
            }
            return value;
          };
          const ${name}Unwrapped = (`);
      }
      for (const name of ['nearest','insideAbove','contactFraction','signedTangentCorrection','supportSweepFraction','sweepMayHit','projectPosedBody','protectObject'])
        source=source.replace(new RegExp(`(const ${name} = \\([^\\n]*\\) => \\{)`),
          `$1 { const c=globalThis.__collisionCounts??={};c.${name}=(c.${name}??0)+1;
          if ('${name}'==='protectObject' && c.${name}%32===0) console.log('COLLISION_COUNTS '+JSON.stringify({
            phase:globalThis.__s52?.phase??'setup',counts:c,at:performance.now()})); }`);
      return void r.respond({status:200,contentType:'application/javascript',body:source});
    }
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().endsWith('/courtyard35/sponza.gltf')) {
      if (fault === 'abort') return void r.abort();
      if (fault === 'decode') return void r.respond({status:200,body:'not glTF'});
      if (fault === 'timeout' || fault === 'cancel') {
        setTimeout(()=>r.continue().catch(()=>{}),16000);return;
      }
    }
    void r.continue();
  });
  await page.goto(origin + '/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
      const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
      if (p.endsWith('.jpg')) { const image = new Image(); image.src = base + p; await image.decode(); }
    }));
  });
  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  page.on('pageerror', error => console.error('pageerror:', error.stack));
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => { __pause(true); await __world.collision.assetsReady; });
  return page;
}
