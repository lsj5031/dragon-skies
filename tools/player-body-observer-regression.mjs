import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { observePlayerBody } from './player-body-observer.mjs';

const player = { position: [0, 0, 0], contact: true };
const flock = { position: [1000, 0, 0], contact: false };
let legacy = false;
const receiver = {
  resolve(actor, dt) {
    assert.equal(this, receiver, 'preserve resolver receiver');
    assert.equal(dt, 1 / 120);
    if (actor.contact) actor.position[0] += .25;
    legacy = actor.contact; // Original wing24 shared last-call flag.
    return actor.contact;
  },
};
const observer = observePlayerBody(receiver, player, () => ({ position: [...player.position] }));
assert.equal(receiver.resolve(player, 1 / 120), true);
assert.equal(receiver.resolve(flock, 1 / 120), false);
const contact = observer.take();
const legacyAfterClearFlock = legacy;
assert.equal(legacy, false, 'negative control reproduces the shared flag losing player contact');
assert.equal(contact.contact, true, 'flock cannot erase player contact');
assert.deepEqual(contact.before.position, [0, 0, 0]);
assert.deepEqual(contact.after.position, [.25, 0, 0]);
assert.deepEqual(contact.correction, [.25, 0, 0]);
assert.equal(contact.sequence, 1);
assert.throws(() => observer.take(), /No unconsumed player/);
player.contact = false;
flock.contact = true;
assert.equal(receiver.resolve(player, 1 / 120), false);
assert.equal(receiver.resolve(flock, 1 / 120), true);
const clear = observer.take();
assert.equal(legacy, true);
assert.equal(clear.contact, false, 'flock cannot manufacture player contact either');
assert.equal(clear.sequence, 2);
assert.deepEqual(clear.correction, [0, 0, 0]);
assert.throws(() => observer.take(), /No unconsumed player/);
const report = { status: 'PASS', kind: 'measurement adapter unit regression, not production geometry',
  legacyLostPlayerContact: !legacyAfterClearFlock && contact.contact,
  contact, clear, controls: ['flock cannot erase contact', 'flock cannot create contact',
    'next player clear replaces contact', 'consume once, fail closed', 'receiver and return preserved'] };
if (process.argv[2]) {
  const out = resolve(process.argv[2]);
  mkdirSync(out, { recursive: true });
  writeFileSync(resolve(out, 'ownership-regression.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(),
    stage: 'first-negative-control-regression-pass' }) + '\n');
}
console.log(JSON.stringify(report));
