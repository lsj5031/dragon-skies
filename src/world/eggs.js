import * as THREE from 'three';
import { EGG_SPOTS, REGIONS } from './places.js';

/**
 * One egg per kingdom, hidden on the ground and marked by a thin column of
 * light so a small dragon can spot one from the air. Fly close to collect.
 */

// Pickup volume, not the egg's own size. A dragon is 13 m across the wings and
// cruises at 12–20 m/s, so a 13 m sphere around a *ground* egg gave barely a
// second inside the trigger — and the flight floor keeps the body 3.3 m above
// the egg even on a perfect pass. A squat cylinder is forgiving on altitude
// (the egg is meant to be spotted from the air) without making a 1.7 km map
// collect itself.
const GRAB_RADIUS = 26;
const GRAB_HEIGHT = 20;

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
  return {
    group,
    eggs,
    get collected() { return eggs.filter((e) => e.collected).length; },
    get total() { return eggs.length; },
    /**
     * @param {number} dt
     * @param {THREE.Vector3} pos dragon position
     * @param {(egg:object)=>void} onCollect
     */
    update(dt, pos, onCollect) {
      t += dt;
      for (const e of eggs) {
        if (e.collected) continue;
        e.group.position.y = e.homeY + Math.sin(t * 1.5 + e.phase) * 0.55;
        e.group.rotation.y += dt * 0.6;
        e.halo.scale.setScalar(1 + Math.sin(t * 2.1 + e.phase) * 0.08);
        e.beam.material.opacity = 0.035 + 0.025 * (0.5 + 0.5 * Math.sin(t * 1.1 + e.phase));
        if (pos) {
          const dx = pos.x - e.group.position.x;
          const dz = pos.z - e.group.position.z;
          const dy = pos.y - e.group.position.y;
          if (dx * dx + dz * dz > GRAB_RADIUS * GRAB_RADIUS || Math.abs(dy) > GRAB_HEIGHT) continue;
          e.collected = true;
          e.group.visible = false;
          onCollect?.(e);
        }
      }
    },
  };
}
