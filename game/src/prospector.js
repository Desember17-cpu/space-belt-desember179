// prospector.js — kapal prospektor "PALU BESI": gerak, thrust, drift, massa kargo.
// Fisika Newton sederhana: thrust menambah kecepatan, tanpa gesekan berarti kapal
// terus melayang (drift). Massa kargo memperlambat akselerasi — trade-off inti game.

import { clamp } from './rng.js';

export function createProspector() {
  return {
    x: 420, y: 620,           // posisi di dunia sabuk
    vx: 0, vy: 0,             // kecepatan
    angle: -Math.PI / 2,      // menghadap ke atas (ke arah sabuk)
    thrusting: false,
    turning: 0,               // -1 kiri, +1 kanan
    turnRate: 3.4,            // radian per detik
    baseThrust: 260,          // px/s^2 tanpa kargo
    drag: 0.12,               // gesekan sangat kecil: drift tetap terasa
    radius: 16,
    trail: [],                // jejak thrust untuk render
  };
}

// Massa kargo (ton) memperlambat kapal: makin penuh, makin lamban.
export function cargoMassFactor(cargoTon) {
  return 1 + cargoTon / 55;
}

export function updateProspector(ship, input, cargoTon, dt, fuel) {
  const mass = cargoMassFactor(cargoTon);
  ship.turning = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  ship.angle += ship.turning * ship.turnRate * dt;
  ship.thrusting = false;
  if (input.thrust && fuel.amount > 0) {
    const a = ship.baseThrust / mass;
    ship.vx += Math.cos(ship.angle) * a * dt;
    ship.vy += Math.sin(ship.angle) * a * dt;
    ship.thrusting = true;
    fuel.amount = Math.max(0, fuel.amount - 7 * dt);
  }
  // Drag ringan: drift melambat sangat pelan, terasa seperti luar angkasa.
  ship.vx *= 1 - ship.drag * dt;
  ship.vy *= 1 - ship.drag * dt;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Batas dunia sabuk: pantul lembut di tepi.
  const W = 4200, H = 2400;
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > W - 40) { ship.x = W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > H - 40) { ship.y = H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
  // Jejak thrust: simpan posisi ekor untuk garis api.
  ship.trail.push({ x: ship.x, y: ship.y, a: ship.thrusting ? 1 : 0 });
  if (ship.trail.length > 26) ship.trail.shift();
  return ship;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function shipHeading(ship) {
  return ship.angle;
}

export function clampShipToBelt(ship) {
  ship.x = clamp(ship.x, 40, 4160);
  ship.y = clamp(ship.y, 40, 2360);
}
