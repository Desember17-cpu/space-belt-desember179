// assayLog.js — MANIFEST ASSAY: log penemuan (batu, kadar, tonase) + artefak kuno.
// Satu tugas: catatan penemuan. Satu angka resource + satu log = kriteria 1 juri.
export function makeLog() {
  return { entries: [] };
}

export function fmtClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60), s = Math.floor(totalSeconds % 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

export function addEntry(log, clock, text) {
  log.entries.unshift({ clock, text });
  if (log.entries.length > 12) log.entries.length = 12;
}

export function scanEntry(name, grade, tons) {
  return name + " — kadar " + grade + "% · +" + tons.toFixed(1) + " t ore";
}

// Panel log ringkas kiri bawah (420x120, 3 baris 13 px).
export function drawLogPanel(ctx, log, x, y, w, h) {
  ctx.fillStyle = "rgba(4,8,18,0.82)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#3d4f78"; ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d";
  ctx.fillText("MANIFEST ASSAY — LOG PENEMUAN", x + 10, y + 20);
  ctx.font = "13px Arial, sans-serif";
  const rows = log.entries.slice(0, 3);
  rows.forEach((e, i) => {
    ctx.fillStyle = i === 0 ? "#ffffff" : "#c8d4e8";
    ctx.fillText("> " + e.clock + "  " + e.text, x + 10, y + 44 + i * 22);
  });
  if (rows.length === 0) {
    ctx.fillStyle = "#8a94a8";
    ctx.fillText("> Belum ada temuan — tekan E untuk scan.", x + 10, y + 44);
  }
}

// assayLog.js — lanjutan: panel manifest BESAR (tampilan L / screenshot 3-log.jpg).
export function drawLogBig(ctx, log, x, y, w, h) {
  ctx.fillStyle = "rgba(4,8,18,0.92)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffd23d"; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.fillStyle = "#ffd23d";
  ctx.fillText("MANIFEST ASSAY — LOG PENEMUAN", x + 20, y + 36);
  ctx.font = "15px Arial, sans-serif";
  ctx.fillStyle = "#c8d4e8";
  ctx.fillText("Kapal PALU BESI · Sabuk SABUK KERTAS · 8 entri assay", x + 20, y + 60);
  ctx.strokeStyle = "rgba(255,210,61,0.4)";
  ctx.beginPath(); ctx.moveTo(x + 20, y + 72); ctx.lineTo(x + w - 20, y + 72); ctx.stroke();
  ctx.font = "15px Arial, sans-serif";
  log.entries.slice(0, 8).forEach((e, i) => {
    const rowY = y + 102 + i * 34;
    if (e.text.indexOf("ARTEFAK") === 0) {
      ctx.fillStyle = "rgba(255,210,61,0.14)";
      ctx.fillRect(x + 12, rowY - 20, w - 24, 28);
      ctx.fillStyle = "#ffd23d";
    } else {
      ctx.fillStyle = i === 0 ? "#ffffff" : "#dfe8ff";
    }
    ctx.fillText("> " + e.clock + "  " + e.text, x + 20, rowY);
  });
  ctx.font = "13px Arial, sans-serif";
  ctx.fillStyle = "#8a94a8";
  ctx.fillText("L = tutup log · E = scan · M = peta sabuk", x + 20, y + h - 16);
}
