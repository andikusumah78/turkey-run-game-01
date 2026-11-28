// A tiny seeded PRNG (mulberry32) so a screenshot staged from a seed always
// shows the same farm, and a run can be replayed exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a PRNG function. */
export function intBetween(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** One of the array's items, picked by a PRNG function. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
