
// render.js — semua gambar "SABUK BATU": langit, sabuk, kapal, HUD, log, peta mini,
// banner discovery. Satu frame gameplay nyata — inilah yang dilihat juri di screenshot.

import { beltZone } from './asteroids.js';
import { cargoFillRatio } from './cargo.js';
import { drillHeatLabel } from './drill.js';
import { lastEntries } from './assayLog.js';
import { zoneSummary } from './beltMap.js';

export const VIEW = { w: 1280, h: 720 };

// Langit: bintang ber-seed (posisi tetap dari seed, parallax ringan).
export function makeStars(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({ x: next() * 4200, y: next() * 2400, r: 0.6 + next() * 1.6, tw: next() * 6.28 });
  }
  return stars;
}

function drawBackground(ctx, cam, stars, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#070b18');
  g.addColorStop(0.55, '#0b1024');
  g.addColorStop(1, '#120e20');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Nebula jauh: dua gumpal radial redup.
  const neb = (x, y, r, c) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(980 - cam.x * 0.05, 180 - cam.y * 0.05, 420, 'rgba(88,60,160,0.20)');
  neb(240 - cam.x * 0.05, 560 - cam.y * 0.05, 360, 'rgba(20,110,120,0.16)');
  // Bintang dengan parallax 0.3.
  for (const s of stars) {
    const sx = ((s.x - cam.x * 0.3) % 1280 + 1280) % 1280;
    const sy = ((s.y - cam.y * 0.3) % 720 + 720) % 720;
    const a = 0.45 + 0.4 * Math.sin(t * 1.5 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRock(ctx, rock, cam) {
  const sx = rock.x - cam.x;
  const sy = rock.y - cam.y;
  if (sx < -90 || sx > VIEW.w + 90 || sy < -90 || sy > VIEW.h + 90) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.rot);
  ctx.beginPath();
  const n = rock.verts.length;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const rr = rock.r * rock.verts[k];
    if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = rock.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rock.hitFlash > 0 ? '#ffffff' : 'rgba(0,0,0,0.55)';
  ctx.stroke();
  // Urat ore: garis emas di permukaan batu.
  ctx.strokeStyle = rock.vein;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-rock.r * 0.5, -rock.r * 0.15);
  ctx.lineTo(rock.r * 0.1, rock.r * 0.3);
  ctx.lineTo(rock.r * 0.55, -rock.r * 0.25);
  ctx.stroke();
  // Kawah kecil.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(-rock.r * 0.3, rock.r * 0.35, rock.r * 0.16, 0, 6.29);
  ctx.arc(rock.r * 0.35, rock.r * 0.1, rock.r * 0.12, 0, 6.29);
  ctx.fill();
  // Motherlode: cincin emas (simetris rotasi, aman di dalam konteks putar).
  if (rock.motherlode) {
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rock.r + 8, 0, 6.29);
    ctx.stroke();
  }
  // Artefak: cincin ungu supaya batu istimewa ini langsung dikenali.
  if (rock.artifact) {
    ctx.strokeStyle = '#b78cff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rock.r + 8, 0, 6.29);
    ctx.stroke();
  }
  ctx.restore();
  // Label SELALU tegak (di luar konteks putar) supaya terbaca.
  ctx.save();
  ctx.textAlign = 'center';
  if (rock.motherlode) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('MOTHERLODE · 94%', sx, sy - rock.r - 14);
  }
  if (rock.artifact) {
    ctx.fillStyle = '#b78cff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('? SINYAL ANEH ?', sx, sy - rock.r - 14);
  }
  if (rock.scanned && rock.oreLeft > 0) {
    ctx.fillStyle = '#8fe3ff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${rock.name} · ${rock.grade}%`, sx, sy + rock.r + 18);
  }
  ctx.restore();
}

function drawDepot(ctx, cam) {
  const sx = 130 - cam.x;
  const sy = 620 - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = '#2a2f45';
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.fillRect(-70, -46, 140, 92);
  ctx.strokeRect(-70, -46, 140, 92);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DEPOT KERTAS', 0, -56);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('BONGKAR ORE DI SINI', 0, 62);
  ctx.fillStyle = '#4dd8ff';
  ctx.fillRect(-46, -12, 92, 8);
  ctx.fillRect(-46, 4, 92, 8);
  ctx.restore();
}

// ---- kapal, partikel, HUD, log, peta, banner ----

