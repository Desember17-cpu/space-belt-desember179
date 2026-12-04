// asteroids.js — sabuk asteroid "SABUK KERTAS": bangkitan ber-seed, nama, kadar ore,
// motherlode (kadar 90%+) dan artefak kuno. Tiga kerapatan sabuk: JARANG -> PADAT -> BADAI.
// Makin jauh dari depot, kadar makin kaya tapi tabrakan makin sering.

import { mulberry32, range, pick } from './rng.js';

export const BELT = { width: 4200, height: 2400 };

const NAMES_A = ['Batu', 'Kerikil', 'Bongkah', 'Gumpal', 'Pecah'];
const NAMES_B = ['117-A', '042-C', '209-B', '318-D', '077-A', '501-F', '233-E', '164-B'];

const TYPES = [
  { kind: 'batu', color: '#8a7a66', vein: '#6b5d4c' },
  { kind: 'besi', color: '#7d838f', vein: '#aab2c0' },
  { kind: 'es', color: '#9fc4d4', vein: '#d8eef7' },
  { kind: 'emas', color: '#a98c4f', vein: '#ffd27a' },
];

// Kerapatan sabuk menurut jarak x dari depot (x=0): 3 zona.
export function beltZone(x) {
  if (x < 1400) return { name: 'JARANG', density: 1, gradeBonus: 0, danger: 0.4 };
  if (x < 2800) return { name: 'PADAT', density: 2, gradeBonus: 14, danger: 1.0 };
  return { name: 'BADAI BATU', density: 3, gradeBonus: 26, danger: 1.9 };
}

export function makeAsteroid(rnd, i, x, y) {
  const zone = beltZone(x);
  const type = pick(rnd, TYPES);
  const r = range(rnd, 18, 64);
  // Kadar ore: basis 25-70%, bonus zona jauh, motherlode dipaksa di satu batu.
  let grade = Math.round(range(rnd, 25, 70) + zone.gradeBonus);
  if (grade > 96) grade = 96;
  const verts = [];
  const n = 9 + Math.floor(rnd() * 4);
  for (let k = 0; k < n; k++) {
    verts.push(range(rnd, 0.72, 1.18));
  }
  return {
    id: i,
    name: `${pick(rnd, NAMES_A)} ${pick(rnd, NAMES_B)}`,
    kind: type.kind,
    color: type.color,
    vein: type.vein,
    x, y, r,
    verts,
    rot: range(rnd, 0, Math.PI * 2),
    spin: range(rnd, -0.25, 0.25),
    grade,
    oreLeft: Math.round(r * 1.6), // ton ore yang bisa dibor dari batu ini
    oreMax: Math.round(r * 1.6),
    drilled: 0,
    motherlode: false,
    artifact: false,
    scanned: false,
    hitFlash: 0,
  };
}

export function generateBelt(seed) {
  const rnd = mulberry32(seed);
  const rocks = [];
  let i = 0;
  // Zona JARANG: 16 batu tersebar. Zona PADAT: 26 batu. Zona BADAI: 30 batu rapat.
  const zones = [
    { x0: 180, x1: 1350, count: 16 },
    { x0: 1450, x1: 2750, count: 26 },
    { x0: 2850, x1: 4050, count: 30 },
  ];
  for (const z of zones) {
    for (let k = 0; k < z.count; k++) {
      const x = range(rnd, z.x0, z.x1);
      const y = range(rnd, 150, 2250);
      rocks.push(makeAsteroid(rnd, i++, x, y));
    }
  }
  // Motherlode: batu emas kadar 94% di zona BADAI — hadiah terjauh.
  const ml = rocks[rocks.length - 3];
  ml.motherlode = true;
  ml.grade = 94;
  ml.kind = 'emas';
  ml.color = '#a98c4f';
  ml.vein = '#ffd27a';
  ml.name = 'Batu 999-M';
  // Artefak kuno tersembunyi di satu batu zona PADAT.
  const art = rocks[34];
  art.artifact = true;
  art.name = 'Batu 313-X';
  return rocks;
}

// Batu terdekat dari titik (untuk drill + tabrakan).
export function nearestRock(rocks, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const rock of rocks) {
    const d = Math.hypot(rock.x - x, rock.y - y) - rock.r;
    if (d < bestD) { bestD = d; best = rock; }
  }
  return best;
}

export function updateRocks(rocks, dt) {
  for (const rock of rocks) {
    rock.rot += rock.spin * dt;
    if (rock.hitFlash > 0) rock.hitFlash -= dt * 3;
  }
}
