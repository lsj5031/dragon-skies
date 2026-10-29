import * as THREE from 'three';
import { EGG_SPOTS, REGIONS } from './places.js';

/**
 * One egg per kingdom, hidden on the ground and marked by a thin column of
 * light so a small dragon can spot one from the air. Fly close to collect.
 */

// A normal cruise is ~60m above terrain. Eggs should reward a close flyover,
// not require landing or a timed key press. This remains a local cylinder.
export const PICKUP_RADIUS = 42;
export const PICKUP_HEIGHT = 85;

/** Intersect a continuous flight segment with the pickup cylinder. */
export function crossesEgg(from, to, egg) {
  let lo = 0, hi = 1;
  const dy = to.y - from.y;
  if (Math.abs(dy) < 1e-9) {
    if (Math.abs(to.y - egg.homeY) > PICKUP_HEIGHT) return false;
  } else {
    const a = (egg.homeY - PICKUP_HEIGHT - from.y) / dy;
    const b = (egg.homeY + PICKUP_HEIGHT - from.y) / dy;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
    if (lo > hi) return false;
  }
  const dx = to.x - from.x, dz = to.z - from.z, length2 = dx * dx + dz * dz;
  const t = length2 ? Math.max(lo, Math.min(hi,
    ((egg.x - from.x) * dx + (egg.z - from.z) * dz) / length2)) : lo;
  return (from.x + dx * t - egg.x) ** 2 + (from.z + dz * t - egg.z) ** 2 <= PICKUP_RADIUS ** 2;
}

const EGG_COLOUR = {
  ice: '#bfe8ff',
  sky: '#ffd166',
  sand: '#f4b860',
  rainforest: '#8be08a',
  mud: '#e6c58a',
  sea: '#a4e6dc',
  jade: '#7fe0b0',
};

export function createEggs({ heightAt }) {
  const group = new THREE.Group();
  group.name = 'eggs';
  const eggGeo = new THREE.SphereGeometry(1.45, 16, 12);
  eggGeo.scale(1, 1.38, 1);
  const haloGeo = new THREE.SphereGeometry(2.35, 14, 10);
  const beamGeo = new THREE.CylinderGeometry(0.55, 1.5, 44, 10, 1, true);
  beamGeo.translate(0, 22, 0);

  const eggs = EGG_SPOTS.map((spot, i) => {
    const region = REGIONS.find((r) => r.id === spot.region);
    const colour = new THREE.Color(EGG_COLOUR[spot.region] ?? '#ffe6a8');
    const g = new THREE.Group();
    const y = Math.max(1.5, heightAt(spot.x, spot.z)) + 2.2;
    g.position.set(spot.x, y, spot.z);

    const egg = new THREE.Mesh(eggGeo, new THREE.MeshStandardMaterial({
      color: colour, emissive: colour, emissiveIntensity: 0.75,
      roughness: 0.35, metalness: 0.05,
    }));
    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({
      color: colour, transparent: true, opacity: 0.18,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({
      color: colour, transparent: true, opacity: 0.05,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    g.add(egg, halo, beam);
    group.add(g);

    return {
      index: i,
      region: spot.region,
      name: region?.name ?? spot.region,
      x: spot.x, y, z: spot.z,
      group: g, egg, halo, beam,
      homeY: y, phase: i * 1.37,
      collected: false,
    };
  });

  let t = 0;
  let previous = null;
  return {
    group,
    eggs,
    get collected() { return eggs.filter((e) => e.collected).length; },
    get total() { return eggs.length; },
    // A teleport is not a flight segment and must never collect along its path.
    resetTrail() { previous = null; },
    nearby(pos) {
      let best = null, distance = 180;
      for (const egg of eggs) {
        if (egg.collected) continue;
        const d = Math.hypot(pos.x - egg.x, pos.z - egg.z);
        if (d < distance) { best = egg; distance = d; }
      }
      return best ? { distance, heightDelta: pos.y - best.homeY } : null;
    },
    /**
     * @param {number} dt
     * @param {THREE.Vector3} pos dragon position
     */
    update(dt, pos) {
      t += dt;
      for (const e of eggs) {
        if (e.collected) continue;
        e.group.position.y = e.homeY + Math.sin(t * 1.5 + e.phase) * 0.55;
        e.group.rotation.y += dt * 0.6;
        e.halo.scale.setScalar(1 + Math.sin(t * 2.1 + e.phase) * 0.08);
        e.beam.material.opacity = 0.035 + 0.025 * (0.5 + 0.5 * Math.sin(t * 1.1 + e.phase));
        if (pos && crossesEgg(previous ?? pos, pos, e)) {
          e.collected = true;
          e.group.visible = false;
        }
      }
      if (pos) {
        previous ??= new THREE.Vector3();
        previous.copy(pos);
      } else previous = null;
    },
  };
}
