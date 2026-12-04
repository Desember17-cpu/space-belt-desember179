// drill.js — bor asteroid "PALU BESI": tahan tombol, panas naik, ore keluar.
// Overheat (>100) merusak lambung dan memaksa cooldown. Bor hanya bekerja saat
// kapal dekat batu dan menghadapnya — getaran + serpihan = feel bor.

import { clamp } from './rng.js';

export function createDrill() {
  return {
    heat: 0,            // 0..100, naik saat mengebor
    overheated: false,  // kunci bor sampai dingin
    active: false,      // sedang mengebor frame ini
    target: null,       // batu yang sedang dibor
    progress: 0,        // 0..1 kemajuan bor pada batu target
    chips: [],          // serpihan batu beterbangan
    shake: 0,           // getaran layar saat bor aktif
    heatRate: 26,       // panas per detik saat bor
    coolRate: 34,       // pendinginan per detik saat tidak bor
    yieldPerSec: 6,     // ton ore per detik bor efektif
  };
}

export function updateDrill(drill, ship, rocks, input, dt, onOre, onDiscovery, onOverheat) {
  drill.active = false;
  drill.shake = Math.max(0, drill.shake - dt * 2);
  // Cari batu dalam jangkauan bor (ujung bor ~44 px dari hidung kapal).
  const noseX = ship.x + Math.cos(ship.angle) * 34;
  const noseY = ship.y + Math.sin(ship.angle) * 34;
  let target = null;
  let bestD = 78;
  for (const rock of rocks) {
    if (rock.oreLeft <= 0) continue;
    const d = Math.hypot(rock.x - noseX, rock.y - noseY) - rock.r;
    if (d < bestD) { bestD = d; target = rock; }
  }
  drill.target = target;
  const wantDrill = input.drill && target && !drill.overheated;
  if (wantDrill) {
    drill.active = true;
    drill.heat = clamp(drill.heat + drill.heatRate * dt, 0, 120);
    drill.progress += dt * 0.55;
    drill.shake = 1;
    // Ore keluar sebanding kadar batu: batu kaya = bor lebih berharga.
    const rate = drill.yieldPerSec * (0.5 + target.grade / 100) * dt;
    const got = Math.min(rate, target.oreLeft);
    target.oreLeft -= got;
    target.drilled += got;
    onOre(got, target);
    // Serpihan batu: 2 partikel per frame saat bor aktif (arah dari seed progres).
    for (let k = 0; k < 2; k++) {
      drill.chips.push({
        x: noseX, y: noseY,
        vx: Math.sin(drill.progress * 40 + k * 2.1) * 90,
        vy: 60 + k * 40,
        life: 0.7, size: 2 + k,
      });
    }
    if (drill.progress >= 1) {
      drill.progress = 0;
      // Batu habis dibor: bila motherlode / artefak -> discovery.
      if (target.motherlode) onDiscovery('motherlode', target);
      if (target.artifact) onDiscovery('artifact', target);
    }
    if (drill.heat >= 100 && !drill.overheated) {
      drill.overheated = true;
      onOverheat();
    }
  } else {
    drill.heat = clamp(drill.heat - drill.coolRate * dt, 0, 120);
    if (drill.overheated && drill.heat <= 25) drill.overheated = false;
    if (drill.progress > 0) drill.progress = Math.max(0, drill.progress - dt * 0.2);
  }
  // Serpihan menua.
  for (const c of drill.chips) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
  }
  drill.chips = drill.chips.filter((c) => c.life > 0);
  return drill;
}

export function drillHeatLabel(drill) {
  if (drill.overheated) return 'OVERHEAT!';
  if (drill.heat > 75) return 'PANAS!';
  if (drill.active) return 'MENGEBOR';
  return 'BOR SIAP';
}
