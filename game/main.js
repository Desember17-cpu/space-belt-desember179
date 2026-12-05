// main.js — SABUK BATU v2: prospector PALU BESI di sabuk SABUK KERTAS.
// Bootstrap + loop langkah-tetap (dt 1/60, jam virtual) + staging adegan (?scene=).
// Deterministik: seed mulberry32(1793); tanpa jam dinding / acak tak ber-seed.
import { mulberry32, makeBelt, updateAsteroids, drawAsteroid, drawAsteroidLabel } from "./asteroids.js";
import { makeShip, updateShip, drawThrustTrail, drawShip } from "./prospector.js";
import { makeDrill, updateDrill, spawnSparks, updateParticles, drawParticles, drawDrillBar } from "./drill.js";
import { makeCargo, addOre, nearStation, tryBank, drawStation, drawCargoHud } from "./cargo.js";
import { makeShield, checkCollisions, updateShield, drawShieldRing, drawShieldHud } from "./shield.js";
import { makeLog, addEntry, fmtClock, scanEntry, drawLogPanel, drawLogBig } from "./assayLog.js";
import { zoneAt, drawMiniMap, drawFullMap } from "./beltMap.js";
import { makeStars, drawBackground, drawScanPing, drawBanner, drawHudFrame, drawGoldFlash } from "./render.js";
import { initAudio, playScanPing, playShieldHit, playDiscovery, playBank, setDrillHum } from "./audio.js";

const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const SCENE = params.get("scene") || "game";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function buildState(scene) {
  const rng = mulberry32(1793);
  const belt = makeBelt(rng);
  const stars = makeStars(rng, 240);
  const state = {
    scene, rng, belt, stars,
    ship: makeShip(120, 365),
    drill: makeDrill(),
    cargo: makeCargo(),
    shield: makeShield(),
    hull: { value: 100 },
    log: makeLog(),
    particles: [],
    keys: {},
    frame: 0, t: 0,
    fuel: 100, timeLeft: 900,
    scan: { x: 0, y: 0, t: 0 },
    banner: { show: false, title: "", sub: "" },
    goldFlash: 0,
    showMap: false, showLog: false,
    trail: [],
    frozenDrill: false, keepFlash: false, keepScan: false,
    artifactFound: false,
  };
  if (scene === "cover") {
    state.ship = makeShip(640, 392);
    state.ship.angle = Math.atan2(410 - 392, 760 - 640);
    state.ship.vx = 12; state.ship.vy = 4;
    state.drill.heat = 62; state.drill.active = true; state.frozenDrill = true;
    state.cargo.load = 86; state.cargo.banked = 214;
    state.shield.value = 82; state.fuel = 68; state.timeLeft = 754;
    state.banner = { show: true, title: "MOTHERLODE DITEMUKAN!", sub: "Batu 999-M — kadar 94% · urat emas murni" };
    state.goldFlash = 0.12; state.keepScan = true;
    state.scan = { x: 760, y: 410, t: 0.45 };
    addEntry(state.log, "02:03", "MOTHERLODE Batu 999-M — kadar 94% · urat emas murni");
    addEntry(state.log, "04:47", scanEntry("Batu 117-A", 58, 9.8));
    addEntry(state.log, "05:12", scanEntry("Batu 209-B", 71, 12.4));
    state.log.entries.reverse();
    state.belt.mother.scanned = true;
  } else if (scene === "play") {
    state.ship = makeShip(1062, 300);
    state.ship.angle = -0.6; state.ship.vx = -40; state.ship.vy = 26;
    state.cargo.load = 110; state.cargo.banked = 96;
    state.shield.value = 45; state.fuel = 41; state.timeLeft = 623;
    state.keepFlash = true;
    state.drill.heat = 34;
    state.belt.mother.scanned = false;
    addEntry(state.log, "03:10", scanEntry("Batu 410-F", 83, 14.6));
    addEntry(state.log, "03:44", scanEntry("Batu 208-D", 66, 11.0));
    addEntry(state.log, "04:15", "Tabrakan! Shield -15 · serpihan beterbangan");
    state.log.entries.reverse();
    for (let i = 0; i < 26; i++) {
      state.particles.push({
        x: 1062 + (state.rng() - 0.5) * 160, y: 300 + (state.rng() - 0.5) * 140,
        vx: (state.rng() - 0.5) * 220, vy: (state.rng() - 0.5) * 220,
        life: 0.6 + state.rng() * 0.5, max: 1.1, size: 1.5 + state.rng() * 2.5,
        color: state.rng() < 0.3 ? "#8fd8ff" : "#c9b18a",
      });
    }
  } else if (scene === "log") {
    state.ship = makeShip(700, 430);
    state.ship.angle = 0.4;
    state.cargo.load = 64; state.cargo.banked = 214;
    state.shield.value = 82; state.fuel = 68; state.timeLeft = 754;
    state.showLog = true;
    state.belt.mother.scanned = false;
    const rows = [
      ["01:44", scanEntry("Batu 512-B", 39, 5.2)],
      ["02:03", "MOTHERLODE Batu 999-M — kadar 94% · urat emas murni"],
      ["02:20", "ARTEFAK KUNO — relik pembangun sabuk · +150 t bonus"],
      ["02:58", scanEntry("Batu 410-F", 83, 14.6)],
      ["03:31", scanEntry("Batu 208-D", 66, 11.0)],
      ["04:02", scanEntry("Batu 331-C", 44, 7.1)],
      ["04:47", scanEntry("Batu 117-A", 58, 9.8)],
      ["05:12", scanEntry("Batu 209-B", 71, 12.4)],
    ];
    for (const [c, tx] of rows) state.log.entries.push({ clock: c, text: tx });
    state.log.entries.reverse();
  } else if (scene === "map") {
    state.ship = makeShip(880, 470);
    state.ship.angle = -2.2;
    state.cargo.load = 86; state.cargo.banked = 214;
    state.shield.value = 82; state.fuel = 68; state.timeLeft = 754;
    state.showMap = true;
    state.belt.mother.scanned = false;
    state.trail = [
      { x: 60, y: 365 }, { x: 220, y: 330 }, { x: 380, y: 390 },
      { x: 540, y: 350 }, { x: 700, y: 420 }, { x: 850, y: 380 }, { x: 880, y: 470 },
    ];
  }
  return state;
}

