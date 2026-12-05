// shield.js — perisai vs lambung saat tabrakan.
// Satu tugas: pertahanan kapal. Shield 100; tabrakan -15; pulih +2/dtk setelah 5 dtk tenang.
export function makeShield() {
  return { value: 100, lastHit: -99, flash: 0 };
}

export function checkCollisions(ship, belt, shield, hull, t, particles, rng) {
  let hits = 0;
  const all = belt.asteroids.concat([belt.mother]);
  for (const a of all) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + 20) {
      // Dorong kapal keluar + pantul.
      const nx = (ship.x - a.x) / (d || 1), ny = (ship.y - a.y) / (d || 1);
      ship.x = a.x + nx * (a.r + 21);
      ship.y = a.y + ny * (a.r + 21);
      ship.vx = nx * 90; ship.vy = ny * 90;
      if (t - shield.lastHit > 0.8) {
        shield.lastHit = t;
        shield.flash = 0.4;
        if (shield.value > 0) {
          shield.value = Math.max(0, shield.value - 15);
        } else {
          hull.value = Math.max(0, hull.value - 20);
        }
        hits++;
        for (let i = 0; i < 12; i++) {
          const ang = rng() * Math.PI * 2, sp = 50 + rng() * 140;
          particles.push({
            x: ship.x, y: ship.y,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            life: 0.4 + rng() * 0.4, max: 0.8, size: 2 + rng() * 2,
            color: "#8fd8ff",
          });
        }
      }
    }
  }
  return hits;
}

export function updateShield(shield, dt, t) {
  if (shield.flash > 0) shield.flash -= dt;
  if (t - shield.lastHit > 5 && shield.value < 100) {
    shield.value = Math.min(100, shield.value + 2 * dt);
  }
}

export function drawShieldRing(ctx, ship, shield, t) {
  // Denting perisai: cincin cyan 0,4 dtk — digambar SEBELUM kapal (kapal tetap di atas).
  if (shield.flash <= 0) return;
  const k = shield.flash / 0.4;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.strokeStyle = "#6fe3ff";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ship.x, ship.y, 34 + (1 - k) * 22, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = k * 0.5;
  ctx.beginPath(); ctx.arc(ship.x, ship.y, 40 + (1 - k) * 26, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// shield.js — lanjutan: bar SHIELD + FUEL + WAKTU + zona di HUD kanan atas.
export function drawShieldHud(ctx, shield, fuel, timeLeft, zoneName, x, y) {
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillStyle = "#c8d4e8";
  ctx.fillText("SHIELD", x, y);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x + 62, y - 11, 180, 14);
  ctx.fillStyle = shield.value > 30 ? "#4dd8ff" : "#ff5544";
  ctx.fillRect(x + 62, y - 11, 180 * (shield.value / 100), 14);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(Math.round(shield.value) + "%", x + 248, y);
  ctx.fillStyle = "#c8d4e8";
  ctx.fillText("FUEL", x, y + 24);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x + 62, y + 13, 180, 14);
  ctx.fillStyle = "#ff9a2e";
  ctx.fillRect(x + 62, y + 13, 180 * (fuel / 100), 14);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(Math.round(fuel)), x + 248, y + 24);
  const mm = Math.floor(timeLeft / 60), ss = Math.floor(timeLeft % 60);
  ctx.font = "bold 20px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("WAKTU " + mm + ":" + String(ss).padStart(2, "0"), x, y + 56);
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d";
  ctx.fillText("ZONA " + zoneName, x, y + 78);
}