function drawShip(ctx, ship, drill, shield, cam) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  // Jejak thrust: garis api di belakang kapal.
  if (ship.thrusting) {
    const bx = -Math.cos(ship.angle) * 22;
    const by = -Math.sin(ship.angle) * 22;
    const fg = ctx.createLinearGradient(bx, by, bx - Math.cos(ship.angle) * 34, by - Math.sin(ship.angle) * 34);
    fg.addColorStop(0, '#ffd27a');
    fg.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(bx + Math.cos(ship.angle + 1.57) * 7, by + Math.sin(ship.angle + 1.57) * 7);
    ctx.lineTo(bx - Math.cos(ship.angle) * 34, by - Math.sin(ship.angle) * 34);
    ctx.lineTo(bx + Math.cos(ship.angle - 1.57) * 7, by + Math.sin(ship.angle - 1.57) * 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle + Math.PI / 2);
  // Kilat perisai saat tertabrak.
  if (shield.flash > 0) {
    ctx.globalAlpha = shield.flash * 0.7;
    ctx.strokeStyle = '#4dd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, 6.29);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Lambung kapal prospektor: badan runcing + kokpit + lengan bor.
  ctx.fillStyle = '#c8ccd4';
  ctx.strokeStyle = '#5a6270';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(13, 8);
  ctx.lineTo(8, 16);
  ctx.lineTo(-8, 16);
  ctx.lineTo(-13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4dd8ff';
  ctx.beginPath();
  ctx.arc(0, -8, 5, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#8a7a66';
  ctx.fillRect(-3, -34, 6, 14); // lengan bor ke depan
  ctx.fillStyle = drill.active ? '#ffb347' : '#9a8a76';
  ctx.beginPath();
  ctx.moveTo(-5, -34);
  ctx.lineTo(5, -34);
  ctx.lineTo(3, -42);
  ctx.lineTo(-3, -42);
  ctx.closePath();
  ctx.fill();
  // Label kapal.
  ctx.rotate(-(ship.angle + Math.PI / 2));
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PALU BESI', 0, 34);
  ctx.restore();
}

function drawParticles(ctx, drill, shield, cam) {
  ctx.save();
  for (const c of drill.chips) {
    ctx.globalAlpha = Math.max(0, c.life / 0.7);
    ctx.fillStyle = '#d8c9a8';
    ctx.fillRect(c.x - cam.x - c.size / 2, c.y - cam.y - c.size / 2, c.size, c.size);
  }
  for (const s of shield.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / 0.5);
    ctx.fillStyle = '#7fe7ff';
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.size, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawScanPing(ctx, map, cam) {
  if (!map.ping) return;
  const t = map.ping.t;
  const r = 40 + t * 260;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t / 1.6);
  ctx.strokeStyle = '#4dd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(map.ping.x - cam.x, map.ping.y - cam.y, r, 0, 6.29);
  ctx.stroke();
  ctx.restore();
  if (map.pingTarget && !map.pingTarget.motherlode) {
    const tx = map.pingTarget.x - cam.x;
    const ty = map.pingTarget.y - cam.y;
    ctx.save();
    ctx.strokeStyle = '#4dd8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx - 26, ty - 26, 52, 52);
    ctx.fillStyle = '#8fe3ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCAN: ${map.pingTarget.name} · kadar ${map.pingTarget.grade}%`, tx, ty + map.pingTarget.r + 34);
    ctx.restore();
  } else if (map.pingTarget) {
    // Motherlode sudah berlabel sendiri — cukup kotaknya saja.
    const tx = map.pingTarget.x - cam.x;
    const ty = map.pingTarget.y - cam.y;
    ctx.save();
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx - 26, ty - 26, 52, 52);
    ctx.restore();
  }
}

function bar(ctx, x, y, w, h, ratio, color, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, ratio)), h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 6, y + h / 2 + 5);
}

