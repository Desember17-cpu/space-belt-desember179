
// main.js — "SABUK BATU": loop game, input, status screenshot deterministik.
// Kapal prospektor PALU BESI mengebor asteroid di SABUK KERTAS: ore, perisai, fuel,
// waktu, manifest assay, motherlode + artefak. Seed tetap 3303.

import { mulberry32 } from './rng.js';
import { createProspector, updateProspector, shipSpeed } from './prospector.js';
import { generateBelt, nearestRock, updateRocks } from './asteroids.js';
import { createDrill, updateDrill } from './drill.js';
import { createCargo, loadOre, nearDepot, unloadAtDepot } from './cargo.js';
import { createShield, hitRock, updateShield, shipDestroyed } from './shield.js';
import { createAssayLog, addLog, logAssay, logScan, logDiscovery, logDepot, logAlert } from './assayLog.js';
import { createBeltMap, fireScan, updateMap, addDiscovery } from './beltMap.js';
import { renderFrame, makeStars, VIEW } from './render.js';

const SEED = 3303;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const state = {
  ship: createProspector(),
  rocks: generateBelt(SEED),
  drill: createDrill(),
  cargo: createCargo(),
  shield: createShield(),
  fuel: { amount: 100, max: 100 },
  log: createAssayLog(),
  map: createBeltMap(),
  stars: makeStars(SEED),
  missionSeconds: 0,
  banner: null,
  bannerT: 0,
  gameOver: false,
  muted: false,
  audio: null,
  oreMined: 0,
};

const input = { thrust: false, left: false, right: false, drill: false };

// ---- audio: WebAudio synthesized, tanpa aset ----
function ensureAudio() {
  if (state.audio || state.muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    state.audio = new AC();
  } catch { state.audio = null; }
}
function beep(freq, dur, type, vol) {
  if (!state.audio) return;
  const t0 = state.audio.currentTime;
  const o = state.audio.createOscillator();
  const g = state.audio.createGain();
  o.type = type || 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.08, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(state.audio.destination);
  o.start(t0);
  o.stop(t0 + dur);
}
function soundDrillTick() { beep(90 + (state.drill.heat % 40), 0.05, 'square', 0.03); }
function soundClink() { beep(1250, 0.12, 'triangle', 0.1); beep(1900, 0.08, 'sine', 0.06); }
function soundDiscovery() { beep(523, 0.16, 'sine', 0.1); setTimeout(() => beep(784, 0.22, 'sine', 0.1), 140); }
function soundScan() { beep(880, 0.1, 'sine', 0.07); setTimeout(() => beep(660, 0.12, 'sine', 0.07), 110); }

function showBanner(title, sub, seconds) {
  state.banner = { title, sub };
  state.bannerT = seconds || 4;
}

// ---- aksi game ----
function onOreMined(tons, rock) {
  const taken = loadOre(state.cargo, tons);
  state.oreMined += taken;
  if (taken > 0 && state.drill.progress < 0.02) {
    logAssay(state.log, state.missionSeconds, rock, taken);
  }
  if (state.cargo.ore >= state.cargo.capacity - 0.01 && !state.cargo.warnedFull) {
    state.cargo.warnedFull = true;
    logAlert(state.log, state.missionSeconds, 'KARGO PENUH — kembali ke Depot Kertas untuk bongkar');
    showBanner('KARGO PENUH', 'Kapal makin lamban — bongkar di Depot Kertas', 4);
  }
}

function onDiscovery(kind, rock) {
  logDiscovery(state.log, state.missionSeconds, kind, rock);
  addDiscovery(state.map, kind, rock);
  soundDiscovery();
  if (kind === 'motherlode') {
    showBanner('MOTHERLODE DITEMUKAN!', `${rock.name} — kadar 94% · urat emas murni`, 5);
  } else {
    showBanner('ARTEFAK KUNO!', `${rock.name} — ukiran bukan buatan manusia`, 5);
  }
}

function onOverheat() {
  logAlert(state.log, state.missionSeconds, 'BOR OVERHEAT! Lambung rusak — biarkan dingin');
  state.shield.hull = Math.max(0, state.shield.hull - 6);
  showBanner('BOR OVERHEAT!', 'Lambung -6% · lepas tombol bor sampai dingin', 3.5);
}

function doScan() {
  ensureAudio();
  const rock = fireScan(state.map, state.ship, state.rocks);
  soundScan();
  if (rock) logScan(state.log, state.missionSeconds, rock);
}

function tryUnload() {
  if (!nearDepot(state.ship)) return;
  const moved = unloadAtDepot(state.cargo);
  if (moved > 0) {
    state.cargo.warnedFull = false;
    state.fuel.amount = state.fuel.max; // depot mengisi fuel
    logDepot(state.log, state.missionSeconds, moved, state.cargo.banked);
    showBanner('ORE DIBONGKAR', `${moved.toFixed(0)} t masuk bank · fuel diisi penuh`, 4);
    soundClink();
  }
}

// ---- update ----
let lastT = 0;
let collCooldown = 0;

