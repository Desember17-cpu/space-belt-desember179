// rng.js — seeded random for SABUK BATU (mulberry32, seed tetap 3303).
// Semua keacakan game berasal dari sini: tidak ada Math.random() di logika game,
// supaya dua run dan dua screenshot selalu identik.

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

// Satu generator global game, seed akun 3303.
export const rng = mulberry32(3303);

export function range(rnd, min, max) {
  return min + rnd() * (max - min);
}

export function pick(rnd, list) {
  return list[Math.floor(rnd() * list.length)];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
