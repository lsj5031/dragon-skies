import * as THREE from 'three';
import { EGG_SPOTS, REGIONS } from './places.js';

/**
 * One egg per kingdom, hidden on the ground and marked by a thin column of
 * light so a small dragon can spot one from the air. Fly close and press G.
 */

// A normal cruise is ~60m above terrain. A deliberate grab should not require
// landing. Eligibility is measured at the key press, not along a flight trail.
export const PICKUP_RADIUS = 42;
export const PICKUP_HEIGHT = 85;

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
  // The count is read every fixed step by the HUD and by discovery, so keep it
  // as a number instead of filtering the roster on each read.
  let collectedCount = 0;
  function nearest(pos, eligibleOnly) {
    let best = null, distance = Infinity;
    for (const egg of eggs) {
      if (egg.collected) continue;
      const d = Math.hypot(pos.x - egg.x, pos.z - egg.z);
      if (d > (eligibleOnly ? PICKUP_RADIUS : 180) ||
        (eligibleOnly && Math.abs(pos.y - egg.homeY) > PICKUP_HEIGHT)) continue;
      // Strict comparison preserves catalog order for exact-distance ties.
      if (d < distance) { best = egg; distance = d; }
    }
    return best ? { egg: best, distance, heightDelta: pos.y - best.homeY } : null;
  }
  return {
    group,
    eggs,
    get collected() { return collectedCount; },
    get total() { return eggs.length; },
    grab(pos) {
      const target = nearest(pos, true)?.egg;
      if (!target) return null;
      target.collected = true;
      target.group.visible = false;
      collectedCount++;
      return target;
    },
    nearby(pos) {
      return nearest(pos, true) ?? nearest(pos, false);
    },
    /**
     * @param {number} dt
     */
    update(dt) {
      t += dt;
      for (const e of eggs) {
        if (e.collected) continue;
        e.group.position.y = e.homeY + Math.sin(t * 1.5 + e.phase) * 0.55;
        e.group.rotation.y += dt * 0.6;
        e.halo.scale.setScalar(1 + Math.sin(t * 2.1 + e.phase) * 0.08);
        e.beam.material.opacity = 0.035 + 0.025 * (0.5 + 0.5 * Math.sin(t * 1.1 + e.phase));
      }
    },
  };
}