function step(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  if (!state.gameOver) {
    state.missionSeconds += dt;
    updateProspector(state.ship, input, state.cargo.ore, dt, state.fuel);
    updateRocks(state.rocks, dt);
    updateDrill(state.drill, state.ship, state.rocks, input, dt, onOreMined, onDiscovery, onOverheat);
    updateShield(state.shield, dt);
    updateMap(state.map, state.ship, dt);
    if (state.drill.active && Math.floor(now / 90) !== Math.floor((now - dt * 1000) / 90)) soundDrillTick();
    // Tabrakan kapal-batu: perisai dulu, lalu lambung.
    collCooldown -= dt;
    if (collCooldown <= 0) {
      const rock = nearestRock(state.rocks, state.ship.x, state.ship.y, state.ship.radius + 6);
      if (rock) {
        const speed = shipSpeed(state.ship);
        const dmg = hitRock(state.shield, speed, rock.r, state.ship.x, state.ship.y);
        rock.hitFlash = 1;
        // Pantul kapal menjauh dari batu.
        const dx = state.ship.x - rock.x, dy = state.ship.y - rock.y;
        const d = Math.hypot(dx, dy) || 1;
        state.ship.vx += (dx / d) * 120;
        state.ship.vy += (dy / d) * 120;
        soundClink();
        logAlert(state.log, state.missionSeconds, `TABRAKAN ${rock.name} — perisai -${dmg.toFixed(0)}%`);
        collCooldown = 0.9;
      }
    }
    // Bongkar otomatis saat merapat ke depot.
    tryUnload();
    if (state.bannerT > 0) {
      state.bannerT -= dt;
      if (state.bannerT <= 0) state.banner = null;
    }
    if (shipDestroyed(state.shield)) state.gameOver = true;
  }
  renderFrame(ctx, state, now / 1000);
  requestAnimationFrame(step);
}

// ---- input ----
const KEYMAP = {
  ArrowUp: 'thrust', KeyW: 'thrust',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'drill',
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  ensureAudio();
  const k = KEYMAP[e.code];
  if (k) input[k] = true;
  if (e.code === 'KeyE' && !e.repeat) doScan();
  if (e.code === 'KeyM' && !e.repeat) { state.map.showFull = !state.map.showFull; state.map.showLog = false; }
  if (e.code === 'KeyL' && !e.repeat) { state.map.showLog = !state.map.showLog; state.map.showFull = false; }
  if (e.code === 'KeyR' && state.gameOver) resetGame();
  if (e.code === 'KeyN' && !e.repeat) { state.muted = !state.muted; }
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.code];
  if (k) input[k] = false;
});
canvas.addEventListener('mousedown', () => { ensureAudio(); input.drill = true; });
window.addEventListener('mouseup', () => { input.drill = false; });

function resetGame() {
  state.ship = createProspector();
  state.rocks = generateBelt(SEED);
  state.drill = createDrill();
  state.cargo = createCargo();
  state.shield = createShield();
  state.fuel.amount = 100;
  state.log = createAssayLog();
  state.map = createBeltMap();
  state.missionSeconds = 0;
  state.gameOver = false;
  addLog(state.log, 0, 'PALU BESI lepas dari Depot Kertas — sabuk menunggu', 'depot');
}

