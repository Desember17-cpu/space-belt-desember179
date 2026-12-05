// drill.js — bor: panas naik saat mengebor, overheat mematikan bor + merusak shield.
// Satu tugas: bor + panas + percikan serpihan. Ore masuk kargo 12 t/dtk.
export function makeDrill() {
  return { heat: 0, overheat: 0, active: false, mined: 0 };
}

export function nearestRock(ship, belt) {
  let best = null, bestD = 1e9;
  const all = belt.asteroids.concat([belt.mother]);
  for (const a of all) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y) - a.r;
    if (d < bestD) { bestD = d; best = a; }
  }
  return { rock: best, gap: bestD };
}

// Mengembalikan { ore, overheatNow } — shield dikurangi pemanggil bila overheatNow.
export function updateDrill(drill, ship, belt, holding, dt) {
  const near = nearestRock(ship, belt);
  let ore = 0, overheatNow = false;
  drill.active = false;
  if (drill.overheat > 0) {
    drill.overheat -= dt;
    drill.heat = Math.max(0, drill.heat - 30 * dt);
    return { ore: 0, overheatNow: false, near };
  }
  if (holding && near.rock && near.gap < 70 && near.rock.oreLeft > 0) {
    drill.active = true;
    drill.heat = Math.min(100, drill.heat + 25 * dt);
    ore = 12 * dt;
    near.rock.oreLeft = Math.max(0, near.rock.oreLeft - ore);
    drill.mined += ore;
    if (drill.heat > 85) {
      drill.overheat = 3;
      drill.heat = 100;
      overheatNow = true;
    }
  } else {
    drill.heat = Math.max(0, drill.heat - 18 * dt);
  }
  return { ore, overheatNow, near };
}

export function spawnSparks(particles, ship, drill, rng, dt, count) {
  // 15 partikel/dtk saat mengebor — serpihan batu beterbangan.
  if (!drill.active) return;
  const n = Math.floor(15 * dt + 0.5);
  for (let i = 0; i < n; i++) {
    const a = ship.angle + (rng() - 0.5) * 1.6;
    const sp = 60 + rng() * 160;
    particles.push({
      x: ship.x + Math.cos(ship.angle) * 34,
      y: ship.y + Math.sin(ship.angle) * 34,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + rng() * 0.5, max: 1, size: 1.5 + rng() * 2.5,
      color: rng() < 0.25 ? "#ffd23d" : "#c9b18a",
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.98; p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawDrillBar(ctx, drill, x, y, w, h) {
  // Bar BOR bawah tengah: "BOR 62°" + "MENGEBOR" / "OVERHEAT!".
  ctx.fillStyle = "rgba(4,8,18,0.82)";
  ctx.fillRect(x - 10, y - 8, w + 20, h + 16);
  ctx.strokeStyle = drill.overheat > 0 ? "#ff5544" : "#ff9a2e";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 10, y - 8, w + 20, h + 16);
  ctx.fillStyle = "rgba(255,154,46,0.25)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = drill.overheat > 0 ? "#ff5544" : "#ff9a2e";
  ctx.fillRect(x, y, w * (drill.heat / 100), h);
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  const label = drill.overheat > 0 ? "OVERHEAT! " + Math.ceil(drill.overheat) + " dtk" : "BOR " + Math.round(drill.heat) + "°";
  ctx.fillText(label, x + 8, y + 19);
  if (drill.active) {
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillStyle = "#ffd23d";
    ctx.fillText("MENGEBOR", x + w - 82, y + 18);
  }
}
