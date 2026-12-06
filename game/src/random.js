// A small seeded random number generator (mulberry32): the same seed gives
// the same belt, which is what makes the world and the screenshot scenes
// repeatable from one run to the next.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A bell-shaped value near 0 (the sum of three uniforms, centred). */
export function gauss(random) {
  return (random() + random() + random() - 1.5) / 1.5;
}

/** An integer in [min, max] from the same seeded stream. */
export function intIn(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
