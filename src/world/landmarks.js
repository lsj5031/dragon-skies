import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from '../palette.js';
import { mulberry } from '../dragon/util.js';
import { PLACES } from './places.js';

/**
 * The map's landmarks, built from boxes, cylinders and cones and welded into one
 * buffer per material. They are deliberately chunky: from a dragon's altitude
 * the silhouette has to say "palace" before any detail does.
 */

const MATS = {
  stone: { color: PAL.build.stone, roughness: 0.95, flatShading: true },
  stoneDark: { color: PAL.build.stoneDark, roughness: 0.95, flatShading: true },
  granite: { color: PAL.map.rock, roughness: 0.96, flatShading: true },
  red: { color: PAL.build.red, roughness: 0.9, flatShading: true },
  redDark: { color: PAL.build.redDark, roughness: 0.9, flatShading: true },
  sand: { color: PAL.build.sand, roughness: 0.98, flatShading: true },
  sandDark: { color: PAL.build.sandDark, roughness: 0.98, flatShading: true },
  ice: { color: PAL.build.ice, roughness: 0.28, metalness: 0.1, flatShading: true },
  iceDeep: { color: PAL.build.iceDeep, roughness: 0.35, metalness: 0.08, flatShading: true },
  wood: { color: PAL.build.wood, roughness: 0.95, flatShading: true },
  gold: { color: PAL.build.gold, roughness: 0.35, metalness: 0.45, flatShading: true },
  jade: { color: PAL.build.jade, roughness: 0.4, metalness: 0.15, emissive: '#1d4a35', emissiveIntensity: 0.5, flatShading: true },
  water: { color: PAL.build.water, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.85, flatShading: true },
  glow: { color: '#ffe6a8', emissive: '#ffb347', emissiveIntensity: 1.6, flatShading: true },
};

function xform(geo, o = {}) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = o;
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
  if (rx) geo.rotateX(rx);
  if (rz) geo.rotateZ(rz);
  if (ry) geo.rotateY(ry);
  geo.translate(x, y, z);
  return geo;
}

/** battlements around a rectangular wall of half-extent w x d at height y */
function crenellate(out, w, d, y, step = 2.8, size = 1.4) {
  const n = Math.max(2, Math.round((w * 2) / step));
  const m = Math.max(2, Math.round((d * 2) / step));
  for (let i = 0; i < n; i++) {
    const x = -w + (i / (n - 1)) * w * 2;
    out.push(xform(new THREE.BoxGeometry(size, 1.8, 1.2), { x, y, z: -d }));
    out.push(xform(new THREE.BoxGeometry(size, 1.8, 1.2), { x, y, z: d }));
    out.push(xform(new THREE.BoxGeometry(size * 1.18, 0.45, 1.45), { x, y: y + 1.0, z: -d }));
    out.push(xform(new THREE.BoxGeometry(size * 1.18, 0.45, 1.45), { x, y: y + 1.0, z: d }));
  }
  for (let i = 0; i < m; i++) {
    const z = -d + (i / (m - 1)) * d * 2;
    out.push(xform(new THREE.BoxGeometry(1.2, 1.8, size), { x: -w, y, z }));
    out.push(xform(new THREE.BoxGeometry(1.2, 1.8, size), { x: w, y, z }));
    out.push(xform(new THREE.BoxGeometry(1.45, 0.45, size * 1.18), { x: -w, y: y + 1.0, z }));
    out.push(xform(new THREE.BoxGeometry(1.45, 0.45, size * 1.18), { x: w, y: y + 1.0, z }));
  }
}

