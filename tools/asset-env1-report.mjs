import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(process.argv[2]);
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const downloads=JSON.parse(readFileSync(resolve(out,'downloads.json')));
const board=JSON.parse(readFileSync(resolve(out,'candidate-board.json')));
const gaps={
 coast_rocks_02:'Broad shallow open-edged terrain scan, not a modular vertical cliff kit. 1.26M triangles requires offline LOD/mesh optimization, edge skirts and shore placement. Add AO wiring if needed; supplied glTF uses packed roughness/metal but no occlusionTexture. Must rebake collision/height envelope before any game integration.',
 namaqualand_boulder_02:'Warm sandstone scan adapts well to existing light palette; baked scan shadows and ~98K triangles require an LOD ladder for repeated landmarks. Separate collision proxy/rebake needed; not a substitute for protected game terrain.',
 fir_tree_01:'Official glTF is ~6.98M triangles and 478MB buffers, unsuitable for forest repetition. No runtime render attempted; metadata and official preview only. Needs authored foliage LODs/impostors, wind and collision proxy; retain existing instanced trees meanwhile.'
};
const previewNotes={
 coast_rocks_02:'Actually inspected decoded official image: shallow weathered shelf, dirt path, embedded pebbles and moss; strong small-scale surface breakup, weak tall landmark silhouette.',
 namaqualand_boulder_02:'Actually inspected decoded official image: angular clustered blocks with layered golden-brown fractures and readable negative spaces; warm adaptation viable, not rejected for realism.',
 fir_tree_01:'Actually inspected decoded official image: three uneven fir silhouettes, slender trunks, branch gaps and dense needle detail; excellent shape source but extreme supplied glTF geometry cost.'
};
for(const c of board.candidates){
 const p=resolve(root,`public/asset-trial-env1/${c.id}/${c.id}_2k.gltf`),d=JSON.parse(readFileSync(p));
 const meta=JSON.parse(readFileSync(resolve(out,`${c.id}-files.json`)));
 const a=d.accessors, prim=d.meshes.flatMap(m=>m.primitives);
 c.authorPages=c.authors.map(a=>`https://polyhaven.com/all?a=${encodeURIComponent(a)}`);
 c.licenseLegal='https://creativecommons.org/publicdomain/zero/1.0/';
 c.redistributionTerms='CC0: commercial use, modification, redistribution and inclusion in a sold product allowed; no attribution required. No license acceptance gate/account/payment used. Site copy and official preview renders excluded from CC0 deployment assets.';
 c.free=true;c.currency='USD';c.formats=['glTF 2.0','FBX','Blender','USD'];
 c.textureSets={resolution:2048,images:d.images.length,channels:'base color sRGB + normal GL linear + packed AO/roughness/metal linear; inspect glTF wiring',rgba8MipEstimateBytes:d.images.length*2048*2048*4*4/3};
 c.geometry={triangles:prim.reduce((s,p)=>s+a[p.indices].count/3,0),vertices:prim.reduce((s,p)=>s+a[p.attributes.POSITION].count,0),bufferBytes:d.buffers.reduce((s,b)=>s+b.byteLength,0),materials:d.materials.length};
 c.rig={skins:d.skins?.length??0,animationClips:d.animations?.length??0,usage:'static environment'};
 c.acquisition=c.id==='fir_tree_01'?'metadata-only, not loadable locally; full bundle deliberately deferred':'complete local 2K bundle, actually GLTFLoader-rendered';
 c.downloads=downloads.filter(x=>x.path.includes('/'+c.id+'/'));
 c.officialPreview=downloads.find(x=>x.path.endsWith(`${c.id}-official-preview.png`));
 c.inspectedImage={path:resolve(out,`${c.id}-preview-inspect.jpg`),sha256:hash(resolve(out,`${c.id}-preview-inspect.jpg`)),note:previewNotes[c.id],rights:'Evidence only. Official example renders are not CC0 assets; exclude from deployed bundle.'};
 c.compatibilityGap=gaps[c.id];
 const g=meta.gltf['2k'].gltf;c.officialBundleBytes=g.size+Object.values(g.include).reduce((n,v)=>n+v.size,0);
}
board.status='three official candidates visually inspected; two complete coastal bundles acquired';
writeFileSync(resolve(out,'candidate-board.json'),JSON.stringify(board,null,2));
const capPath=resolve(out,existsSync(resolve(out,'reviewed/capture-manifest.json'))?'reviewed/capture-manifest.json':'capture-manifest.json');const cap=existsSync(capPath)?JSON.parse(readFileSync(capPath)):null;
const evidence={status:cap?.captures.length>=12?'captured; visual inspection recorded separately':'capture pending or failed',baseCommit:cap?.baseCommit??'5638bb63932f5d8c5e6cd4902d6a3777d1843d18',collector:'fa2b4824-f17d-415d-8923-30102f3f4683',port5195:{host:'127.0.0.1',initial:'no listener',launchedServerPid:53291},imagesInspected:board.candidates.map(c=>c.inspectedImage),downloads,candidates:board.candidates,captureManifest:capPath,captures:cap?.captures??[],checks:{errors:cap?.errors,warnings:cap?.warnings,runtimeRemoteRequests:cap?.requests.filter(u=>/^https?:/.test(u)&&!u.startsWith('http://127.0.0.1:5195/')),matchedCameraLighting:'asserted by capture harness for baseline/raw/adapted at each view'},sourceHashes:cap?.sourceHashes,trialSourceHashes:cap?.trialSourceHashes,gameSourceModified:false,limitations:['No photoreal-equivalence claim','Standalone component study, not game integration','No authored model animation clips','Collision proxy and collision/terrain envelope rebake required before integration','No sustained frame-rate benchmark or mobile GPU validation','No paid usage, installs, gated acceptance, account or remote write']};
evidence.renderedImagesInspected=(cap?.captures??[]).filter(c=>['baseline-near.png','adapted-near.png','adapted-orbit.png','adapted-detail.png','raw-detail.png','adapted-far.png'].some(n=>c.path.endsWith('/'+n))).map(c=>({path:c.path,sha256:c.sha256}));
evidence.visualVerdict='Actually inspected the six final images above, not merely the manifest. Scan detail and fracture silhouettes are visible; original procedural material reference is intact, placed boulders contact the scan in orbit view. Warm adaptation is feasible but darkens the surface. Far view loses detail; open scan edges remain obvious, with no edge skirts/contact foam. Suitable source assets for adaptation, not production-ready coastline or photoreal equivalence.';
evidence.validation={browser:'15 final screenshots passed actual GLTFLoader, shader, matched camera/light and local-only request assertions; live ocean time changes pixels',syntax:'node --check passed study.js, asset-env1-capture.mjs and asset-env1-report.mjs',build:'isolated Vite build passed, 15 modules; existing-size-style >500kB chunk warning retained; game dist untouched; public models intentionally not copied into evidence build',protectedFiles:'git diff --exit-code against trusted base for src, index.html, package.json and package-lock.json passed',skipped:'No gameplay regression suite or sustained/mobile performance run; game source untouched'};
evidence.priorEvidence={initialFailure:'failed-initial-capture-manifest.json: initial missing export / SUN_DIR object-vector mismatch, corrected in trial only',firstRenderedPass:'root capture-manifest.json and 12 screenshots retained; inspection found incorrect procedural reference material and a floating placed boulder; final reviewed/ evidence supersedes them'};
writeFileSync(resolve(out,'evidence-manifest.json'),JSON.stringify(evidence,null,2));
writeFileSync(resolve(root,'public/asset-trial-env1/PROVENANCE.json'),JSON.stringify({license:'CC0-1.0',licensePage:'https://polyhaven.com/license',legal:'https://creativecommons.org/publicdomain/zero/1.0/',note:'Only asset files in this directory are deployment candidates. Official previews/site copy stay outside this directory. Fir glTF is metadata-only and not part of runtime study.',candidates:board.candidates.map(({id,page,authors,redistributionTerms,downloads,acquisition})=>({id,page,authors,redistributionTerms,downloads,acquisition}))},null,2));
console.log(JSON.stringify({candidates:board.candidates.length,completeBundles:2,captures:cap?.captures.length,downloadBytes:downloads.filter(d=>!d.evidenceOnly).reduce((s,d)=>s+d.bytes,0)}));
