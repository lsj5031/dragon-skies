/**
 * The look of Dragon Skies: one table read before any system is created, so
 * the sun, sky, fog, lights and post chain agree on the same image.
 *
 * Pure data (no `three` import): main.js reads it before the engine exists.
 *
 *   ?look=prev   the table as it stood before the current pass loop
 *   ?look=0      raw composer: no grade, no post look (A/B baseline)
 *   ?sun=x,y,z[,intensity]
 *   ?exposure=0.9
 *   ?fx=grain:0.03,halation:0.4,vignette:0.3
 *
 * Every accepted look pass edits LOOK. Leave LOOK_PREV alone: it is the
 * before/after handle the journal grades against.
 */
export const LOOK = {
  // key light: low, west of the flight path, so the animal is front-lit from
  // the chase camera and the sea carries the warm band under it
  sun: { dir: [-0.78, 0.30, 0.42], color: '#ffe2b4', intensity: 2.85 },
  hemi: { sky: '#f7d8e4', ground: '#b3a894', intensity: 1.5 },
  bounce: { color: '#e4e0cc', intensity: 0.42 },
  rim: { color: '#ffcf9a', intensity: 0.85 },
  exposure: 0.80,
  fog: { near: 180, far: 1800 },
  // linear-light grade, before ACES
  grade: { vignette: 0.22, split: 0.55, gamma: 1.20 },
  // Scene-referred glow, applied in the linear grade pass before ACES. This is
  // the only place the sun, water glints and cloud rims still carry values
  // above 1.0; the display-space ring in `post` cannot reach them (pass 162).
  glow: { strength: 0, threshold: 1.0, radius: 10 },
  // display-space pass, after the tone map
  post: {
    split: 1.8,
    // Pass 164/165: a display-space power curve and a mild saturation lift.
    // An S-curve was tried first and died in this frame's bright shoulder; the
    // power curve keeps white at white and deepens the sea and canopy instead.
    contrast: 0.18,     // pow(c, 1.18) on display values; 0 is inert
    sat: 1.18,          // 1 is inert
    clarity: 0,         // 1-px unsharp mask on display values; 0 is inert
    grain: 0,           // 0 disables the branch entirely
    halation: 0,        // warm glow around highlights; 0 disables the loop
    haloThreshold: 0.62,
    haloWarm: 1,
    haloRadius: 14,     // CSS px; scaled by devicePixelRatio
  },
};

/**
 * The look before this pass loop. It is the session baseline, so it is stated
 * explicitly rather than cloned from LOOK: cloning would silently follow every
 * accepted pass. Add a field here when a pass changes it elsewhere.
 */
export const LOOK_PREV = (() => {
  const prev = cloneLook(LOOK);
  prev.post.contrast = 0;
  prev.post.sat = 1;
  prev.post.clarity = 0;
  prev.glow.strength = 0;
  return prev;
})();

const NEUTRAL = (() => {
  const l = cloneLook(LOOK);
  l.grade = { vignette: 0, split: 0, gamma: 1.0 };
  l.glow = { ...l.glow, strength: 0 };
  // Neutral means the composer with no finish at all: the shipped contrast
  // and saturation are part of the look, so ?look=0 must clear them too.
  l.post = { ...l.post, split: 0, contrast: 0, sat: 1, clarity: 0, grain: 0, halation: 0 };
  return l;
})();

/** flat override name -> path into the table */
const FX_PATHS = {
  exposure: ['exposure'],
  glow: ['glow', 'strength'],
  glowThreshold: ['glow', 'threshold'],
  glowRadius: ['glow', 'radius'],
  gamma: ['grade', 'gamma'],
  vignette: ['grade', 'vignette'],
  split: ['grade', 'split'],
  lookSplit: ['post', 'split'],
  contrast: ['post', 'contrast'],
  sat: ['post', 'sat'],
  clarity: ['post', 'clarity'],
  grain: ['post', 'grain'],
  halation: ['post', 'halation'],
  haloThreshold: ['post', 'haloThreshold'],
  haloWarm: ['post', 'haloWarm'],
  haloRadius: ['post', 'haloRadius'],
  fogNear: ['fog', 'near'],
  fogFar: ['fog', 'far'],
  sunIntensity: ['sun', 'intensity'],
  hemiIntensity: ['hemi', 'intensity'],
  bounceIntensity: ['bounce', 'intensity'],
  rimIntensity: ['rim', 'intensity'],
};

export function cloneLook(look) {
  return JSON.parse(JSON.stringify(look));
}

function setPath(target, path, value) {
  let node = target;
  for (let i = 0; i < path.length - 1; i++) node = node?.[path[i]];
  if (node) node[path[path.length - 1]] = value;
}

/**
 * Resolve the look for this page from URL params.
 * Unknown or non-numeric values are ignored rather than thrown: a look
 * experiment is captured from a URL, and a typo should show the shipped look.
 */
export function pickLook(params = {}) {
  let look;
  if (params.look === '0' || params.look === 'off' || params.look === 'raw') look = cloneLook(NEUTRAL);
  else if (params.look === 'prev') look = cloneLook(LOOK_PREV);
  else look = cloneLook(LOOK);

  if (params.sun) {
    const [x, y, z, intensity] = String(params.sun).split(',').map(Number);
    if ([x, y, z].every(Number.isFinite) && Math.hypot(x, y, z) > 1e-4) {
      look.sun.dir = [x, y, z];
      if (Number.isFinite(intensity)) look.sun.intensity = intensity;
    }
  }
  if (params.exposure !== undefined && Number.isFinite(+params.exposure)) {
    look.exposure = +params.exposure;
  }
  if (params.fx) {
    for (const pair of String(params.fx).split(',')) {
      const [name, raw] = pair.split(':');
      const path = FX_PATHS[name];
      const value = Number(raw);
      if (path && Number.isFinite(value)) setPath(look, path, value);
    }
  }
  return look;
}
