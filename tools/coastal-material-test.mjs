import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCoastalMaterial } from '../src/world/coastal-material.js';
import { getRockPbrTextures } from '../src/rendering/environment.js';

// Exercise real triangle rasterization, not a hardcoded round footprint.
const terrain = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshStandardMaterial());
const groundTexture = new THREE.DataTexture(new Uint8Array(16), 2, 2);
terrain.userData.shore = { texture: groundTexture, bounds: new THREE.Vector4(-100, -100, 200, 200) };
const contact = createCoastalMaterial(terrain);
const group = new THREE.Group();
const rock = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 6), new THREE.MeshStandardMaterial());
rock.position.set(31, 3, 47);
rock.rotation.y = 0.35;
group.add(rock);
const original = Array.from(rock.geometry.attributes.position.array);
contact.settle(group, () => 0);
const mask = group.userData.contactTexture;
assert.equal(mask.image.width, 256);
assert(mask.image.data.some((v, i) => i % 4 === 0 && v === 0), 'triangle footprint produces occupied samples');
assert.equal(mask.image.data[0], 255, 'far margin remains unaffected');
assert(mask.image.data.some((v, i) => i % 4 === 0 && v > 0 && v < 255), 'outward distances produce a soft apron');
assert.deepEqual(Array.from(rock.geometry.attributes.position.array), original, 'positions stay exact');
let disposed = 0;
let borrowedDisposals = 0;
for (const texture of [groundTexture, ...Object.values(getRockPbrTextures())])
  texture.addEventListener('dispose', () => borrowedDisposals++);
mask.addEventListener('dispose', () => disposed++);
contact.dispose();
assert.equal(disposed, 1);
assert.equal(borrowedDisposals, 0, 'coast must not dispose borrowed terrain/PBR textures');
// A fully buried asset must not stain the surface.
const buried = createCoastalMaterial(terrain);
rock.position.y = -10;
buried.settle(group, () => 0);
assert(group.userData.contactTexture.image.data.every((v, i) => i % 4 !== 0 || v === 255));
buried.dispose();
console.log(JSON.stringify({ passed: true, checks: ['triangle-footprint', 'unaffected-margin', 'distance-falloff', 'unchanged-geometry', 'owned-mask-disposal', 'borrowed-textures-retained', 'buried-rock-no-apron'] }));
