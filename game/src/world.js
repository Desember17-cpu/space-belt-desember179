// The game's rules and state, with no drawing and no browser in it: the
// mining ship, the asteroid belt, the motherlode, the bank station, the
// discovery sites, scanning, drilling, fuel, hull, time and the mission
// target. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens.
// Nothing here allocates after createWorld returns, and every random choice
// comes from the seeded stream, so a reset world is byte-for-byte the same.

import {
  BELT, DENSE_ZONE, FUEL_CELLS, GOLD, MISSION_TIME, MOTHERLODE, ROCK_COLORS,
  SHIP, SITES, STATION, TARGET_CREDITS, VIEW, WORLD,
} from './config.js';
import { createRandom, gauss, intIn } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_DISCOVER = 2;
export const EVENT_DEPOSIT = 4;
export const EVENT_OVER = 8;
export const EVENT_DEPLETED = 16;

const STAR_LAYERS = [0.3, 0.55, 0.85];
const PARTICLE_POOL = 240;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** The belt's centre line: a slow diagonal from the upper left to the lower right. */
function beltCentreY(x) {
  return 620 + (x - BELT.xMin) * (460 / (BELT.xMax - BELT.xMin));
}

export function createWorld(seed) {
  const ship = {
    x: 0, y: 0, vx: 0, vy: 0, angle: 0,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax, ore: 0, credits: 0,
    drilling: false, drillRock: null, thrusting: false,
    scanPulse: 0, scanCooldown: 0, invulnerable: 0,
  };
  const state = {
    ship, rocks: [], sites: [], stars: [], nebulae: [], pickups: [], particles: [],
    log: [], elapsed: 0, deposited: 0, bonus: 0, discoveries: 0,
    over: false, overReason: '', won: false,
    banner: '', bannerT: 0, bannerKind: '',
    camera: { x: WORLD.width / 2, y: WORLD.height / 2, zoom: 1 },
    inDenseZone: false, depositFlash: 0,
  };

  function buildStars(random) {
    state.stars = [];
    for (let layer = 0; layer < STAR_LAYERS.length; layer += 1) {
      const count = 130 - layer * 30;
      for (let i = 0; i < count; i += 1) {
        state.stars.push({
          x: random() * WORLD.width, y: random() * WORLD.height,
          layer, size: 0.6 + random() * 1.7, twinkle: random() * Math.PI * 2,
        });
      }
    }
  }

  function buildNebulae(random) {
    state.nebulae = [];
    const spots = [
      [500, 300, 420], [1900, 500, 520], [1200, 1250, 460],
      [2250, 1100, 380], [800, 900, 300], [1600, 200, 340],
    ];
    for (const [x, y, r] of spots) {
      state.nebulae.push({ x, y, r: r * (0.85 + random() * 0.3), hue: Math.floor(random() * 3) });
    }
  }

  function buildRocks(random) {
    state.rocks = [];
    let placed = 0;
    let guard = 0;
    while (placed < BELT.rocks && guard < BELT.rocks * 40) {
      guard += 1;
      const x = BELT.xMin + random() * (BELT.xMax - BELT.xMin);
      const y = beltCentreY(x) + gauss(random) * 280;
      if (y < 140 || y > WORLD.height - 90) continue;
      if (dist(x, y, STATION.x, STATION.y) < 300) continue;
      if (dist(x, y, MOTHERLODE.x, MOTHERLODE.y) < 300) continue;
      if (dist(x, y, 480, 1000) < 150) continue;
      let crowded = false;
      for (let i = 0; i < state.rocks.length; i += 1) {
        const other = state.rocks[i];
        if (dist(x, y, other.x, other.y) < (other.r + 46) * 0.9) { crowded = true; break; }
      }
      if (crowded) continue;
      const inDense = ((x - DENSE_ZONE.x) / DENSE_ZONE.rx) ** 2 + ((y - DENSE_ZONE.y) / DENSE_ZONE.ry) ** 2 < 1;
      const depth = clamp((x - BELT.xMin) / (BELT.xMax - BELT.xMin), 0, 1);
      const r = 14 + random() * random() * 52;
      const points = [];
      const count = 9;
      for (let i = 0; i < count; i += 1) points.push(0.76 + random() * 0.42);
      const craters = [];
      const craterCount = intIn(random, 0, 4);
      for (let i = 0; i < craterCount; i += 1) {
        const a = random() * Math.PI * 2;
        const d = random() * 0.5;
        craters.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: 0.12 + random() * 0.18 });
      }
      const ore = Math.round((10 + depth * 46 + (inDense ? 22 : 0)) * (0.7 + random() * 0.6));
      state.rocks.push({
        x, y, r, points, craters, color: Math.floor(random() * ROCK_COLORS.length),
        ore, mined: 0, scanned: false, scanT: 0, depleted: false,
        spin: (random() - 0.5) * 0.25, angle: random() * Math.PI * 2,
        vx: (random() - 0.5) * 3, vy: (random() - 0.5) * 3,
      });
      placed += 1;
    }
    // The hero rock: bigger than any belt rock, veined with gold, ringed.
    const heroPoints = [];
    for (let i = 0; i < 11; i += 1) heroPoints.push(0.82 + random() * 0.3);
    const heroCraters = [];
    for (let i = 0; i < 6; i += 1) {
      const a = random() * Math.PI * 2;
      const d = random() * 0.55;
      heroCraters.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: 0.1 + random() * 0.14 });
    }
    state.rocks.push({
      x: MOTHERLODE.x, y: MOTHERLODE.y, r: MOTHERLODE.radius, points: heroPoints,
      craters: heroCraters, color: 1, ore: MOTHERLODE.ore, mined: 0,
      scanned: false, scanT: 0, depleted: false, spin: 0.05, angle: 0.4,
      vx: 0, vy: 0, hero: true,
    });
  }

  function buildSites(random) {
    state.sites = SITES.map((site) => ({
      ...site, discovered: false, spin: random() * Math.PI * 2,
    }));
  }

  function buildPickups() {
    state.pickups = FUEL_CELLS.map((cell) => ({ ...cell, taken: false }));
  }

  function buildParticles() {
    state.particles = [];
    for (let i = 0; i < PARTICLE_POOL; i += 1) {
      state.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#fff' });
    }
  }

  function freeParticle() {
    for (let i = 0; i < state.particles.length; i += 1) {
      if (!state.particles[i].active) return state.particles[i];
    }
    return null;
  }

  function spawnParticle(x, y, vx, vy, life, size, color) {
    const p = freeParticle();
    if (p === null) return;
    p.active = true;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = life; p.maxLife = life; p.size = size; p.color = color;
  }

  /** Mission clock, mm:ss of elapsed time, for log stamps. */
  function clock() {
    const s = Math.floor(state.elapsed);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function log(text) {
    state.log.push({ clock: clock(), text });
    if (state.log.length > 30) state.log.shift();
  }

  function banner(text, kind) {
    state.banner = text;
    state.bannerKind = kind || 'discover';
    state.bannerT = 4.5;
  }

  function discover(site) {
    if (site.discovered) return 0;
    site.discovered = true;
    state.discoveries += 1;
    state.bonus += site.bonus;
    ship.credits += site.bonus;
    log(`${site.name} ditemukan — bonus +${site.bonus} kredit`);
    banner(`PENEMUAN BARU: ${site.name}`, 'discover');
    return EVENT_DISCOVER;
  }

  function discoverMotherlode(rock) {
    if (rock.found) return 0;
    rock.found = true;
    state.discoveries += 1;
    state.bonus += 100;
    ship.credits += 100;
    log('MOTHERLODE ditemukan — urat emas 400');
    banner('PENEMUAN BARU: MOTHERLODE — URAT EMAS 400', 'motherlode');
    return EVENT_DISCOVER;
  }

  /** Rebuild the whole world from the seed: a reset world is the same world. */
  function reset() {
    const random = createRandom(seed);
    ship.x = 480; ship.y = 1000; ship.vx = 0; ship.vy = 0; ship.angle = -0.3;
    ship.fuel = SHIP.fuelMax; ship.hull = SHIP.hullMax; ship.ore = 0; ship.credits = 0;
    ship.drilling = false; ship.drillRock = null; ship.thrusting = false;
    ship.scanPulse = 0; ship.scanCooldown = 0; ship.invulnerable = 0;
    state.log = [];
    state.elapsed = 0; state.deposited = 0; state.bonus = 0; state.discoveries = 0;
    state.over = false; state.overReason = ''; state.won = false;
    state.banner = ''; state.bannerT = 0; state.bannerKind = '';
    state.camera = { x: 480, y: 1000, zoom: 1 };
    state.inDenseZone = false; state.depositFlash = 0;
    buildStars(random);
    buildNebulae(random);
    buildRocks(random);
    buildSites(random);
    buildPickups();
    buildParticles();
    log('Misi dimulai — setor 500 kredit di Bank sebelum waktu habis');
    log('Pindai sabuk dengan E, bor dengan TAHAN SPASI');
  }

  function nearestRock(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < state.rocks.length; i += 1) {
      const rock = state.rocks[i];
      const d = dist(ship.x, ship.y, rock.x, rock.y) - rock.r;
      if (d < bestD) { bestD = d; best = rock; }
    }
    return best;
  }

  /**
   * One fixed step. `ctrl` is { ax, ay, drill, scan }: the thrust direction
   * (-1..1 each way), whether the drill is held, and whether scan was
   * pressed this step. Returns bit flags for what happened.
   */
  function step(dt, ctrl) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    const timeLeft = MISSION_TIME - state.elapsed;
    if (timeLeft <= 0) {
      state.over = true;
      state.overReason = 'time';
      state.won = ship.credits >= TARGET_CREDITS;
      return EVENT_OVER;
    }

    // --- ship: thrust, turn, drift -------------------------------------
    const thrusting = (ctrl.ax !== 0 || ctrl.ay !== 0) && ship.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      const want = Math.atan2(ctrl.ay, ctrl.ax);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += clamp(diff, -SHIP.turnRate * dt, SHIP.turnRate * dt);
      const mag = Math.hypot(ctrl.ax, ctrl.ay) || 1;
      ship.vx += (ctrl.ax / mag) * SHIP.thrust * dt;
      ship.vy += (ctrl.ay / mag) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelDrain * dt);
      const back = ship.angle + Math.PI;
      const jitter = Math.sin(state.elapsed * 47) * 24;
      spawnParticle(
        ship.x + Math.cos(back) * 22, ship.y + Math.sin(back) * 22,
        Math.cos(back) * 90 + jitter - ship.vx * 0.2,
        Math.sin(back) * 90 + jitter - ship.vy * 0.2,
        0.35, 2.5, '#7fb7ff',
      );
    }
    const drag = 1 - SHIP.drag * dt;
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (ship.invulnerable > 0) ship.invulnerable -= dt;
    if (ship.scanCooldown > 0) ship.scanCooldown -= dt;

    // --- scan pulse: reveals ore numbers, finds sites -------------------
    if (ctrl.scan && ship.scanCooldown <= 0 && ship.fuel >= SHIP.scanCost) {
      ship.scanCooldown = SHIP.scanCooldown;
      ship.fuel -= SHIP.scanCost;
      ship.scanPulse = 0.001;
      let revealed = 0;
      let richest = 0;
      for (let i = 0; i < state.rocks.length; i += 1) {
        const rock = state.rocks[i];
        if (dist(ship.x, ship.y, rock.x, rock.y) < SHIP.scanRadius) {
          revealed += 1;
          richest = Math.max(richest, Math.round(rock.ore - rock.mined));
        }
      }
      log(`Pindai: ${revealed} batu terungkap — terkaya ${richest}`);
    }
    if (ship.scanPulse > 0) {
      ship.scanPulse += 640 * dt;
      const r = ship.scanPulse;
      if (r >= SHIP.scanRadius) ship.scanPulse = 0;
      for (let i = 0; i < state.rocks.length; i += 1) {
        const rock = state.rocks[i];
        if (!rock.scanned && dist(ship.x, ship.y, rock.x, rock.y) < r) {
          rock.scanned = true;
          rock.scanT = 8;
          if (rock.hero) events |= discoverMotherlode(rock);
        }
      }
      for (let i = 0; i < state.sites.length; i += 1) {
        const site = state.sites[i];
        if (!site.discovered && dist(ship.x, ship.y, site.x, site.y) < r) events |= discover(site);
      }
    }
    for (let i = 0; i < state.rocks.length; i += 1) {
      if (state.rocks[i].scanT > 0) state.rocks[i].scanT -= dt;
    }

    // --- drill: hold close to a rock and the beam bites -------------------
    ship.drilling = false;
    ship.drillRock = null;
    if (ctrl.drill) {
      const rock = nearestRock(SHIP.drillRange);
      if (rock !== null && !rock.depleted && Math.hypot(ship.vx, ship.vy) < 170) {
        ship.drilling = true;
        ship.drillRock = rock;
        // Face the rock while the beam bites, so the drill arm points at it.
        const wantA = Math.atan2(rock.y - ship.y, rock.x - ship.x);
        let diff = wantA - ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.angle += clamp(diff, -SHIP.turnRate * 2 * dt, SHIP.turnRate * 2 * dt);
        const take = Math.min(SHIP.drillRate * dt, rock.ore - rock.mined);
        rock.mined += take;
        ship.ore += take;
        if (rock.hero && !rock.found) events |= discoverMotherlode(rock);
        const a = Math.atan2(rock.y - ship.y, rock.x - ship.x);
        for (let k = 0; k < 2; k += 1) {
          spawnParticle(
            rock.x - Math.cos(a) * rock.r * 0.9, rock.y - Math.sin(a) * rock.r * 0.9,
            Math.cos(a + 2.4) * (40 + k * 30), Math.sin(a + 2.4) * (40 + k * 30),
            0.5, 2 + k, k === 0 ? GOLD : '#c9c2b4',
          );
        }
        if (rock.mined >= rock.ore) {
          rock.depleted = true;
          log(rock.hero ? 'Motherlode habis — cari urat baru' : 'Batu habis ditambang');
          events |= EVENT_DEPLETED;
        }
      }
    }

    // --- rocks drift and spin; bumps cost hull ----------------------------
    for (let i = 0; i < state.rocks.length; i += 1) {
      const rock = state.rocks[i];
      rock.angle += rock.spin * dt;
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      if (rock.x < rock.r) { rock.x = rock.r; rock.vx = Math.abs(rock.vx); }
      if (rock.x > WORLD.width - rock.r) { rock.x = WORLD.width - rock.r; rock.vx = -Math.abs(rock.vx); }
      if (rock.y < rock.r) { rock.y = rock.r; rock.vy = Math.abs(rock.vy); }
      if (rock.y > WORLD.height - rock.r) { rock.y = WORLD.height - rock.r; rock.vy = -Math.abs(rock.vy); }
      const d = dist(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.r + SHIP.radius - 2 && ship.invulnerable <= 0) {
        const nx = (ship.x - rock.x) / (d || 1);
        const ny = (ship.y - rock.y) / (d || 1);
        ship.x = rock.x + nx * (rock.r + SHIP.radius);
        ship.y = rock.y + ny * (rock.r + SHIP.radius);
        const into = ship.vx * nx + ship.vy * ny;
        if (into < 0) {
          ship.vx -= 1.6 * into * nx;
          ship.vy -= 1.6 * into * ny;
          const impact = -into;
          if (impact > 150) {
            ship.hull -= (impact - 150) / 10;
            ship.invulnerable = 0.6;
            events |= EVENT_HIT;
            log(`Benturan keras — lambung ${Math.max(0, Math.round(ship.hull))}%`);
            for (let k = 0; k < 6; k += 1) {
              spawnParticle(ship.x, ship.y, (k - 2.5) * 40, (k % 2 === 0 ? -70 : 70), 0.4, 2, '#ffb347');
            }
          }
        }
      }
    }
    if (ship.hull <= 0) {
      ship.hull = 0;
      state.over = true;
      state.overReason = 'hull';
      state.won = false;
      return events | EVENT_OVER;
    }

    // --- the bank: refuel, and ore becomes credits -----------------------
    const stationD = dist(ship.x, ship.y, STATION.x, STATION.y);
    if (stationD < STATION.radius) {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + STATION.refuelRate * dt);
      if (ship.ore > 0) {
        const give = Math.min(STATION.depositRate * dt, ship.ore);
        ship.ore -= give;
        ship.credits += give;
        state.deposited += give;
        state.depositFlash = 0.4;
        if (ship.ore <= 0.01) {
          ship.ore = 0;
          log(`Setor bijih — total disetor ${Math.round(state.deposited)}`);
          events |= EVENT_DEPOSIT;
        }
      }
      if (ship.credits >= TARGET_CREDITS && !state.over) {
        state.over = true;
        state.overReason = 'target';
        state.won = true;
        return events | EVENT_OVER;
      }
    }
    if (state.depositFlash > 0) state.depositFlash -= dt;

    // --- fuel cells -------------------------------------------------------
    for (let i = 0; i < state.pickups.length; i += 1) {
      const cell = state.pickups[i];
      if (!cell.taken && dist(ship.x, ship.y, cell.x, cell.y) < 34) {
        cell.taken = true;
        ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 30);
        log('Sel bahan bakar ditemukan — +30 bahan bakar');
      }
    }

    // --- dense zone flag, banner decay, particles -------------------------
    const dz = ((ship.x - DENSE_ZONE.x) / DENSE_ZONE.rx) ** 2 + ((ship.y - DENSE_ZONE.y) / DENSE_ZONE.ry) ** 2 < 1;
    if (dz && !state.inDenseZone) log('Memasuki ZONA PADAT — bijih kaya, batu rapat');
    state.inDenseZone = dz;
    if (state.bannerT > 0) state.bannerT -= dt;
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // --- camera follows the ship (shot scenes override it afterwards) -----
    const cam = state.camera;
    const halfX = VIEW.width / 2 / cam.zoom;
    const halfY = VIEW.height / 2 / cam.zoom;
    const tx = clamp(ship.x, halfX, WORLD.width - halfX);
    const ty = clamp(ship.y, halfY, WORLD.height - halfY);
    cam.x += (tx - cam.x) * Math.min(1, 4 * dt);
    cam.y += (ty - cam.y) * Math.min(1, 4 * dt);
    return events;
  }

  reset();
  return { state, reset, step };
}