const state = buildState(SCENE);
window.__frame = 0;
window.__state = state;

addEventListener("keydown", (e) => {
  initAudio();
  const k = e.key.toLowerCase();
  state.keys[k] = true;
  if (k === " ") e.preventDefault();
  if (k === "e") doScanOrBank();
  if (k === "m") state.showMap = !state.showMap;
  if (k === "l") state.showLog = !state.showLog;
});
addEventListener("keyup", (e) => { state.keys[e.key.toLowerCase()] = false; });
addEventListener("pointerdown", initAudio);

function doScanOrBank() {
  if (nearStation(state.ship) && state.cargo.load > 0) {
    const banked = tryBank(state.cargo, state.ship);
    if (banked > 0) {
      addEntry(state.log, fmtClock(900 - state.timeLeft), "Bank ore +" + Math.floor(banked) + " t di STASIUN BANK");
      playBank();
    }
    return;
  }
  // Scan: ping 450 px, ungkap kadar + nama asteroid terdekat.
  state.scan = { x: state.ship.x, y: state.ship.y, t: 0.9 };
  playScanPing();
  const all = state.belt.asteroids.concat([state.belt.mother]);
  let best = null, bestD = 1e9;
  for (const a of all) {
    const d = Math.hypot(a.x - state.ship.x, a.y - state.ship.y);
    if (d < 450 && d < bestD) { bestD = d; best = a; }
  }
  if (best) {
    best.scanned = true; best.scannedAt = state.t;
    addEntry(state.log, fmtClock(900 - state.timeLeft), scanEntry(best.name, best.grade, 12.4));
    if (best.motherlode && !state.artifactFound) {
      state.artifactFound = true;
      state.banner = { show: true, title: "MOTHERLODE DITEMUKAN!", sub: "Batu 999-M — kadar 94% · urat emas murni" };
      state.goldFlash = 0.5;
      playDiscovery();
      addEntry(state.log, fmtClock(900 - state.timeLeft), "ARTEFAK KUNO — relik pembangun sabuk · +150 t bonus");
    }
  }
}

function zoneName() { return zoneAt(state.ship.x); }

