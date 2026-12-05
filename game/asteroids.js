// asteroids.js — bentuk asteroid, kawah, rotasi, parallax 3 lapis, motherlode.
// Satu tugas: dunia batu sabuk. RNG ber-seed, deterministik.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ZONES = [
  { name: "JARANG", x0: 30, x1: 420, count: 8, gradeMin: 20, gradeMax: 45, speed: 0 },
  { name: "PADAT", x0: 420, x1: 840, count: 16, gradeMin: 40, gradeMax: 75, speed: 0 },
  { name: "BADAI", x0: 840, x1: 1250, count: 24, gradeMin: 55, gradeMax: 94, speed: 1 },
];
const ROCK_COLORS = ["#8a8f9a", "#8a6f4d", "#7fa8b8", "#9a8a7a", "#6f7a8a"];
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function makeRock(rng, zone, index, layer) {
  const grade = Math.floor(zone.gradeMin + rng() * (zone.gradeMax - zone.gradeMin));
  const r = layer === 0 ? 8 + rng() * 10 : layer === 1 ? 14 + rng() * 14 : 16 + rng() * 26;
  const sides = 7 + Math.floor(rng() * 3);
  const verts = [];
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2;
    verts.push({ a: ang, d: 0.78 + rng() * 0.42 });
  }
  const craters = [];
  const nCr = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < nCr; i++) {
    craters.push({ dx: (rng() - 0.5) * r * 0.9, dy: (rng() - 0.5) * r * 0.9, r: r * (0.14 + rng() * 0.16) });
  }
  const speed = zone.speed ? 20 + rng() * 25 : (rng() - 0.5) * 4;
  const ang = rng() * Math.PI * 2;
  return {
    x: zone.x0 + rng() * (zone.x1 - zone.x0),
    y: 90 + rng() * 560,
    r, verts, craters,
    color: ROCK_COLORS[Math.floor(rng() * ROCK_COLORS.length)],
    grade,
    name: "Batu " + (100 + index) + "-" + LETTERS[Math.floor(rng() * LETTERS.length)],
    zone: zone.name, layer,
    rot: rng() * Math.PI * 2,
    rotSpeed: (0.05 + rng() * 0.25) * (rng() < 0.5 ? -1 : 1),
    vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed * 0.6,
    oreLeft: 40 + rng() * 80, scanned: false, scannedAt: -99,
  };
}

export function makeBelt(rng) {
  const asteroids = [];
  let idx = 0;
  for (const zone of ZONES) {
    for (let i = 0; i < zone.count; i++) asteroids.push(makeRock(rng, zone, idx++, 2));
  }
  // Lapisan parallax dekoratif: jauh (gelap, kecil) + tengah (sedang).
  const decor = [];
  for (let i = 0; i < 9; i++) decor.push(makeRock(rng, ZONES[i % 3], idx++, 0));
  for (let i = 0; i < 7; i++) decor.push(makeRock(rng, ZONES[i % 3], idx++, 1));
  for (const d of decor) { d.grade = 0; d.name = ""; }
  // Motherlode: hero besar di zona PADAT, kadar 94%, urat emas.
  const mother = {
    x: 760, y: 410, r: 65,
    verts: (() => { const v = []; for (let i = 0; i < 9; i++) v.push({ a: (i / 9) * Math.PI * 2, d: 0.85 + ((i * 37) % 10) / 60 }); return v; })(),
    craters: [
      { dx: -22, dy: -14, r: 12 }, { dx: 18, dy: 8, r: 15 },
      { dx: -6, dy: 26, r: 10 }, { dx: 26, dy: -22, r: 9 },
    ],
    color: "#8a6f4d", grade: 94, name: "Batu 999-M", zone: "PADAT",
    layer: 2, rot: 0.4, rotSpeed: 0.08, vx: 0, vy: 0,
    oreLeft: 150, scanned: true, scannedAt: 0, motherlode: true,
  };
  return { asteroids, decor, mother, zones: ZONES };
}

