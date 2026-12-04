// cargo.js — kargo ore "PALU BESI": muat, penuh, bongkar di depot.
// Trade-off inti: kargo penuh = kapal lamban (lihat prospector.js) tapi ore banyak.
// Bongkar di Depot Kertas mengubah ore kargo jadi ore banked (skor misi).

import { clamp } from './rng.js';

export function createCargo() {
  return {
    ore: 0,            // ton di kargo sekarang
    capacity: 120,     // ton maksimum
    banked: 0,         // ton yang sudah dibongkar di depot
    trips: 0,          // jumlah bongkar
  };
}

export function loadOre(cargo, tons) {
  const room = cargo.capacity - cargo.ore;
  const taken = Math.min(room, tons);
  cargo.ore += taken;
  return taken;
}

export function cargoFull(cargo) {
  return cargo.ore >= cargo.capacity - 0.01;
}

// Depot Kertas di tepi kiri sabuk (x < 220, y sekitar 620): bongkar semua ore.
export function nearDepot(ship) {
  return ship.x < 230 && Math.abs(ship.y - 620) < 190;
}

export function unloadAtDepot(cargo) {
  if (cargo.ore <= 0) return 0;
  const moved = cargo.ore;
  cargo.banked += moved;
  cargo.ore = 0;
  cargo.trips += 1;
  return moved;
}

export function totalOre(cargo) {
  return cargo.banked + cargo.ore;
}

export function cargoFillRatio(cargo) {
  return clamp(cargo.ore / cargo.capacity, 0, 1);
}
