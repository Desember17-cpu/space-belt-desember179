// render.js — latar + HUD + banner discovery.
// Satu tugas: gambar frame. Latar berisi: matahari, planet jauh, nebula, 240 bintang.
export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({ x: rng() * 1280, y: rng() * 720, r: 0.5 + rng() * 1.4, tw: rng() * Math.PI * 2, warm: rng() < 0.2 });
  }
  return stars;
}

export function drawBackground(ctx, stars, t) {
  // Latar #060a18.
  ctx.fillStyle = "#060a18";
  ctx.fillRect(0, 0, 1280, 720);
  // Nebula biru/ungu redup.
  const neb = [
    { x: 300, y: 180, r: 340, c: "rgba(70,90,180,0.10)" },
    { x: 950, y: 520, r: 380, c: "rgba(120,70,180,0.09)" },
    { x: 700, y: 120, r: 260, c: "rgba(60,140,180,0.08)" },
  ];
  for (const n of neb) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c); g.addColorStop(1, "rgba(6,10,24,0)");
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // 240 bintang berkelip.
  for (const s of stars) {
    const a = 0.45 + 0.4 * Math.sin(t * 1.4 + s.tw);
    ctx.globalAlpha = Math.max(0.1, a);
    ctx.fillStyle = s.warm ? "#ffe8c0" : "#dfe8ff";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // MATAHARI kiri atas: silau radial kuning radius 260 px.
  const sun = ctx.createRadialGradient(110, 90, 10, 110, 90, 260);
  sun.addColorStop(0, "rgba(255,230,140,0.95)");
  sun.addColorStop(0.25, "rgba(255,200,80,0.55)");
  sun.addColorStop(0.6, "rgba(255,170,50,0.16)");
  sun.addColorStop(1, "rgba(255,170,50,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 420, 380);
  ctx.fillStyle = "#ffdf7a";
  ctx.beginPath(); ctx.arc(110, 90, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3c0";
  ctx.beginPath(); ctx.arc(110, 90, 24, 0, Math.PI * 2); ctx.fill();
  // Planet jauh kanan atas: biru-hijau diameter 150 px, atmosfer tipis.
  const px = 1120, py = 110;
  const pg = ctx.createRadialGradient(px - 25, py - 25, 8, px, py, 75);
  pg.addColorStop(0, "#7fd8c8"); pg.addColorStop(0.55, "#3d8a9a"); pg.addColorStop(1, "#1d4a63");
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(px, py, 75, 0, Math.PI * 2); ctx.fill();
  // Belahan gelap planet.
  ctx.fillStyle = "rgba(6,10,24,0.35)";
  ctx.beginPath(); ctx.arc(px + 22, py + 18, 66, -0.6, 1.8); ctx.fill();
  // Atmosfer tipis.
  ctx.strokeStyle = "rgba(140,220,255,0.55)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 78, 0, Math.PI * 2); ctx.stroke();
  // Sabuk awan tipis.
  ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(px, py + 8, 70, 14, -0.15, 0, Math.PI * 2); ctx.stroke();
  // Debu sabuk melayang.
  ctx.fillStyle = "rgba(200,190,160,0.10)";
  for (let i = 0; i < 26; i++) {
    const dx = ((i * 173 + t * 6) % 1280), dy = (i * 97) % 720;
    ctx.fillRect(dx, dy, 2, 2);
  }
}

// render.js — lanjutan: HUD lengkap + banner discovery + scan ping.
export function drawScanPing(ctx, scan) {
  if (scan.t <= 0) return;
  const k = 1 - scan.t / 0.9;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - k);
  ctx.strokeStyle = "#6fe3ff";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(scan.x, scan.y, 30 + k * 420, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = Math.max(0, 0.5 - k * 0.5);
  ctx.beginPath(); ctx.arc(scan.x, scan.y, 20 + k * 300, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawBanner(ctx, banner, t) {
  if (!banner.show) return;
  const w = 640, h = 70, x = (1280 - w) / 2, y = 84;
  const glow = 0.6 + 0.4 * Math.sin(t * 5);
  ctx.save();
  ctx.shadowColor = "#ffd23d"; ctx.shadowBlur = 22 * glow;
  ctx.fillStyle = "rgba(20,14,2,0.88)";
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = "#ffd23d"; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = "center";
  ctx.font = "bold 28px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d";
  ctx.fillText(banner.title, 640, y + 32);
  ctx.font = "16px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(banner.sub, 640, y + 56);
  ctx.textAlign = "left";
}

export function drawHudFrame(ctx, state) {
  // Panel gelap di belakang judul + angka kargo supaya terbaca di atas silau matahari.
  ctx.fillStyle = "rgba(4,8,18,0.55)";
  ctx.fillRect(12, 8, 470, 140);
  // Judul panel kiri atas: "SABUK BATU" 30 px kuning.
  ctx.font = "bold 30px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d";
  ctx.fillText("SABUK BATU", 24, 44);
  // Kontrol bawah tengah (di bawah bar bor).
  ctx.font = "13px Arial, sans-serif";
  ctx.fillStyle = "#8a94a8";
  ctx.textAlign = "center";
  ctx.fillText("WASD terbang · SPASI bor · E scan · M peta · L log", 640, 712);
  ctx.textAlign = "left";
}

export function drawGoldFlash(ctx, flash) {
  if (flash <= 0) return;
  ctx.save();
  ctx.globalAlpha = flash * 0.35;
  ctx.fillStyle = "#ffd23d";
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}