export function updateAsteroids(belt, dt, t) {
  const all = belt.asteroids.concat([belt.mother]);
  for (const a of all) {
    a.rot += a.rotSpeed * dt;
    if (a.zone === "BADAI") {
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (a.x < 840 || a.x > 1260) a.vx *= -1;
      if (a.y < 80 || a.y > 700) a.vy *= -1;
    }
  }
  for (const d of belt.decor) { d.rot += d.rotSpeed * dt * 0.5; d.x += d.vx * 0.15 * dt; if (d.x < 0) d.x = 1280; if (d.x > 1280) d.x = 0; }
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return "rgb(" + r + "," + g + "," + b + ")";
}

export function drawAsteroid(ctx, a, t, sunX, sunY) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  const dark = a.layer === 0 ? 0.45 : a.layer === 1 ? 0.7 : 1;
  // Siluet poligon tidak beraturan.
  ctx.beginPath();
  a.verts.forEach((v, i) => {
    const px = Math.cos(v.a) * a.r * v.d, py = Math.sin(v.a) * a.r * v.d;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  const grad = ctx.createRadialGradient(-a.r * 0.35, -a.r * 0.35, a.r * 0.1, 0, 0, a.r * 1.15);
  grad.addColorStop(0, shade(a.color, 1.35 * dark));
  grad.addColorStop(0.6, shade(a.color, 1.0 * dark));
  grad.addColorStop(1, shade(a.color, 0.45 * dark));
  ctx.fillStyle = grad;
  ctx.fill();
  // Kawah gelap.
  for (const c of a.craters) {
    ctx.beginPath(); ctx.arc(c.dx, c.dy, c.r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(10,12,20,0.45)"; ctx.fill();
    ctx.beginPath(); ctx.arc(c.dx - c.r * 0.25, c.dy - c.r * 0.25, c.r * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fill();
  }
  // Tepi highlight dari arah matahari.
  ctx.beginPath();
  a.verts.forEach((v, i) => {
    const px = Math.cos(v.a) * a.r * v.d, py = Math.sin(v.a) * a.r * v.d;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = "rgba(255,240,200,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  if (a.motherlode) drawMotherlodeFx(ctx, a, t);
}

function drawMotherlodeFx(ctx, a, t) {
  // Urat emas berpijar (denyut) + cincin penanda emas putus-putus.
  const pulse = 0.55 + 0.45 * Math.sin(t * 3.2);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.strokeStyle = "rgba(255,205,60," + (0.55 + 0.45 * pulse) + ")";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#ffcc33"; ctx.shadowBlur = 14 * pulse;
  ctx.beginPath();
  ctx.moveTo(-a.r * 0.7, -a.r * 0.2); ctx.lineTo(-a.r * 0.15, a.r * 0.1); ctx.lineTo(a.r * 0.3, -a.r * 0.35);
  ctx.moveTo(a.r * 0.1, a.r * 0.55); ctx.lineTo(a.r * 0.6, a.r * 0.15); ctx.lineTo(a.r * 0.2, -a.r * 0.6);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -t * 14;
  ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 14, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,205,60,0.9)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
}

export function drawAsteroidLabel(ctx, a) {
  // Label HANYA saat scan, 12 px di atas batu, tidak pernah terpotong tepi.
  const text = a.motherlode ? "MOTHERLODE · 94%" : a.name + " — kadar " + a.grade + "%";
  ctx.font = a.motherlode ? "bold 16px Arial, sans-serif" : "13px Arial, sans-serif";
  const w = ctx.measureText(text).width;
  let x = a.x - w / 2;
  x = Math.max(8, Math.min(1280 - 30 - w, x));
  const y = a.y - a.r - 12;
  ctx.fillStyle = "rgba(4,8,18,0.78)";
  ctx.fillRect(x - 6, y - 15, w + 12, 20);
  ctx.fillStyle = a.motherlode ? "#ffd23d" : "#dfe8ff";
  ctx.fillText(text, x, y);
}