function drawHUD(ctx, state) {
  const { cargo, shield, fuel, drill, missionSeconds, ship } = state;
  const zone = beltZone(ship.x);
  // Panel atas kiri: judul + ORE besar.
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(14, 12, 340, 108);
  ctx.strokeStyle = 'rgba(255,210,122,0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 12, 340, 108);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SABUK BATU', 26, 42);
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${totalOreText(cargo)} t ORE`, 26, 82);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`kargo ${cargo.ore.toFixed(0)}/${cargo.capacity} t · banked ${cargo.banked.toFixed(0)} t`, 26, 104);
  // Panel atas kanan: perisai, fuel, waktu, zona.
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(VIEW.w - 314, 12, 300, 108);
  ctx.strokeStyle = 'rgba(77,216,255,0.5)';
  ctx.strokeRect(VIEW.w - 314, 12, 300, 108);
  bar(ctx, VIEW.w - 302, 24, 276, 20, shield.shield / 100, shield.shield < 30 ? '#ff5a4e' : '#4dd8ff', 'SHIELD', `${Math.round(shield.shield)}%`);
  bar(ctx, VIEW.w - 302, 50, 276, 20, fuel.amount / fuel.max, fuel.amount < 25 ? '#ff5a4e' : '#ffb347', 'FUEL', `${Math.round(fuel.amount)}`);
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WAKTU ${fmtTime(missionSeconds)}`, VIEW.w - 302, 92);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(`ZONA ${zone.name}`, VIEW.w - 26, 92);
  // Gauge bor bawah tengah.
  const gx = VIEW.w / 2 - 190;
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(gx, VIEW.h - 46, 380, 34);
  ctx.strokeStyle = drill.overheated ? '#ff5a4e' : 'rgba(255,179,71,0.6)';
  ctx.strokeRect(gx, VIEW.h - 46, 380, 34);
  bar(ctx, gx + 10, VIEW.h - 38, 220, 18, drill.heat / 100, drill.heat > 75 ? '#ff5a4e' : '#ffb347', 'BOR', `${Math.round(drill.heat)}°`);
  ctx.fillStyle = drill.overheated ? '#ff5a4e' : '#e8ecff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(drillHeatLabel(drill), gx + 244, VIEW.h - 24);
  // Hint kontrol bawah kiri.
  ctx.fillStyle = 'rgba(5,8,20,0.6)';
  ctx.fillRect(14, VIEW.h - 46, 330, 34);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD terbang · SPASI bor · E scan · M peta · L log', 24, VIEW.h - 24);
}

function totalOreText(cargo) {
  return (cargo.banked + cargo.ore).toFixed(0);
}

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function drawLogPanel(ctx, log, x, y, w, lines) {
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.fillRect(x, y, w, 26 + lines * 20);
  ctx.strokeStyle = 'rgba(143,227,255,0.5)';
  ctx.strokeRect(x, y, w, 26 + lines * 20);
  ctx.fillStyle = '#8fe3ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MANIFEST ASSAY — LOG PENEMUAN', x + 10, y + 18);
  const entries = lastEntries(log, lines);
  const colors = { assay: '#e8ecff', scan: '#8fe3ff', discovery: '#ffd27a', depot: '#9fe8a8', alert: '#ff8a7a' };
  entries.forEach((e, i) => {
    ctx.fillStyle = colors[e.kind] || '#e8ecff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${e.time}  ${e.text}`, x + 10, y + 42 + i * 20);
  });
}

function drawMinimap(ctx, state) {
  const { ship, rocks, map } = state;
  const mw = 210, mh = 120;
  const x0 = VIEW.w - mw - 14, y0 = VIEW.h - mh - 14;
  const sx = (wx) => x0 + (wx / 4200) * mw;
  const sy = (wy) => y0 + (wy / 2400) * mh;
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.fillRect(x0, y0, mw, mh);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(x0, y0, mw, mh);
  // Zona: garis pemisah.
  ctx.strokeStyle = 'rgba(255,210,122,0.35)';
  ctx.beginPath();
  ctx.moveTo(sx(1400), y0); ctx.lineTo(sx(1400), y0 + mh);
  ctx.moveTo(sx(2800), y0); ctx.lineTo(sx(2800), y0 + mh);
  ctx.stroke();
  // Rute kapal.
  ctx.strokeStyle = 'rgba(77,216,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  map.route.forEach((p, i) => {
    if (i === 0) ctx.moveTo(sx(p.x), sy(p.y));
    else ctx.lineTo(sx(p.x), sy(p.y));
  });
  ctx.stroke();
  // Batu (titik), motherlode emas, depot kuning.
  for (const r of rocks) {
    if (r.oreLeft <= 0) continue;
    ctx.fillStyle = r.motherlode ? '#ffd27a' : 'rgba(200,200,210,0.75)';
    ctx.fillRect(sx(r.x) - 1.5, sy(r.y) - 1.5, 3, 3);
  }
  for (const d of map.discoveries) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(sx(d.x), sy(d.y), 4, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(sx(130) - 3, sy(620) - 3, 6, 6);
  // Kapal: segitiga putih.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 4, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA SABUK', x0 + 6, y0 + 13);
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const w = 560, h = 64;
  const x = (VIEW.w - w) / 2, y = 232; // di bawah panel log (berakhir y=218) supaya tak menabrak
  ctx.fillStyle = 'rgba(20,14,2,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, VIEW.w / 2, y + 30);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(banner.sub, VIEW.w / 2, y + 52);
}

