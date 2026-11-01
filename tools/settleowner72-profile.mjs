// Transient owner-boundary instrumentation, no cache/token or runtime bypass.
export function instrumentCollision(source, times) {
 const replace=(a,b)=>{
  if(!source.includes(a))throw Error('Missing owner boundary '+a);
  source=source.replace(a,b);
 };
 replace('    let limbMinimum = Infinity;',
  '    let limbMinimum = Infinity; const __meshClock=performance.now();');
 replace('    const built = performance.now();',
  '    const built = performance.now(); __record("mesh-refit-and-world-covers:"+__owner,built-__meshClock);');
 replace('    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();',
  '    __record("proposal-hierarchy:"+__owner,performance.now()-built); const __terrainClock=performance.now();\n    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();');
 replace('    let stanceRetreat = null, signedDirection = null;',
  '    __record("terrain:"+__owner,performance.now()-__terrainClock); const __solidClock=performance.now();\n    let stanceRetreat = null, signedDirection = null;');
 replace('    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;',
  '    __record("solid-response:"+__owner,performance.now()-__solidClock); const __sweepClock=performance.now();\n    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;');
 replace('    const transaction = pendingPoses.get(f);',
  '    __record("final-sweep:"+__owner,performance.now()-__sweepClock);\n    const transaction = pendingPoses.get(f);');
 replace('    f.position.add(offset);\n    if (f.state) f.state.altitude = f.position.y;',
  '    const __publishClock=performance.now();\n    f.position.add(offset);\n    if (f.state) f.state.altitude = f.position.y;');
 replace('    if (pushes) {\n      f.targetAlt',
  '    __record("accepted-publication:"+__owner,performance.now()-__publishClock);\n    if (pushes) {\n      f.targetAlt');
 for(const name of ['beginPose','projectPosedBody','protectObject']){
  const pattern=new RegExp('(  const '+name+' = [^\\n]* => \\{)');
  if(!pattern.test(source))throw Error('Missing owner '+name);
  source=source.replace(pattern,'$1 const __clock=performance.now();'+
   (name==='protectObject'?'const __owner=restored?"restored":pendingPoses.has(f)?"proposal":"accepted";':'')+'try {');
  const begin=source.indexOf('  const '+name+' = '),end=source.indexOf('\n  };',begin);
  source=source.slice(0,end)+'\n    } finally { __record("'+name+'"'+
   (name==='protectObject'?'+":"+__owner':'')+',performance.now()-__clock); }'+source.slice(end);
 }
 globalThis.__settle72Times=times;
 return `const __record=(name,ms)=>{const row=globalThis.__settle72Times;
  const v=row[name]??={calls:0,ms:0};v.calls++;v.ms+=ms;};\n`+source;
}
