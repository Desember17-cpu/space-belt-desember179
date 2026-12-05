// beltMap.js — peta sabuk: mini-map 200x140 + peta penuh (tampilan M).
// Satu tugas: peta. 3 zona + stasiun bank + motherlode + rute kapal + legenda kadar.
export function zoneAt(x) {
  if (x < 420) return "JARANG";
  if (x < 840) return "PADAT";
  return "BADAI BATU";
}

function drawZones(ctx, x, y, w, h) {
  const cols = ["rgba(120,200,255,0.10)", "rgba(255,210,61,0.10)", "rgba(255,90,60,0.13)"];
  const labels = ["JARANG", "PADAT", "BADAI"];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = cols[i];
    ctx.fillRect(x + (w / 3) * i, y, w / 3, h);
    ctx.strokeStyle = "rgba(200,212,232,0.25)";
    ctx.strokeRect(x + (w / 3) * i, y, w / 3, h);
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.fillStyle = "#c8d4e8";
    ctx.fillText(labels[i], x + (w / 3) * i + 6, y + 14);
  }
}

function plot(ctx, x, y, w, h, wx, wy) {
  return [x + (wx / 1280) * w, y + (wy / 720) * h];
}

export function drawMiniMap(ctx, belt, ship, x, y, w, h) {
  ctx.fillStyle = "rgba(4,8,18,0.82)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#3d4f78"; ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  drawZones(ctx, x, y, w, h);
  // Stasiun bank (tepi kiri).
  let p = plot(ctx, x, y, w, h, 40, 365);
  ctx.fillStyle = "#8fb8ff";
  ctx.fillRect(p[0] - 3, p[1] - 3, 6, 6);
  // Asteroid: titik abu; motherlode emas.
  for (const a of belt.asteroids) {
    p = plot(ctx, x, y, w, h, a.x, a.y);
    ctx.fillStyle = "rgba(200,205,215,0.75)";
    ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
  }
  p = plot(ctx, x, y, w, h, belt.mother.x, belt.mother.y);
  ctx.fillStyle = "#ffd23d";
  ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, Math.PI * 2); ctx.fill();
  // Kapal putih.
  p = plot(ctx, x, y, w, h, ship.x, ship.y);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.stroke();
}

export function drawFullMap(ctx, belt, ship, trail, x, y, w, h) {
  // Peta penuh (tampilan M / screenshot 4-map.jpg): zona + stasiun + motherlode + rute + legenda.
  ctx.fillStyle = "rgba(4,8,18,0.94)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffd23d"; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d";
  ctx.fillText("PETA SABUK — SABUK KERTAS", x + 20, y + 36);
  const mx = x + 20, my = y + 56, mw = w - 40, mh = h - 150;
  drawZones(ctx, mx, my, mw, mh);
  // Rute kapal: garis putus-putus putih.
  if (trail.length > 1) {
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    trail.forEach((pt, i) => {
      const p = plot(ctx, mx, my, mw, mh, pt.x, pt.y);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    });
    ctx.stroke();
    ctx.restore();
  }
  // Stasiun bank.
  let p = plot(ctx, mx, my, mw, mh, 40, 365);
  ctx.fillStyle = "#8fb8ff";
  ctx.fillRect(p[0] - 6, p[1] - 6, 12, 12);
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillStyle = "#8fb8ff";
  ctx.fillText("STASIUN BANK", p[0] + 12, p[1] + 4);
  // Asteroid dengan warna kadar.
  for (const a of belt.asteroids) {
    p = plot(ctx, mx, my, mw, mh, a.x, a.y);
    ctx.fillStyle = a.grade >= 70 ? "#ffd23d" : a.grade >= 45 ? "#c9b18a" : "#8a8f9a";
    ctx.beginPath(); ctx.arc(p[0], p[1], a.grade >= 70 ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  // Motherlode.
  p = plot(ctx, mx, my, mw, mh, belt.mother.x, belt.mother.y);
  ctx.fillStyle = "#ffd23d";
  ctx.beginPath(); ctx.arc(p[0], p[1], 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffd23d"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p[0], p[1], 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffd23d";
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillText("MOTHERLODE · 94%", p[0] + 16, p[1] - 8);
  // Kapal.
  p = plot(ctx, mx, my, mw, mh, ship.x, ship.y);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(p[0], p[1], 10, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillText("PALU BESI", p[0] + 14, p[1] + 4);
  // Legenda kadar.
  const ly = y + h - 78;
  ctx.font = "13px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d"; ctx.fillText("● kadar 70%+ (kaya)", x + 20, ly);
  ctx.fillStyle = "#c9b18a"; ctx.fillText("● kadar 45–69%", x + 200, ly);
  ctx.fillStyle = "#8a8f9a"; ctx.fillText("● kadar <45%", x + 360, ly);
  ctx.fillStyle = "#8fb8ff"; ctx.fillText("■ STASIUN BANK", x + 500, ly);
  ctx.fillStyle = "#ffffff"; ctx.fillText("— — rute kapal PALU BESI", x + 20, ly + 22);
  ctx.fillStyle = "#c8d4e8"; ctx.fillText("M = tutup peta · zona padat = ore kaya, tabrakan sering", x + 300, ly + 22);
}
