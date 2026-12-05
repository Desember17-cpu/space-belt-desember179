// cargo.js — kargo 120 t maks + bank ore di STASIUN BANK (tepi kiri).
// Satu tugas: muatan + skor banked. Target: bank 300 t.
export function makeCargo() {
  return { load: 0, banked: 0, max: 120, target: 300 };
}

export function addOre(cargo, tons) {
  const room = cargo.max - cargo.load;
  const added = Math.min(room, tons);
  cargo.load += added;
  return added;
}

// Stasiun bank di tepi kiri (x < 70). Tekan E di dekat stasiun = bank semua ore.
export function nearStation(ship) {
  return ship.x < 90 && ship.y > 300 && ship.y < 430;
}

export function tryBank(cargo, ship) {
  if (!nearStation(ship) || cargo.load <= 0) return 0;
  const banked = cargo.load;
  cargo.banked += banked;
  cargo.load = 0;
  return banked;
}

export function drawStation(ctx, t) {
  // STASIUN BANK: struktur besar tepi kiri dengan lampu + dok.
  const x = 18, y = 330;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#2a3550";
  ctx.fillRect(0, -34, 46, 68);
  ctx.fillStyle = "#3d4f78";
  ctx.fillRect(46, -22, 26, 44);
  ctx.strokeStyle = "#8fb8ff"; ctx.lineWidth = 2;
  ctx.strokeRect(0, -34, 46, 68);
  ctx.strokeRect(46, -22, 26, 44);
  // Jendela menyala.
  ctx.fillStyle = "#ffd23d";
  for (let i = 0; i < 3; i++) ctx.fillRect(8, -26 + i * 20, 12, 8);
  // Antena + lampu denyut.
  ctx.strokeStyle = "#8fb8ff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(23, -34); ctx.lineTo(23, -52); ctx.stroke();
  const blink = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.fillStyle = "rgba(255,60,60," + blink + ")";
  ctx.beginPath(); ctx.arc(23, -54, 4, 0, Math.PI * 2); ctx.fill();
  // Dok + label.
  ctx.strokeStyle = "rgba(143,184,255,0.6)";
  ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(86, 0, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillStyle = "#8fb8ff";
  ctx.fillText("STASIUN BANK", 8, y - 62);
  ctx.font = "12px Arial, sans-serif";
  ctx.fillStyle = "#c8d4e8";
  ctx.fillText("E = bank ore", 8, y + 52);
}

// cargo.js — lanjutan: panel kargo di HUD (angka besar + bar muatan).
export function drawCargoHud(ctx, cargo, x, y) {
  ctx.font = "bold 40px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(Math.floor(cargo.banked) + " t ORE", x, y);
  ctx.font = "14px Arial, sans-serif";
  ctx.fillStyle = "#c8d4e8";
  ctx.fillText("kargo " + Math.floor(cargo.load) + "/" + cargo.max + " · banked " + Math.floor(cargo.banked) + " t · target " + cargo.target + " t", x, y + 22);
  // Bar muatan kecil.
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x, y + 30, 180, 8);
  ctx.fillStyle = cargo.load >= cargo.max ? "#ff5544" : "#ffd23d";
  ctx.fillRect(x, y + 30, 180 * (cargo.load / cargo.max), 8);
  if (cargo.load >= cargo.max) {
    ctx.font = "bold 12px Arial, sans-serif";
    ctx.fillStyle = "#ff8a7a";
    ctx.fillText("KARGO PENUH — kembali ke STASIUN BANK", x, y + 54);
  }
}
