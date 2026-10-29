import assert from 'node:assert/strict';
import { createEggs } from '../src/world/eggs.js';
const world = createEggs({ heightAt: () => 10 }), egg = world.eggs[3];
const at = (x, y, z = 0) => ({ x: egg.x + x, y: egg.homeY + y, z: egg.z + z });
world.update(1, at(0, 64, 100));
world.update(1, at(0, 64, -100));
world.update(1, at(0, 64));
assert.equal(world.collected, 0, 'crossings and staying nearby never auto-collect');
assert.equal(world.grab(at(42.01, 64)), null, 'horizontal distance remains bounded');
assert.equal(world.grab(at(0, 85.01)), null, 'high grabs rejected');
assert.equal(world.grab(at(0, -85.01)), null, 'low grabs rejected');
assert.equal(world.grab(at(42, 85)), egg, 'inclusive horizontal/height boundary');
assert.equal(world.grab(at(0, 64)), null, 'already collected eggs never count twice');
assert.equal(world.collected, 1);
assert.equal(egg.group.visible, false);
assert.equal(world.nearby(at(0, 64)), null, 'collected egg is no longer offered');
const pos = { x: 0, y: 64, z: 0 };
for (const [i, x, homeY] of [[0, 1, 200], [1, 10, 0], [2, -10, 0]]) {
  Object.assign(world.eggs[i], { x, z: 0, homeY });
}
assert.equal(world.nearby(pos).egg.index, 1, 'eligible hint wins over closer but too-high egg');
assert.equal(world.grab(pos).index, 1, 'nearest eligible with stable catalog-order tie');
assert.equal(world.collected, 2, 'one grab collects at most one');
assert.equal(world.grab(pos).index, 2);
console.log('PASS active grab boundaries, no automatic crossing, nearest eligible/tie, once-only and hint removal');
