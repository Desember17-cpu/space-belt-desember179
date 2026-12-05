// prospector.js — gerak kapal PALU BESI: thrust WASD + drift, massa kargo memperlambat.
// Satu tugas: kapal prospektor. Akselerasi 150 px/s2 dibagi (1 + kargo/60).
export function makeShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, hull: 100, thrusting: false };
}

export function updateShip(ship, keys, dt, cargoLoad) {
  const accel = 150 / (1 + cargoLoad / 60);
  let ax = 0, ay = 0;
  if (keys.w || keys.arrowup) ay -= 1;
  if (keys.s || keys.arrowdown) ay += 1;
  if (keys.a || keys.arrowleft) ax -= 1;
  if (keys.d || keys.arrowright) ax += 1;
  const len = Math.hypot(ax, ay);
  ship.thrusting = len > 0;
  if (len > 0) {
    ax /= len; ay /= len;
    ship.vx += ax * accel * dt;
    ship.vy += ay * accel * dt;
    ship.angle = Math.atan2(ay, ax);
  }
  // Drift: kecepatan bertahan, gesekan sangat ringan.
  const drag = Math.pow(0.4, dt);
  ship.vx *= drag; ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Arena: sabuk 1280x720, pantul lembut di tepi.
  if (ship.x < 26) { ship.x = 26; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 1254) { ship.x = 1254; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 26) { ship.y = 26; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 694) { ship.y = 694; ship.vy = -Math.abs(ship.vy) * 0.5; }
  return ship;
}

export function drawThrustTrail(ctx, ship, t) {
  if (!ship.thrusting) return;
  const bx = ship.x - Math.cos(ship.angle) * 26;
  const by = ship.y - Math.sin(ship.angle) * 26;
  const flick = 26 + Math.sin(t * 31) * 7;
  const grad = ctx.createLinearGradient(bx, by, bx - Math.cos(ship.angle) * flick, by - Math.sin(ship.angle) * flick);
  grad.addColorStop(0, "rgba(120,200,255,0.95)");
  grad.addColorStop(0.5, "rgba(60,140,255,0.55)");
  grad.addColorStop(1, "rgba(60,140,255,0)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - Math.cos(ship.angle) * flick, by - Math.sin(ship.angle) * flick);
  ctx.stroke();
}

export function drawShip(ctx, ship, drilling, t) {
  // Kapal digambar PALING ATAS (di atas semua efek) supaya tidak pernah tertutup.
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (drilling) ctx.translate((Math.sin(t * 47) * 1.6), (Math.cos(t * 39) * 1.6));
  ctx.rotate(ship.angle + Math.PI / 2);
  // Badan abu-biru 52 px: lambung + kokpit + sayap kargo.
  ctx.fillStyle = "#7d8aa0";
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(13, 8); ctx.lineTo(20, 20); ctx.lineTo(8, 16);
  ctx.lineTo(6, 24); ctx.lineTo(-6, 24); ctx.lineTo(-8, 16);
  ctx.lineTo(-20, 20); ctx.lineTo(-13, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c8d4e8"; ctx.lineWidth = 1.5; ctx.stroke();
  // Garis panel lambung.
  ctx.strokeStyle = "rgba(30,40,60,0.7)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, -8); ctx.moveTo(-10, 6); ctx.lineTo(10, 6); ctx.stroke();
  // Kokpit kaca.
  ctx.fillStyle = "#bfe8ff";
  ctx.beginPath(); ctx.ellipse(0, -12, 5.5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.ellipse(-1.5, -14, 2, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // Lampu kargo kiri-kanan.
  ctx.fillStyle = "#ffd23d";
  ctx.beginPath(); ctx.arc(-14, 12, 2.4, 0, Math.PI * 2); ctx.arc(14, 12, 2.4, 0, Math.PI * 2); ctx.fill();
  // Mata bor depan: berputar + pijar oranye saat mengebor.
  ctx.restore();
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  const bitSpin = drilling ? t * 22 : t * 2;
  ctx.translate(26, 0);
  ctx.rotate(bitSpin);
  ctx.strokeStyle = drilling ? "#ff9a2e" : "#9aa4b5";
  ctx.lineWidth = 3;
  if (drilling) { ctx.shadowColor = "#ff7a00"; ctx.shadowBlur = 16; }
  ctx.beginPath();
  ctx.moveTo(0, -5); ctx.lineTo(12, 0); ctx.lineTo(0, 5); ctx.lineTo(5, 0);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, 0); ctx.stroke();
  ctx.restore();
}
