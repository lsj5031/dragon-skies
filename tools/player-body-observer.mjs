// Evidence adapter only. Shared collision.resolve also serves the distant flock.
export function observePlayerBody(collision, player, sample) {
  const resolve = collision.resolve;
  let latest = null, sequence = 0;
  collision.resolve = function (...args) {
    if (args[0] !== player) return resolve.apply(this, args);
    const before = sample();
    const result = resolve.apply(this, args);
    const after = sample();
    latest = { sequence: ++sequence, before, after, contact: !!result,
      correction: after.position.map((v, i) => v - before.position[i]) };
    return result;
  };
  return {
    take() {
      const record = latest;
      latest = null;
      if (!record) throw Error('No unconsumed player body resolution for this posed response');
      return record;
    },
  };
}
