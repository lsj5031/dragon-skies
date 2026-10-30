import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeSpire, makeSurfContactGeometry } from '../src/world/rocks.js';

const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
function check(rock) {
  const geometry = makeSurfContactGeometry(rock);
  assert(geometry, 'a sea-level intersection must produce a contact ribbon');
  const positions = geometry.attributes.position;
  const segments = geometry.userData.contactSegments;
  assert.equal(positions.count, (segments + 1) * 4);
  assert.equal(geometry.index.count, segments * 3 * 6);
  assert([...positions.array].every(Number.isFinite), 'all vertices must be finite');
  const origin = rock.getWorldPosition(new THREE.Vector3());
  origin.y = 0;
  const ray = new THREE.Raycaster();
  for (let i = 0; i < segments; i++) {
    const contact = new THREE.Vector3().fromBufferAttribute(positions, segments + 1 + i);
    const direction = contact.clone().sub(origin).normalize();
    ray.set(origin, direction);
    const hits = ray.intersectObject(rock, false);
    assert(hits.length, 'contact direction must intersect the source rock');
    const distance = Math.max(...hits.map(hit => hit.distance));
    assert(Math.abs(origin.distanceTo(contact) - distance) < 0.002,
      'the ribbon contact row must match the outermost actual triangle intersection');
    const outer = new THREE.Vector3().fromBufferAttribute(positions, 3 * (segments + 1) + i);
    assert(outer.distanceTo(contact) <= 4.801, 'foam must stay within 4.8m of contact');
  }
  geometry.dispose();
}

const parent = new THREE.Group();
parent.position.set(30, 0, -20);
parent.rotation.y = 0.4;
const box = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), material);
box.position.set(9, 0.3, 12);
box.rotation.y = 0.7;
box.scale.set(3, 2, 1.5);
parent.add(box);
check(box);
const spire = new THREE.Mesh(makeSpire({ seed: 17, height: 90, baseRadius: 22 }), material);
spire.position.set(-90, 0, 40);
spire.rotation.y = 0.9;
check(spire);
box.position.y = 100;
assert.equal(makeSurfContactGeometry(box), null, 'no detached foam for an emerged rock');
box.geometry.dispose();
spire.geometry.dispose();
material.dispose();
console.log('PASS transformed box, actual spire contact, bounded width, finite topology, no-contact case');
