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
function crenellate(out, w, d, y, step = 3.2, size = 1.5) {
  const n = Math.max(2, Math.round((w * 2) / step));
  const m = Math.max(2, Math.round((d * 2) / step));
  for (let i = 0; i < n; i++) {
    const x = -w + (i / (n - 1)) * w * 2;
    out.push(xform(new THREE.BoxGeometry(size, 1.8, 1.2), { x, y, z: -d }));
    out.push(xform(new THREE.BoxGeometry(size, 1.8, 1.2), { x, y, z: d }));
  }
  for (let i = 0; i < m; i++) {
    const z = -d + (i / (m - 1)) * d * 2;
    out.push(xform(new THREE.BoxGeometry(1.2, 1.8, size), { x: -w, y, z }));
    out.push(xform(new THREE.BoxGeometry(1.2, 1.8, size), { x: w, y, z }));
  }
}

export function createLandmarks({ heightAt, quality = 'high' }) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const bucket = new Map();
  for (const k of Object.keys(MATS)) bucket.set(k, []);

  const add = (mat, geo) => bucket.get(mat).push(geo);

  // local placement helper: (dx, dy, dz) relative to the site origin
  const at = (x, y, z) => (dx = 0, dy = 0, dz = 0) => ({ x: x + dx, y: y + dy, z: z + dz });

  function icePalace(x, y, z, rng) {
    const P = at(x, y, z);
    // Tapered glacial sub-shelf tucked inside the 46..54m upper shelf so it anchors
    // into the snow slope without sticking out past the ridge
    add('iceDeep', xform(new THREE.CylinderGeometry(36, 44, 22, 11), P(0, -13.0, 0)));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      add('iceDeep', xform(new THREE.ConeGeometry(8, 28, 5), P(Math.cos(a) * 34, -12, Math.sin(a) * 34)));
    }
    // a wide shelf so the crystal cluster reads as a palace on a glacier, not
    // a handful of shards growing out of a slope
    add('iceDeep', xform(new THREE.CylinderGeometry(46, 54, 7, 11), P(0, -2.4, 0)));
    add('ice', xform(new THREE.CylinderGeometry(34, 42, 5, 11), P(0, 2.4, 0)));
    add('iceDeep', xform(new THREE.CylinderGeometry(30, 38, 9, 9), P(0, -1.5, 0)));
    add('ice', xform(new THREE.CylinderGeometry(21, 25, 5, 9), P(0, 5, 0)));
    // a crown of crystal spires, tallest at the centre
    const spires = [
      [0, 0, 62, 8.0], [-13, -8, 40, 5.2], [12, -10, 44, 5.6], [-11, 12, 34, 4.8],
      [14, 11, 38, 5.2], [1, 18, 30, 4.0], [-19, 2, 27, 3.6], [20, 1, 25, 3.4],
    ];
    for (const [sx, sz, h, r] of spires) {
      const hh = h * (0.9 + rng() * 0.2);
      add('ice', xform(new THREE.ConeGeometry(r, hh, 6), P(sx, 5 + hh / 2, sz)));
    }
    // stair up the front
    for (let i = 0; i < 5; i++) {
      add('iceDeep', xform(new THREE.BoxGeometry(8 - i, 1.2, 2.4), P(0, 0.6 + i * 1.3, 26 + i * 2.2)));
    }
  }

  function scarletPalace(x, y, z, rng) {
    const P = at(x, y, z);
    // Alpine granite crag + deep curtain-wall ramparts and corner bastions anchoring the keep
    add('granite', xform(new THREE.CylinderGeometry(24, 31, 28, 9), P(0, -15, 0)));
    add('redDark', xform(new THREE.CylinderGeometry(23, 27, 10, 8), P(0, -2.5, 0)));
    for (const [bx, bz] of [[-25, -19], [25, -19], [-25, 19], [25, 19]]) {
      add('redDark', xform(new THREE.CylinderGeometry(3.4, 5.2, 24, 7), P(bx, -8, bz)));
    }
    // keep
    add('red', xform(new THREE.BoxGeometry(18, 17, 15), P(0, 9.5, 0)));
    add('redDark', xform(new THREE.BoxGeometry(19.5, 2, 16.5), P(0, 18.5, 0)));
    const cren = [];
    crenellate(cren, 9, 7.5, 20.4, 3.0, 1.5);
    for (const g of cren) add('redDark', xform(g, P(0, 0, 0)));
    // corner towers with conical roofs
    for (const [tx, tz] of [[-11, -9], [11, -9], [-11, 9], [11, 9]]) {
      add('red', xform(new THREE.CylinderGeometry(3.6, 4.2, 23, 8), P(tx, 12, tz)));
      add('redDark', xform(new THREE.ConeGeometry(5.4, 8, 8), P(tx, 27.5, tz)));
      add('gold', xform(new THREE.ConeGeometry(1.0, 3.2, 4), P(tx, 33, tz)));
    }
    // outer curtain walls grounded down into the mountain ridge
    add('redDark', xform(new THREE.BoxGeometry(52, 20, 2.6), P(0, -6, -19)));
    add('redDark', xform(new THREE.BoxGeometry(52, 20, 2.6), P(0, -6, 19)));
    add('redDark', xform(new THREE.BoxGeometry(2.6, 20, 38), P(-25, -6, 0)));
    add('redDark', xform(new THREE.BoxGeometry(2.6, 20, 38), P(25, -6, 0)));
    for (let i = -10; i <= 10; i += 3.4) {
      add('red', xform(new THREE.BoxGeometry(1.6, 2.4, 1.6), P(i, 5.2, -19)));
      add('red', xform(new THREE.BoxGeometry(1.6, 2.4, 1.6), P(i, 5.2, 19)));
    }
    // gate
    add('wood', xform(new THREE.BoxGeometry(6, 5.5, 1.4), P(0, 2.8, 19.6)));
  }

  function stronghold(x, y, z, rng) {
    const P = at(x, y, z);
    add('sandDark', xform(new THREE.CylinderGeometry(21, 32, 36, 8), P(0, -18.5, 0)));
    add('sandDark', xform(new THREE.CylinderGeometry(19, 23, 5, 7), P(0, -1, 0)));
    add('sand', xform(new THREE.BoxGeometry(16, 12, 14), P(0, 6.5, 0)));
    const cren = [];
    crenellate(cren, 8, 7, 13.4, 2.8, 1.4);
    for (const g of cren) add('sandDark', xform(g, P(0, 0, 0)));
    add('sand', xform(new THREE.CylinderGeometry(4.6, 5.4, 20, 8), P(-10, 10, -7)));
    add('sandDark', xform(new THREE.CylinderGeometry(6, 6, 2, 8), P(-10, 20.5, -7)));
    // tower top stakes
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add('wood', xform(new THREE.ConeGeometry(0.5, 2.6, 4), P(-10 + Math.cos(a) * 5.2, 22, -7 + Math.sin(a) * 5.2)));
    }
    // gate + ramp
    add('wood', xform(new THREE.BoxGeometry(5.4, 6, 1.2), P(0, 3, 7.4)));
    add('sandDark', xform(new THREE.BoxGeometry(7.5, 1.2, 6), P(0, 0.6, 10.2)));
  }

  function dens(x, y, z, rng) {
    const P = at(x, y, z);
    add('sandDark', xform(new THREE.CylinderGeometry(20, 30, 32, 9), P(0, -16.2, 0)));
    // a huddle of burrow domes and tents
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      const r = 3 + rng() * 12;
      const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
      const s = 2.2 + rng() * 3.4;
      add(rng() > 0.5 ? 'sand' : 'sandDark', xform(
        new THREE.SphereGeometry(s, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
        P(dx, -0.4, dz)
      ));
      if (i % 2 === 0) {
        add('wood', xform(new THREE.ConeGeometry(s * 0.8, s * 2.1, 6), P(dx + 2.6, s * 1.0, dz - 1.8)));
      }
    }
    // a ring of stakes
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      add('wood', xform(new THREE.ConeGeometry(0.45, 3.4, 4), {
        ...P(Math.cos(a) * 18, 1.7, Math.sin(a) * 18),
        rz: Math.cos(a) * 0.15,
      }));
    }
    add('sandDark', xform(new THREE.CylinderGeometry(2.6, 3.2, 2.6, 6), P(0, 1.3, 0)));
  }

  function gate(x, y, z) {
    const P = at(x, y, z);
    add('granite', xform(new THREE.BoxGeometry(17, 26, 15), P(0, -12.8, 3.0)));
    // a cut-stone doorway into the mountain
    add('stoneDark', xform(new THREE.BoxGeometry(3.2, 15, 3.2), P(-5.6, 7.5, 0)));
    add('stoneDark', xform(new THREE.BoxGeometry(3.2, 15, 3.2), P(5.6, 7.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(15.5, 3, 3.6), P(0, 15.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(9.5, 2.2, 2.6), P(0, 18, 0)));
    add('stoneDark', xform(new THREE.BoxGeometry(8, 12.4, 1.6), P(0, 6.2, -0.4)));
    for (let i = 0; i < 3; i++) {
      add('stone', xform(new THREE.BoxGeometry(6 + i * 2.4, 0.9, 4 + i * 2), P(0, 0.4, 4 + i * 2.6)));
    }
  }

  function jade(x, y, z) {
    const P = at(x, y, z);
    add('granite', xform(new THREE.CylinderGeometry(14.2, 19.0, 22, 9), P(0, -11.2, 0)));
    add('stoneDark', xform(new THREE.CylinderGeometry(13.8, 15.2, 3.2, 9), P(0, -1.2, 0)));
    // standing stones around a jade arch
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const h = 4.5 + (i % 3) * 2.4;
      add('stone', xform(new THREE.BoxGeometry(1.7, h, 1.5), P(Math.cos(a) * 14, h / 2, Math.sin(a) * 14), { ry: a }));
    }
    add('stoneDark', xform(new THREE.CylinderGeometry(9, 11, 2.4, 9), P(0, 0.6, 0)));
    add('jade', xform(new THREE.BoxGeometry(3.0, 13, 3.0), P(-4.4, 8.7, 0)));
    add('jade', xform(new THREE.BoxGeometry(3.0, 13, 3.0), P(4.4, 8.7, 0)));
    add('jade', xform(new THREE.BoxGeometry(11.8, 3.0, 3.0), P(0, 16.5, 0)));
    add('glow', xform(new THREE.SphereGeometry(1.4, 10, 8), P(0, 11.4, 0)));
  }

  function delta(x, y, z) {
    const P = at(x, y, z);
    // two obelisks on the banks and a bridge across the water
    add('stone', xform(new THREE.BoxGeometry(4, 3, 4), P(-18, 1, 0)));
    add('stone', xform(new THREE.BoxGeometry(2.6, 14, 2.6), P(-18, 9, 0)));
    add('gold', xform(new THREE.ConeGeometry(1.9, 3.4, 4), P(-18, 17.5, 0)));
    add('stone', xform(new THREE.BoxGeometry(4, 3, 4), P(20, 1, 2)));
    add('stone', xform(new THREE.BoxGeometry(2.6, 12, 2.6), P(20, 8, 2)));
    add('gold', xform(new THREE.ConeGeometry(1.9, 3.0, 4), P(20, 15.5, 2)));
    // the bridge runs north-south over the river
    add('stoneDark', xform(new THREE.BoxGeometry(5.0, 1.0, 34), P(0, 5.6, 0)));
    add('stoneDark', xform(new THREE.BoxGeometry(5.0, 7, 2.4), P(0, 2.4, -8)));
    add('stoneDark', xform(new THREE.BoxGeometry(5.0, 7, 2.4), P(0, 2.4, 8)));
  }

  function beacon(x, y, z) {
    const P = at(x, y, z);
    add('granite', xform(new THREE.CylinderGeometry(8.2, 13.5, 22, 9), P(0, -10.5, 0)));
    add('stoneDark', xform(new THREE.CylinderGeometry(7, 9, 4, 9), P(0, 1, 0)));
    add('stone', xform(new THREE.CylinderGeometry(3.2, 4.6, 16, 9), P(0, 10, 0)));
    add('red', xform(new THREE.CylinderGeometry(4.2, 4.4, 2.2, 9), P(0, 17.4, 0)));
    add('stone', xform(new THREE.CylinderGeometry(4, 4, 1.6, 9), P(0, 19.4, 0)));
    add('glow', xform(new THREE.SphereGeometry(2.6, 10, 8), P(0, 22.4, 0)));
    add('redDark', xform(new THREE.ConeGeometry(4.6, 6.5, 9), P(0, 26.8, 0)));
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