/** Fluted crystal / architectural spire with stepped collar and concave/faceted taper */
function makeSculptedSpire(rBase, h, sides = 10, rings = 6, fluteAmp = 0.14, twist = 0.18, eaveFlare = 0.0) {
  const geo = new THREE.ConeGeometry(rBase, h, sides, rings);
  const p = geo.attributes.position;
  const hHalf = h * 0.5;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const u = THREE.MathUtils.clamp((vy + hHalf) / Math.max(0.1, h), 0, 1);
    const rad = Math.hypot(vx, vz);
    if (rad > 1e-4) {
      const ang = Math.atan2(vz, vx) + u * twist;
      const flute = 1.0 + fluteAmp * Math.cos(ang * (sides * 0.5)) * (1 - u * 0.7);
      const flare = eaveFlare > 0 ? 1.0 + eaveFlare * Math.pow(1 - u, 2.4) : 1.0 + 0.12 * Math.pow(1 - u, 3.0);
      const rNew = rad * flute * flare;
      vx = Math.cos(ang) * rNew;
      vz = Math.sin(ang) * rNew;
    }
    p.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Fluted architectural drum / bastion column with basal plinth & upper corbel */
function makeFlutedDrum(rTop, rBot, h, sides = 12, rings = 5, fluteAmp = 0.07) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, sides, rings);
  const p = geo.attributes.position;
  const hHalf = h * 0.5;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const u = THREE.MathUtils.clamp((vy + hHalf) / Math.max(0.1, h), 0, 1);
    const rad = Math.hypot(vx, vz);
    if (rad > 1e-4) {
      const ang = Math.atan2(vz, vx);
      const flute = 1.0 + fluteAmp * Math.cos(ang * (sides * 0.5));
      const corbel = u > 0.85 ? 1.0 + 0.08 * ((u - 0.85) / 0.15) : (u < 0.15 ? 1.0 + 0.10 * ((0.15 - u) / 0.15) : 1.0);
      vx *= flute * corbel;
      vz *= flute * corbel;
    }
    p.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createLandmarks({ heightAt, quality = 'high' }) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const bucket = new Map();
  for (const k of Object.keys(MATS)) bucket.set(k, []);

  const add = (mat, geo) => bucket.get(mat).push(geo);

  // local placement helper: (dx, dy, dz) relative to the site origin
  const at = (x, y, z) => (dx = 0, dy = 0, dz = 0) => ({ x: x + dx, y: y + dy, z: z + dz });

  // Sample the lowest terrain height across a local footprint (dx, dz, rad) so
  // every foundation crag, wall, and bastion extends deep into the actual slope.
  const minGroundAt = (x, z, dx, dz, rad = 4) => {
    const wx = x + dx, wz = z + dz;
    let g = heightAt(wx, wz);
    for (const rMul of [0.65, 1.0, 1.30]) {
      const rr = rad * rMul;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g = Math.min(g, heightAt(wx + Math.cos(a) * rr, wz + Math.sin(a) * rr));
      }
    }
    return g;
  };

  const addGroundedCol = (mat, x, y, z, rTop, rBot, topRelY, dx, dz, sides = 12, extra = {}) => {
    const gMin = minGroundAt(x, z, dx, dz, rBot);
    const topWorld = y + topRelY;
    const botWorld = Math.min(topWorld - 12, gMin - 18.0);
    const h = topWorld - botWorld;
    add(mat, xform(makeFlutedDrum(rTop, rBot, h, sides, 5, 0.08), {
      x: x + dx, y: botWorld + h * 0.5, z: z + dz, ...extra,
    }));
  };

  const addGroundedBox = (mat, x, y, z, w, d, topRelY, dx, dz, extra = {}) => {
    const wx = x + dx, wz = z + dz;
    const hw = w * 0.5, hd = d * 0.5;
    const gMin = Math.min(
      heightAt(wx, wz),
      heightAt(wx - hw, wz - hd), heightAt(wx + hw, wz - hd),
      heightAt(wx - hw, wz + hd), heightAt(wx + hw, wz + hd),
      heightAt(wx - hw, wz), heightAt(wx + hw, wz),
      heightAt(wx, wz - hd), heightAt(wx, wz + hd),
    );
    const topWorld = y + topRelY;
    const botWorld = Math.min(topWorld - 12, gMin - 18.0);
    const h = topWorld - botWorld;
    add(mat, xform(new THREE.BoxGeometry(w, h, d), {
      x: wx, y: botWorld + h * 0.5, z: wz, ...extra,
    }));
  };

  function icePalace(x, y, z, rng) {
    const P = at(x, y, z);
    // Sculpted glacial citadel: multi-tiered fluted crystal massif with radial
    // buttress ribs, corbeled ice bastions, flying crystal arches, and fluted spires.
    addGroundedCol('iceDeep', x, y, z, 22, 31, 4.0, 0, 0, 14, { ry: 0.25 });
    addGroundedCol('ice', x, y, z, 15.5, 20.5, 11.5, 0, 0, 14, { ry: 0.65 });
    add('iceDeep', xform(makeFlutedDrum(17.2, 18.0, 2.2, 14, 3, 0.09), P(0, 12.2, 0)));

    // Outer ring of sculpted glacial crags & bastion buttresses rooted into the snow slope
    const bastions = [
      [-24, -16, 7.5, 12.5, 6.5, 18],
      [ 23, -17, 7.2, 12.0, 7.0, 19],
      [-26,  11, 7.0, 12.0, 5.5, 17],
      [ 25,  13, 7.4, 12.4, 6.0, 18],
      [ -4, -27, 8.0, 13.5, 7.5, 21],
      [-16,  24, 6.2, 10.8, 4.5, 15],
      [ 16,  24, 6.2, 10.8, 4.5, 15],
      [-32,  -2, 5.8, 10.5, 2.5, 14],
      [ 32,  -1, 5.8, 10.5, 2.5, 14],
    ];
    for (let i = 0; i < bastions.length; i++) {
      const [bx, bz, rt, rb, topY, spireH] = bastions[i];
      const ang = Math.atan2(bz, bx);
      addGroundedCol('iceDeep', x, y, z, rt, rb, topY, bx, bz, 10, { ry: ang });
      // Corbeled ice cornice + fluted crystal turret & spire atop each bastion
      add('iceDeep', xform(makeFlutedDrum(rt * 0.92, rt * 0.80, 1.8, 10, 3, 0.10), {
        ...P(bx, topY + 0.6, bz), ry: ang,
      }));
      add('ice', xform(makeFlutedDrum(rt * 0.68, rt * 0.88, 9, 10, 5, 0.10), {
        ...P(bx, topY + 4.2, bz), ry: ang + 0.3,
      }));
      add('ice', xform(makeSculptedSpire(rt * 0.76, spireH, 10, 6, 0.16, 0.22), {
        ...P(bx, topY + 8.5 + spireH * 0.5, bz), ry: ang,
      }));
      // Secondary flanking crystal needles on each bastion shoulder
      for (const sgn of [-1, 1]) {
        const na = ang + sgn * 0.55;
        const nx = bx + Math.cos(na) * rt * 0.72;
        const nz = bz + Math.sin(na) * rt * 0.72;
        add('ice', xform(makeSculptedSpire(rt * 0.28, spireH * 0.58, 8, 4, 0.14, 0.15), {
          ...P(nx, topY + 3.5 + spireH * 0.28, nz), ry: na,
        }));
      }
      // Flying crystal buttress strut linking outer bastion up to the central citadel
      if (i < 7) {
        const mx = bx * 0.62, mz = bz * 0.62;
        add('iceDeep', xform(new THREE.BoxGeometry(2.8, 14, 9.5), {
          ...P(mx, topY + 3.5, mz), ry: -ang + Math.PI * 0.5, rx: -0.42,
        }));
        add('ice', xform(new THREE.BoxGeometry(1.4, 14.6, 9.8), {
          ...P(mx, topY + 4.3, mz), ry: -ang + Math.PI * 0.5, rx: -0.42,
        }));
      }
    }

    // Faceted ice curtain walls linking the inner citadel ring
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      const wx = Math.cos(a) * 18.5, wz = Math.sin(a) * 18.5;
      addGroundedBox('iceDeep', x, y, z, 14, 3.2, 9.5, wx, wz, { ry: -a + Math.PI * 0.5 });
      add('ice', xform(new THREE.BoxGeometry(14.6, 1.2, 3.8), {
        ...P(wx, 10.0, wz), ry: -a + Math.PI * 0.5,
      }));
      add('ice', xform(makeSculptedSpire(2.4, 10.5, 8, 5, 0.15, 0.18), P(wx, 14.8, wz)));
    }

    // Central tiered crystal keep & crown of soaring needle spires
    add('iceDeep', xform(makeFlutedDrum(10.5, 14.0, 14, 12, 6, 0.10), P(0, 17.5, 0)));
    add('ice', xform(makeFlutedDrum(11.4, 10.8, 1.8, 12, 3, 0.12), P(0, 24.5, 0)));
    add('ice', xform(makeFlutedDrum(7.2, 10.2, 14, 12, 6, 0.11), P(0, 29.8, 0)));
    add('iceDeep', xform(makeFlutedDrum(8.0, 7.4, 1.6, 12, 3, 0.12), P(0, 36.6, 0)));
    const spires = [
      [  0,   0, 44, 7.6,  0.00,  0.00],
      [-10,  -7, 36, 4.8,  0.04, -0.05],
      [ 10,  -8, 38, 5.0,  0.04,  0.05],
      [ -9,   9, 32, 4.4, -0.04, -0.04],
      [ 11,   9, 34, 4.6, -0.04,  0.04],
      [  0, -13, 35, 4.5,  0.06,  0.00],
      [-15,   1, 28, 3.8,  0.00, -0.06],
      [ 15,   1, 27, 3.6,  0.00,  0.06],
    ];
    for (const [sx, sz, h, r, rx, rz] of spires) {
      const hh = h * (0.94 + rng() * 0.12);
      const baseLift = sx === 0 && sz === 0 ? 35.5 : 11.0;
      add('ice', xform(makeSculptedSpire(r, hh, 10, 7, 0.18, 0.26), {
        ...P(sx, baseLift + hh * 0.5, sz), rx, rz, ry: rng() * Math.PI,
      }));
    }

    // Grand stepped glacial causeway & twin crystal gate pylons at the front (+Z)
    for (let i = 0; i < 6; i++) {
      const sz = 20 + i * 3.4;
      const topStep = 9.0 - i * 1.4;
      addGroundedBox('iceDeep', x, y, z, 11.0 - i * 0.7, 3.8, topStep, 0, sz);
      add('ice', xform(new THREE.BoxGeometry(11.4 - i * 0.7, 0.6, 4.0), P(0, topStep + 0.2, sz)));
    }
    addGroundedCol('ice', x, y, z, 2.6, 3.8, 16.0, -7.2, 24, 10);
    addGroundedCol('ice', x, y, z, 2.6, 3.8, 16.0,  7.2, 24, 10);
    add('ice', xform(makeSculptedSpire(3.2, 13, 10, 6, 0.16, 0.20), P(-7.2, 22.5, 24)));
    add('ice', xform(makeSculptedSpire(3.2, 13, 10, 6, 0.16, -0.20), P( 7.2, 22.5, 24)));
  }

  function scarletPalace(x, y, z, rng) {
    const P = at(x, y, z);
    // Grounded dark-stone mountain foundation plinth & corner buttresses anchored into the summit rock
    addGroundedBox('stoneDark', x, y, z, 51.2, 39.2, -0.4, 0, 0);
    add('stone', xform(new THREE.BoxGeometry(52.4, 1.4, 40.4), P(0, -0.3, 0)));
    add('redDark', xform(makeFlutedDrum(21, 24, 5.5, 14, 4, 0.06), P(0, -0.2, 0)));

    // Outer corner bastions & mid-wall stone buttresses anchored into the mountain slope
    for (const [bx, bz] of [[-25, -19], [25, -19], [-25, 19], [25, 19]]) {
      addGroundedCol('stoneDark', x, y, z, 4.4, 5.8, -0.2, bx, bz, 12);
      add('redDark', xform(makeFlutedDrum(3.9, 4.4, 6.5, 12, 4, 0.06), P(bx, 2.8, bz)));
      add('stoneDark', xform(makeFlutedDrum(4.3, 4.0, 1.1, 12, 2, 0.05), P(bx, 5.8, bz)));
      add('red', xform(makeFlutedDrum(3.6, 3.9, 4.5, 12, 4, 0.06), P(bx, 7.6, bz)));
      add('redDark', xform(makeSculptedSpire(4.9, 6.2, 12, 5, 0.08, 0.0, 0.22), P(bx, 12.5, bz)));
      add('gold', xform(makeSculptedSpire(0.85, 2.6, 8, 4, 0.10, 0.0), P(bx, 16.5, bz)));
    }
    for (const [bx, bz] of [[-13, -19.6], [13, -19.6], [-13, 19.6], [13, 19.6], [-25.6, -9], [-25.6, 9], [25.6, -9], [25.6, 9]]) {
      addGroundedCol('stoneDark', x, y, z, 2.1, 3.4, 0.2, bx, bz, 10);
      add('redDark', xform(makeSculptedSpire(2.3, 3.2, 10, 4, 0.06, 0.0, 0.16), P(bx, 1.8, bz)));
    }

    // Central keep with pilasters, corbeled cornice, and upper imperial clerestory pavilion
    add('red', xform(new THREE.BoxGeometry(18, 17, 15), P(0, 9.5, 0)));
    for (const px of [-6, 0, 6]) {
      add('redDark', xform(new THREE.BoxGeometry(1.4, 16.5, 15.8), P(px, 9.5, 0)));
    }
    for (const pz of [-4.5, 4.5]) {
      add('redDark', xform(new THREE.BoxGeometry(18.8, 16.5, 1.4), P(0, 9.5, pz)));
    }
    add('redDark', xform(new THREE.BoxGeometry(19.8, 2.0, 16.8), P(0, 18.5, 0)));
    add('gold', xform(new THREE.BoxGeometry(20.2, 0.65, 17.2), P(0, 19.6, 0)));
    // Upper royal clerestory lantern & pitched palace roof ridge
    add('red', xform(new THREE.BoxGeometry(11.5, 5.2, 9.2), P(0, 22.0, 0)));
    add('redDark', xform(makeSculptedSpire(8.4, 6.2, 4, 5, 0.05, 0.0, 0.26), { ...P(0, 27.2, 0), ry: Math.PI * 0.25 }));
    add('gold', xform(new THREE.BoxGeometry(7.5, 0.9, 0.9), P(0, 29.8, 0)));
    // Warm lit royal lancet windows on the keep
    for (const wx of [-3.2, 3.2]) {
      add('glow', xform(new THREE.BoxGeometry(1.3, 3.2, 15.4), P(wx, 12.5, 0)));
    }
    const cren = [];
    crenellate(cren, 9, 7.5, 20.4, 2.8, 1.4);
    for (const g of cren) add('redDark', xform(g, P(0, 0, 0)));
    // Inner corner towers with fluted drums, machicolated collars, flared roofs, and gold finials
    for (const [tx, tz] of [[-11, -9], [11, -9], [-11, 9], [11, 9]]) {
      add('red', xform(makeFlutedDrum(3.6, 4.3, 23, 14, 6, 0.07), P(tx, 12, tz)));
      add('redDark', xform(makeFlutedDrum(4.2, 3.8, 1.6, 14, 3, 0.08), P(tx, 23.2, tz)));
      add('gold', xform(makeFlutedDrum(4.3, 4.2, 0.55, 14, 2, 0.05), P(tx, 24.1, tz)));
      add('redDark', xform(makeSculptedSpire(5.6, 8.6, 14, 6, 0.09, 0.0, 0.25), P(tx, 28.0, tz)));
      add('gold', xform(makeSculptedSpire(1.1, 3.6, 8, 4, 0.12, 0.0), P(tx, 33.4, tz)));
    }
    // Outer crimson curtain walls seated atop the grounded stone plinth
    add('redDark', xform(new THREE.BoxGeometry(52, 6.2, 2.8), P(0, 1.1, -19)));
    add('redDark', xform(new THREE.BoxGeometry(52, 6.2, 2.8), P(0, 1.1,  19)));
    add('redDark', xform(new THREE.BoxGeometry(2.8, 6.2, 38), P(-25, 1.1, 0)));
    add('redDark', xform(new THREE.BoxGeometry(2.8, 6.2, 38), P( 25, 1.1, 0)));
    add('stone', xform(new THREE.BoxGeometry(52.6, 0.7, 3.3), P(0, 4.1, -19)));
    add('stone', xform(new THREE.BoxGeometry(52.6, 0.7, 3.3), P(0, 4.1,  19)));
    add('stone', xform(new THREE.BoxGeometry(3.3, 0.7, 38.6), P(-25, 4.1, 0)));
    add('stone', xform(new THREE.BoxGeometry(3.3, 0.7, 38.6), P( 25, 4.1, 0)));
    for (let i = -21; i <= 21; i += 3.5) {
      add('red', xform(new THREE.BoxGeometry(1.6, 2.2, 1.6), P(i, 5.1, -19)));
      add('red', xform(new THREE.BoxGeometry(1.6, 2.2, 1.6), P(i, 5.1,  19)));
    }
    for (let i = -15; i <= 15; i += 3.75) {
      add('red', xform(new THREE.BoxGeometry(1.6, 2.2, 1.6), P(-25, 5.1, i)));
      add('red', xform(new THREE.BoxGeometry(1.6, 2.2, 1.6), P( 25, 5.1, i)));
    }
    // Gatehouse with twin flanking barbican turrets & wooden gate
    add('redDark', xform(new THREE.BoxGeometry(9.5, 9.2, 4.2), P(0, 2.8, 19.2)));
    for (const gx of [-5.2, 5.2]) {
      add('red', xform(makeFlutedDrum(1.8, 2.2, 11.0, 10, 4, 0.06), P(gx, 3.8, 20.4)));
      add('redDark', xform(makeSculptedSpire(2.4, 4.2, 10, 4, 0.08, 0.0, 0.20), P(gx, 11.2, 20.4)));
    }
    add('wood', xform(new THREE.BoxGeometry(6, 5.5, 1.6), P(0, 2.2, 20.6)));
  }

  function stronghold(x, y, z, rng) {
    const P = at(x, y, z);
    addGroundedCol('sandDark', x, y, z, 21, 32, 0.5, 0, 0, 12);
    add('sandDark', xform(makeFlutedDrum(19, 23, 5, 12, 4, 0.06), P(0, -1, 0)));
    add('sand', xform(new THREE.BoxGeometry(16, 12, 14), P(0, 6.5, 0)));
    const cren = [];
    crenellate(cren, 8, 7, 13.4, 2.8, 1.4);
    for (const g of cren) add('sandDark', xform(g, P(0, 0, 0)));
    add('sand', xform(makeFlutedDrum(4.6, 5.4, 20, 12, 5, 0.06), P(-10, 10, -7)));
    add('sandDark', xform(makeFlutedDrum(6.2, 5.8, 2.2, 12, 3, 0.08), P(-10, 20.5, -7)));
    // tower top stakes
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add('wood', xform(makeSculptedSpire(0.55, 2.8, 8, 3, 0.08, 0.0), P(-10 + Math.cos(a) * 5.2, 22, -7 + Math.sin(a) * 5.2)));
    }
    // gate + ramp
    add('wood', xform(new THREE.BoxGeometry(5.4, 6, 1.2), P(0, 3, 7.4)));
    addGroundedBox('sandDark', x, y, z, 7.5, 6, 1.2, 0, 10.2);
  }

  function dens(x, y, z, rng) {
    const P = at(x, y, z);
    addGroundedCol('sandDark', x, y, z, 20, 30, 0.2, 0, 0, 12);
    // a huddle of burrow domes and tents
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      const r = 3 + rng() * 12;
      const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
      const s = 2.2 + rng() * 3.4;
      add(rng() > 0.5 ? 'sand' : 'sandDark', xform(
        new THREE.SphereGeometry(s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        P(dx, -0.4, dz)
      ));
      if (i % 2 === 0) {
        add('wood', xform(makeSculptedSpire(s * 0.82, s * 2.1, 10, 4, 0.12, 0.0, 0.18), P(dx + 2.6, s * 1.0, dz - 1.8)));
      }
    }
    // a ring of stakes
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      add('wood', xform(makeSculptedSpire(0.48, 3.5, 8, 3, 0.08, 0.0), {
        ...P(Math.cos(a) * 18, 1.7, Math.sin(a) * 18),
        rz: Math.cos(a) * 0.15,
      }));
    }
    add('sandDark', xform(makeFlutedDrum(2.6, 3.2, 2.6, 10, 3, 0.06), P(0, 1.3, 0)));
  }

  function gate(x, y, z) {
    const P = at(x, y, z);
    addGroundedBox('granite', x, y, z, 19, 17, 1.0, 0, 2.0);
    // a cut-stone doorway into the mountain
    add('stoneDark', xform(new THREE.BoxGeometry(3.2, 15, 3.2), P(-5.6, 7.5, 0)));
    add('stoneDark', xform(new THREE.BoxGeometry(3.2, 15, 3.2), P(5.6, 7.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(3.8, 1.4, 3.8), P(-5.6, 14.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(3.8, 1.4, 3.8), P( 5.6, 14.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(15.5, 3, 3.6), P(0, 15.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(9.5, 2.2, 2.6), P(0, 18, 0)));
    add('stoneDark', xform(new THREE.BoxGeometry(8, 12.4, 1.6), P(0, 6.2, -0.4)));
    for (let i = 0; i < 3; i++) {
      add('stone', xform(new THREE.BoxGeometry(6 + i * 2.4, 0.9, 4 + i * 2), P(0, 0.4, 4 + i * 2.6)));
    }
  }

  function jade(x, y, z) {
    const P = at(x, y, z);
    addGroundedCol('granite', x, y, z, 15.5, 22.0, 0.2, 0, 0, 14);
    add('stoneDark', xform(makeFlutedDrum(13.8, 15.2, 3.2, 14, 3, 0.06), P(0, -1.2, 0)));
    // standing stones around a jade arch
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const h = 4.5 + (i % 3) * 2.4;
      add('stone', xform(new THREE.BoxGeometry(1.7, h, 1.5), P(Math.cos(a) * 14, h / 2, Math.sin(a) * 14), { ry: a }));
    }
    add('stoneDark', xform(makeFlutedDrum(9, 11, 2.4, 14, 3, 0.06), P(0, 0.6, 0)));
    add('jade', xform(makeFlutedDrum(1.8, 2.2, 13, 10, 4, 0.10), P(-4.4, 8.7, 0)));
    add('jade', xform(makeFlutedDrum(1.8, 2.2, 13, 10, 4, 0.10), P( 4.4, 8.7, 0)));
    add('jade', xform(new THREE.BoxGeometry(11.8, 3.0, 3.0), P(0, 16.5, 0)));
    add('jade', xform(makeSculptedSpire(2.2, 4.8, 8, 4, 0.14, 0.15), P(-4.4, 17.6, 0)));
    add('jade', xform(makeSculptedSpire(2.2, 4.8, 8, 4, 0.14, -0.15), P( 4.4, 17.6, 0)));
    add('glow', xform(new THREE.SphereGeometry(1.5, 16, 12), P(0, 11.4, 0)));
  }

  function delta(x, y, z) {
    const P = at(x, y, z);
    // two obelisks on the banks and a bridge across the water
    addGroundedBox('stone', x, y, z, 4.4, 4.4, 2.5, -18, 0);
    add('stone', xform(new THREE.BoxGeometry(2.6, 14, 2.6), P(-18, 9, 0)));
    add('gold', xform(makeSculptedSpire(2.0, 3.6, 8, 4, 0.08, 0.0), P(-18, 17.5, 0)));
    addGroundedBox('stone', x, y, z, 4.4, 4.4, 2.5, 20, 2);
    add('stone', xform(new THREE.BoxGeometry(2.6, 12, 2.6), P(20, 8, 2)));
    add('gold', xform(makeSculptedSpire(2.0, 3.2, 8, 4, 0.08, 0.0), P(20, 15.5, 2)));
    // the bridge runs north-south over the river
    add('stoneDark', xform(new THREE.BoxGeometry(5.0, 1.0, 34), P(0, 5.6, 0)));
    add('stoneDark', xform(new THREE.BoxGeometry(5.0, 7, 2.4), P(0, 2.4, -8)));
    add('stoneDark', xform(new THREE.BoxGeometry(5.0, 7, 2.4), P(0, 2.4, 8)));
  }

  function beacon(x, y, z) {
    const P = at(x, y, z);
    addGroundedCol('granite', x, y, z, 8.5, 14.5, 0.5, 0, 0, 14);
    add('stoneDark', xform(makeFlutedDrum(7, 9, 4, 14, 4, 0.06), P(0, 1, 0)));
    add('stone', xform(makeFlutedDrum(3.2, 4.6, 16, 14, 6, 0.07), P(0, 10, 0)));
    add('red', xform(makeFlutedDrum(4.2, 4.4, 2.2, 14, 3, 0.05), P(0, 17.4, 0)));
    add('stone', xform(makeFlutedDrum(4.2, 4.0, 1.6, 14, 3, 0.06), P(0, 19.4, 0)));
    add('glow', xform(new THREE.SphereGeometry(2.6, 16, 12), P(0, 22.4, 0)));
    add('redDark', xform(makeSculptedSpire(4.8, 6.8, 14, 5, 0.09, 0.0, 0.20), P(0, 26.8, 0)));
  }

  const builders = { icePalace, scarletPalace, stronghold, dens, gate, jade, delta, beacon };
  const rng = mulberry(31);

  // the highest ground under the footprint: a plinth set to the centre height
  // would bury half the building in an uphill slope
  const footprint = (p) => {
    let top = heightAt(p.x, p.z);
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      top = Math.max(top, heightAt(p.x + Math.cos(ang) * 12, p.z + Math.sin(ang) * 12));
    }
    return top;
  };

  const sites = PLACES.map((p) => {
    // sink each plinth a little so a sloped site does not leave a floating skirt
    const y = Math.max(0.8, footprint(p)) - 1.8;
    (builders[p.kind] ?? dens)(p.x, y, p.z, rng);
    return { ...p, y };
  });

  for (const [name, geos] of bucket) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial(MATS[name]));
    mesh.name = `landmark-${name}`;
    mesh.frustumCulled = false;
    group.add(mesh);
  }

  return {
    group,
    sites,
    update() {},
  };
}
