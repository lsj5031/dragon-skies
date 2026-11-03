// CPU geometry candidate, not a renderer or collision-accepted actor sampler.
const fields = [
  '_chestOffset', '_neckPort', '_prof', '_tubeProf', '_spikeCol', '_spikeTip',
  '_leadProfile9', '_leadProfile24', '_leadRY9', '_leadRY24', '_leadRootRamp24',
  '_boneTop', '_boneSide', '_boneDark', '_legFlankHi', '_legFlank',
  '_memOpts', '_memArmOpts', '_fingerOptsFine', '_fingerOptsCoarse', '_tendonOpts',
  '_legOptsForeFine', '_legOptsHindFine', '_legOptsForeCoarse', '_legOptsHindCoarse',
  '_toeOptsFore', '_toeOptsHind',
];
function copy(value) {
  if (value == null || typeof value !== 'object') {
    if (typeof value === 'function') throw new TypeError('Unsupported candidate callback');
    return value;
  }
  if (Array.isArray(value)) return value.map(copy);
  if (value.clone) return value.clone();
  if (ArrayBuffer.isView(value)) return value.slice();
  if (Object.getPrototypeOf(value) !== Object.prototype) throw new TypeError('Unsupported candidate input');
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
}
function sceneCopy(group) {
  const result = group.clone(true);
  result.traverse(node => { if (node.isMesh) node.geometry = node.geometry.clone(); });
  return result;
}
function optionsCopy(options, rings) {
  if (!options) return options;
  const { ramp, ...rest } = options;
  const result = copy(rest);
  if (ramp) {
    const rows = Array.from({ length: rings }, (_, i) => copy(typeof ramp === 'function' ? ramp(i) : ramp));
    result.ramp = i => rows[i];
  }
  return result;
}

export function captureOwnedActorCandidate(source) {
  if (source.headAssetStatus !== 'procedural') throw new TypeError('Candidate requires a procedural head');
  const Dragon = source.constructor, lod = source.lod;
  const flight = source.flight.captureAirborneEvaluation(), oral = source.captureOralState();
  const support = source.captureSupportEvaluation();
  const sheets = source.wings.flatMap(w => [w.mem.captureState(), w.memArm.captureState()]);
  const values = Object.fromEntries(fields.map(key => [key, copy(source[key])]));
  const rigProfile = copy(source.rig.prof), blades = source.spikes.local.slice();
  const geometry = sceneCopy(source.group), parents = [];
  for (let node = source.group.parent; node; node = node.parent) parents.push(node.clone(false));
  const bodyOptions = optionsCopy(source._bodyTubeOpts, source.bodyRings);
  const leadKey = lod === 'near' ? '_leadOpts24' : '_leadOpts9';
  const leadRings = lod === 'near' ? 24 : 9;
  const leadOptions = optionsCopy(source[leadKey], leadRings);
  // The live leading stripe is fully overwritten scratch. Keep that connection,
  // not a stale clone; an explicitly replaced source stripe remains owned data.
  const warm = new Dragon({ lod }); warm.repose(0);
  const liveStripe = source[leadKey]?.stripe === warm[leadKey]?.stripe;
  const layouts = [source.bodyRings, source.bodyTube.rings, source.bodyTube.sides,
    source.spikes.count, source.spikes.sides, source.spikes.ringsN];
  return Object.freeze({ evaluate(dt, environment) {
    const actor = new Dragon({ lod }); actor.repose(0);
    if (layouts.some((n, i) => n !== [actor.bodyRings, actor.bodyTube.rings, actor.bodyTube.sides,
      actor.spikes.count, actor.spikes.sides, actor.spikes.ringsN][i]))
      throw new TypeError('Candidate requires constructor-compatible topology');
    const stripe = actor[leadKey].stripe;
    for (const key of fields) if (values[key] !== undefined) actor[key] = copy(values[key]);
    if (bodyOptions) actor._bodyTubeOpts = optionsCopy(bodyOptions, actor.bodyRings);
    if (leadOptions) actor[leadKey] = optionsCopy(leadOptions, leadRings);
    if (liveStripe) actor[leadKey].stripe = stripe;
    actor.rig.prof = copy(rigProfile);
    actor.spikes.local = blades.slice();
    actor.group = sceneCopy(geometry);
    let child = actor.group;
    for (const parent of parents) { const next = parent.clone(false); next.add(child); child = next; }
    const node = name => {
      const value = actor.group.getObjectByName(name);
      if (!value) throw new TypeError('Missing candidate node: ' + name);
      return value;
    };
    const bind = (producer, name) => { producer.geo = producer.geometry = node(name).geometry; };
    actor.bodyMesh = node('body'); bind(actor.bodyTube, 'body');
    actor.spikeMesh = node('crest'); bind(actor.spikes, 'crest');
    actor.headGroup = node('head'); actor.jawPivot = node('jawPivot');
    const writer = oral(); actor._oralWriter = writer; actor._updateOralCavity = writer.update;
    for (const name of ['mouth', 'commissures']) node(name).geometry = writer[name];
    for (let side = 0; side < 2; side++) {
      const wing = actor.wings[side];
      bind(wing.lead, wing.lead.name); if (wing.tendon) bind(wing.tendon, wing.tendon.name);
      wing.fingers.forEach(tube => bind(tube, tube.name));
      wing.claw = node('wingclaw' + side);
      wing.tipClaws = wing.tipClaws.map((_, i) => node('fingerclaw' + side + '-' + i));
      for (const [i, key] of ['mem', 'memArm'].entries()) {
        const sheet = sheets[side * 2 + i](); wing[key] = sheet; node(sheet.name).geometry = sheet.geometry;
      }
    }
    actor.claws = [];
    actor.legs.forEach((leg, i) => {
      bind(leg.tube, 'leg' + i); leg.mesh = node('leg' + i);
      leg.toes.forEach(tube => bind(tube, tube.name));
      leg.claws = leg.claws.map((_, k) => node('footclaw' + i + '-' + k)); actor.claws.push(...leg.claws);
    });
    actor.flight = flight.evaluate(dt, environment);
    const rig = actor.rig, pose = rig.captureEvaluation(actor.controls, actor.flight.t);
    rig.pose = () => pose();
    actor._supportPose = (j, step, captured) =>
      Object.assign(actor, support.evaluate(j, step, { flight: actor.flight, group: actor.group }, captured));
    actor._applyPose(dt, true);
    const endpoint = actor.captureEvaluation();
    return { actor, endpoint, ...endpoint.evaluate() };
  } });
}
