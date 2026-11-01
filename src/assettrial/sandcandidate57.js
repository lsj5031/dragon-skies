import { createShoreMaterial56 } from './shorematerial56.js';

// Native author dimensions [2000,2000] mm, not an anti-tiling adjustment.
export const sandCandidate57 = Object.freeze({
  id:'sand_03', author:'Charlotte Baglioni', label:'Sand 03',
  root:'sandcandidate57', tileMeters:2,
});
export const createSandCandidate57 = args =>
  createShoreMaterial56({...args, sandMaterial:sandCandidate57});
