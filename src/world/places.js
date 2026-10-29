/**
 * The map's gazetteer: every named place in one table, in world coordinates
 * (+X east, -Z north, Y up). `map.js` keeps trees off these footprints,
 * `landmarks.js` builds them, and the HUD discovers them.
 */
export const REGIONS = [
  { id: 'ice', name: 'Ice Kingdom', x: -470, z: -340, r: 300 },
  { id: 'sky', name: 'Sky Kingdom', x: -60, z: -300, r: 330 },
  { id: 'sand', name: 'Kingdom of Sand', x: -380, z: 150, r: 300 },
  { id: 'rainforest', name: 'Rainforest Kingdom', x: 130, z: 400, r: 330 },
  { id: 'mud', name: 'Mud Kingdom', x: 400, z: 100, r: 280 },
  { id: 'sea', name: 'Kingdom of the Sea', x: 735, z: 80, r: 210 },
  { id: 'jade', name: 'Jade Mountain', x: -90, z: 210, r: 170 },
];

export const PLACES = [
  { id: 'glacier', name: "Queen Glacier's Palace", kind: 'icePalace', x: -505, z: -395, r: 130 },
  { id: 'scarlet', name: "Queen Scarlet's Palace", kind: 'scarletPalace', x: -128, z: -322, r: 120 },
  { id: 'burns', name: "Burn's Stronghold", kind: 'stronghold', x: -398, z: 138, r: 100 },
  { id: 'scorpion', name: 'Scorpion Den', kind: 'dens', x: -322, z: 248, r: 90 },
  { id: 'scavengerRain', name: 'Scavenger Den', area: 'Rainforest', kind: 'dens', x: 302, z: 332, r: 80 },
  { id: 'scavengerMud', name: 'Scavenger Den', area: 'Mud', kind: 'dens', x: 540, z: 152, r: 80 },
  { id: 'under', name: 'Under the Mountain', kind: 'gate', x: -26, z: -44, r: 80 },
  { id: 'jadeGate', name: 'Jade Mountain', kind: 'jade', x: -104, z: 238, r: 90 },
  { id: 'delta', name: 'Diamond Spray Delta', kind: 'delta', x: 596, z: 96, r: 110 },
  { id: 'beacon', name: 'Sea Beacon', kind: 'beacon', x: 790, z: -40, r: 110 },
];

export const EGG_SPOTS = [
  { region: 'ice', x: -402, z: -262 },
  { region: 'sky', x: -34, z: -196 },
  { region: 'sand', x: -300, z: 118 },
  { region: 'rainforest', x: -46, z: 474 },
  { region: 'mud', x: 382, z: 38 },
  { region: 'sea', x: 822, z: 62 },
  { region: 'jade', x: -148, z: 272 },
];