function step(dt) {
  state.t += dt;
  state.frame++;
  window.__frame = state.frame;
  const staged = state.scene !== "game";
  if (!staged) {
    updateShip(state.ship, state.keys, dt, state.cargo.load);
    if (state.ship.thrusting) state.fuel = Math.max(0, state.fuel - 0.8 * dt);
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const res = updateDrill(state.drill, state.ship, state.belt, !!state.keys[" "], dt);
    if (res.ore > 0) addOre(state.cargo, res.ore);
    if (res.overheatNow) { state.shield.value = Math.max(0, state.shield.value - 5); }
    spawnSparks(state.particles, state.ship, state.drill, state.rng, dt);
    setDrillHum(state.drill.active);
    const hits = checkCollisions(state.ship, state.belt, state.shield, state.hull, state.t, state.particles, state.rng);
    if (hits > 0) playShieldHit();
    updateShield(state.shield, dt, state.t);
    if (state.scan.t > 0) state.scan.t -= dt;
    if (state.banner.show && state.t > 6) state.banner.show = false;
    if (state.goldFlash > 0) state.goldFlash = Math.max(0, state.goldFlash - dt * 0.4);
    if (state.frame % 30 === 0) state.trail.push({ x: state.ship.x, y: state.ship.y });
    if (state.trail.length > 40) state.trail.shift();
  } else {
    // Adegan staging: momen beku yang hidup — bor berputar, serpihan beterbangan.
    if (state.scene === "cover") {
      spawnSparks(state.particles, state.ship, state.drill, state.rng, dt);
      state.ship.angle = Math.atan2(410 - state.ship.y, 760 - state.ship.x);
    }
    if (state.scene === "play") {
      state.shield.flash = 0.35;
      if (state.frame % 4 === 0) {
        state.particles.push({
          x: state.ship.x + (state.rng() - 0.5) * 120, y: state.ship.y + (state.rng() - 0.5) * 100,
          vx: (state.rng() - 0.5) * 200, vy: (state.rng() - 0.5) * 200,
          life: 0.7, max: 0.7, size: 2 + state.rng() * 2, color: "#8fd8ff",
        });
      }
    }
  }
  updateAsteroids(state.belt, dt, state.t);
  updateParticles(state.particles, dt);
}

function render() {
  const s = state;
  drawBackground(ctx, s.stars, s.t);
  // Asteroid parallax: jauh -> tengah -> dekat (+ motherlode).
  for (const d of s.belt.decor.filter((a) => a.layer === 0)) drawAsteroid(ctx, d, s.t, 110, 90);
  for (const d of s.belt.decor.filter((a) => a.layer === 1)) drawAsteroid(ctx, d, s.t, 110, 90);
  drawStation(ctx, s.t);
  for (const a of s.belt.asteroids) drawAsteroid(ctx, a, s.t, 110, 90);
  drawAsteroid(ctx, s.belt.mother, s.t, 110, 90);
  // Label scan (hanya yang terungkap), 12 px di atas batu.
  for (const a of s.belt.asteroids) if (a.scanned && s.t - a.scannedAt < 8) drawAsteroidLabel(ctx, a);
  if (s.belt.mother.scanned) drawAsteroidLabel(ctx, s.belt.mother);
  // Efek di bawah kapal: ping scan + partikel + cincin perisai.
  drawScanPing(ctx, s.scan);
  drawParticles(ctx, s.particles);
  drawShieldRing(ctx, s.ship, s.shield, s.t);
  // Kapal SELALU di atas efek.
  drawThrustTrail(ctx, s.ship, s.t);
  drawShip(ctx, s.ship, s.drill.active, s.t);
  drawGoldFlash(ctx, s.goldFlash);
  // HUD lengkap.
  drawHudFrame(ctx, s);
  drawCargoHud(ctx, s.cargo, 24, 78);
  if (!s.showMap) drawShieldHud(ctx, s.shield, s.fuel, s.timeLeft, zoneName(), 968, 44);
  if (!s.showMap) drawLogPanel(ctx, s.log, 24, 576, 420, 120);
  if (!s.showMap) drawMiniMap(ctx, s.belt, s.ship, 1056, 556, 200, 140);
  drawDrillBar(ctx, s.drill, 530, 668, 220, 26);
  drawBanner(ctx, s.banner, s.t);
  if (s.showLog) drawLogBig(ctx, s.log, 290, 130, 700, 420);
  if (s.showMap) drawFullMap(ctx, s.belt, s.ship, s.trail, 190, 130, 900, 500);
  if (s.hull.value <= 0) {
    ctx.fillStyle = "rgba(4,8,18,0.85)";
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = "center";
    ctx.font = "bold 40px Arial, sans-serif";
    ctx.fillStyle = "#ff5544";
    ctx.fillText("LAMBUNG HANCUR", 640, 340);
    ctx.font = "20px Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("PALU BESI hancur di sabuk — banked " + Math.floor(s.cargo.banked) + " t tetap tersimpan.", 640, 380);
    ctx.textAlign = "left";
  }
}

function loop() {
  step(1 / 60);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