// ---- status screenshot deterministik (?shot=cover|play|log|map) ----
function applyShot(shot) {
  // Posisi awal baku: kapal di tengah zona PADAT, dekat batu kaya.
  const rnd = mulberry32(SEED + 7);
  void rnd;
  const ml = state.rocks.find((r) => r.motherlode);
  const art = state.rocks.find((r) => r.artifact);
  const rich = state.rocks.filter((r) => r.grade >= 70 && !r.motherlode)[0];
  addLog(state.log, 0, 'PALU BESI lepas dari Depot Kertas — sabuk menunggu', 'depot');
  if (shot === 'cover') {
    // Hero: kapal mengebor motherlode, panas 62, ore sudah 86 t, shield 82%.
    state.ship.x = ml.x - 95; state.ship.y = ml.y + 30;
    state.ship.angle = Math.atan2(ml.y - state.ship.y, ml.x - state.ship.x);
    state.ship.vx = 12; state.ship.vy = -6;
    state.ship.thrusting = true;
    state.drill.heat = 62; state.drill.active = true; state.drill.target = ml; state.drill.progress = 0.45;
    state.drill.shake = 1;
    state.cargo.ore = 86; state.cargo.banked = 214;
    state.shield.shield = 82; state.shield.hull = 100;
    state.fuel.amount = 68;
    state.missionSeconds = 754;
    ml.scanned = true; rich.scanned = true;
    state.map.ping = { x: state.ship.x, y: state.ship.y, t: 0.3 };
    state.map.pingTarget = ml;
    addLog(state.log, 312, 'Batu 209-B — kadar 71% · +12,4 t ore', 'assay');
    addLog(state.log, 588, 'SCAN Batu 999-M — kadar 94% · EMAS · 102 t tersisa', 'scan');
    addLog(state.log, 731, 'MOTHERLODE! Batu 999-M kadar 94% — urat emas murni', 'discovery');
    showBanner('MOTHERLODE DITEMUKAN!', 'Batu 999-M — kadar 94% · urat emas murni', 999);
  } else if (shot === 'play') {
    // Aksi: bor panas 88 di batu kaya zona BADAI, perisai habis tertabrak, serpihan beterbangan.
    state.ship.x = rich.x - 88; state.ship.y = rich.y + 44;
    state.ship.angle = Math.atan2(rich.y - state.ship.y, rich.x - state.ship.x);
    state.ship.vx = 40; state.ship.vy = 18;
    state.ship.thrusting = true;
    state.drill.heat = 88; state.drill.active = true; state.drill.target = rich; state.drill.progress = 0.7;
    state.drill.shake = 1;
    for (let k = 0; k < 10; k++) {
      state.drill.chips.push({ x: state.ship.x + 40 + k * 6, y: state.ship.y - 20 + k * 5, vx: 40 + k * 8, vy: 60 + k * 6, life: 0.6, size: 3 });
    }
    state.shield.shield = 34; state.shield.hull = 91; state.shield.flash = 0.8;
    for (let k = 0; k < 6; k++) {
      state.shield.sparks.push({ x: state.ship.x + k * 8, y: state.ship.y - 24 + k * 4, vx: 50, vy: -30, life: 0.4, size: 2 });
    }
    state.cargo.ore = 104; state.cargo.banked = 96;
    state.fuel.amount = 41;
    state.missionSeconds = 1123;
    rich.scanned = true; ml.scanned = true;
    addLog(state.log, 640, 'Batu 318-D — kadar 68% · +9,8 t ore', 'assay');
    addLog(state.log, 901, 'TABRAKAN Batu 077-A — perisai -18%', 'alert');
    addLog(state.log, 1102, 'SCAN Batu 233-E — kadar 82% · EMAS · 88 t tersisa', 'scan');
    showBanner('BOR PANAS — 88°!', 'Lepas bor sebelum overheat merusak lambung', 999);
  } else if (shot === 'log') {
    // Panel log penuh: manifest assay + artefak ditemukan.
    state.ship.x = art.x - 120; state.ship.y = art.y + 60;
    state.ship.angle = Math.atan2(art.y - state.ship.y, art.x - state.ship.x);
    state.cargo.ore = 57; state.cargo.banked = 301;
    state.shield.shield = 74;
    state.fuel.amount = 55;
    state.missionSeconds = 1480;
    art.scanned = true;
    addLog(state.log, 204, 'Batu 117-A — kadar 62% · +8,4 t ore', 'assay');
    addLog(state.log, 466, 'SCAN Batu 042-C — kadar 57% · BESI · 64 t tersisa', 'scan');
    addLog(state.log, 812, 'Batu 209-B — kadar 71% · +12,4 t ore', 'assay');
    addLog(state.log, 1055, 'MOTHERLODE! Batu 999-M kadar 94% — urat emas murni', 'discovery');
    addLog(state.log, 1290, 'ARTEFAK KUNO di Batu 313-X — ukiran bukan buatan manusia', 'discovery');
    addLog(state.log, 1420, 'DEPOT: bongkar 96 t · total banked 301 t', 'depot');
    state.map.showLog = true;
  } else if (shot === 'map') {
    // Peta penuh: rute panjang ke BADAI, motherlode + artefak ter-mark.
    state.ship.x = 3050; state.ship.y = 1180;
    state.ship.angle = -0.6;
    state.cargo.ore = 73; state.cargo.banked = 188;
    state.shield.shield = 66;
    state.fuel.amount = 47;
    state.missionSeconds = 1690;
    ml.scanned = true; art.scanned = true;
    addDiscovery(state.map, 'motherlode', ml);
    addDiscovery(state.map, 'artifact', art);
    // Rute: depot -> JARANG -> PADAT -> BADAI.
    const pts = [[130, 620], [500, 700], [900, 900], [1300, 800], [1700, 1000], [2100, 900], [2500, 1100], [2800, 1000], [3050, 1180]];
    state.map.route = pts.map(([x, y]) => ({ x, y }));
    addLog(state.log, 812, 'MOTHERLODE! Batu 999-M kadar 94% — urat emas murni', 'discovery');
    addLog(state.log, 1290, 'ARTEFAK KUNO di Batu 313-X — ukiran bukan buatan manusia', 'discovery');
    addLog(state.log, 1610, 'SCAN Batu 233-E — kadar 82% · EMAS · 88 t tersisa', 'scan');
    state.map.showFull = true;
  }
  // Satu frame langsung (untuk screenshot headless yang cepat).
  renderFrame(ctx, state, 1.2);
}

if (SHOT) {
  applyShot(SHOT);
  // Mode screenshot: frame statis deterministik — loop TIDAK jalan supaya
  // panas bor, posisi kapal dan banner tidak berubah sebelum jepretan.
} else {
  addLog(state.log, 0, 'PALU BESI lepas dari Depot Kertas — sabuk menunggu', 'depot');
  requestAnimationFrame(step);
}