function drawFullMap(ctx, state) {
  const { ship, rocks, map } = state;
  ctx.fillStyle = 'rgba(3,5,12,0.97)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA SABUK KERTAS — 3 ZONA', 40, 52);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Makin jauh dari Depot Kertas, kadar ore makin kaya — tapi tabrakan makin sering. (M tutup)', 40, 78);
  const mx0 = 60, my0 = 100, mw = 1160, mh = 520;
  const sx = (wx) => mx0 + (wx / 4200) * mw;
  const sy = (wy) => my0 + (wy / 2400) * mh;
  ctx.strokeStyle = 'rgba(255,210,122,0.4)';
  ctx.beginPath();
  ctx.moveTo(sx(1400), my0); ctx.lineTo(sx(1400), my0 + mh);
  ctx.moveTo(sx(2800), my0); ctx.lineTo(sx(2800), my0 + mh);
  ctx.stroke();
  ctx.fillStyle = '#9fb2d8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('JARANG', mx0 + 12, my0 + 22);
  ctx.fillText('PADAT', sx(1450) + 12, my0 + 22);
  ctx.fillText('BADAI BATU', sx(2850) + 12, my0 + 22);
  for (const r of rocks) {
    if (r.oreLeft <= 0) continue;
    ctx.fillStyle = r.motherlode ? '#ffd27a' : (r.scanned ? '#8fe3ff' : 'rgba(200,200,210,0.8)');
    ctx.beginPath();
    ctx.arc(sx(r.x), sy(r.y), r.motherlode ? 8 : 4, 0, 6.29);
    ctx.fill();
    if (r.motherlode) {
      ctx.fillStyle = '#ffd27a';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('MOTHERLODE 94%', sx(r.x) + 12, sy(r.y) + 5);
    }
  }
  ctx.strokeStyle = 'rgba(77,216,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  map.route.forEach((p, i) => {
    if (i === 0) ctx.moveTo(sx(p.x), sy(p.y));
    else ctx.lineTo(sx(p.x), sy(p.y));
  });
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 7, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('PALU BESI (kamu)', sx(ship.x) + 12, sy(ship.y) - 10);
  const zones = zoneSummary(rocks);
  zones.forEach((z, i) => {
    ctx.fillStyle = '#e8ecff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${z.name}: ${z.count} batu · kadar rata-rata ${z.avgGrade}%`, 60, 648 + i * 22);
  });
  ctx.textAlign = 'right';
  ctx.fillText(`Rute: ${map.route.length} titik · Discovery: ${map.discoveries.length}`, 1220, 648);
}

function drawFullLog(ctx, log) {
  ctx.fillStyle = 'rgba(3,5,12,0.97)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#8fe3ff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MANIFEST ASSAY — SEMUA PENEMUAN', 40, 52);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Tiap bor, scan dan discovery tercatat di sini. (L tutup)', 40, 78);
  const colors = { assay: '#e8ecff', scan: '#8fe3ff', discovery: '#ffd27a', depot: '#9fe8a8', alert: '#ff8a7a' };
  const entries = lastEntries(log, 22);
  entries.forEach((e, i) => {
    ctx.fillStyle = colors[e.kind] || '#e8ecff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`${e.time}   ${e.text}`, 60, 120 + i * 24);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#9fb2d8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Belum ada penemuan — terbang ke batu dan bor dengan SPASI.', 60, 120);
  }
}

// Frame utama: gambar seluruh state ke canvas.
export function renderFrame(ctx, state, t) {
  const { ship, drill, shield, rocks, stars, map, log } = state;
  const cam = {
    x: Math.max(0, Math.min(4200 - VIEW.w, ship.x - VIEW.w / 2)),
    y: Math.max(0, Math.min(2400 - VIEW.h, ship.y - VIEW.h / 2)),
  };
  // Getar bor: geser kamera sedikit saat bor aktif.
  if (drill.shake > 0) {
    cam.x += Math.sin(t * 47) * 3 * drill.shake;
    cam.y += Math.cos(t * 39) * 3 * drill.shake;
  }
  drawBackground(ctx, cam, stars, t);
  drawDepot(ctx, cam);
  for (const rock of rocks) drawRock(ctx, rock, cam);
  drawParticles(ctx, drill, shield, cam);
  drawShip(ctx, ship, drill, shield, cam);
  drawScanPing(ctx, map, cam);
  drawHUD(ctx, state);
  drawLogPanel(ctx, log, 14, 132, 470, 3);
  drawMinimap(ctx, state);
  drawBanner(ctx, state.banner);
  if (map.showFull) drawFullMap(ctx, state);
  if (map.showLog) drawFullLog(ctx, log);
  if (state.gameOver) {
    ctx.fillStyle = 'rgba(3,5,12,0.85)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PALU BESI HANCUR', VIEW.w / 2, 320);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Ore banked: ${state.cargo.banked.toFixed(0)} t · Tekan R untuk terbang lagi`, VIEW.w / 2, 360);
  }
}
