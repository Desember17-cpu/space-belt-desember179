// audio.js — suara WebAudio synthesized (tanpa file aset, tanpa network).
// Satu tugas: bunyi game. Inisialisasi malas saat gestur pertama; gagal = diam.
let actx = null;
let drillOsc = null, drillGain = null;

export function initAudio() {
  try {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC();
    }
    if (actx.state === "suspended") actx.resume();
  } catch (e) { actx = null; }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!actx) return;
  try {
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, actx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, actx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch (e) { /* diam */ }
}

export function playScanPing() { tone(880, 0.35, "sine", 0.1, 1320); }
export function playShieldHit() { tone(180, 0.25, "square", 0.14, 90); tone(1200, 0.12, "triangle", 0.08); }
export function playDiscovery() {
  tone(523, 0.3, "triangle", 0.14);
  setTimeout(() => tone(659, 0.3, "triangle", 0.14), 140);
  setTimeout(() => tone(784, 0.5, "triangle", 0.16), 280);
}
export function playBank() { tone(660, 0.15, "sine", 0.12); setTimeout(() => tone(990, 0.3, "sine", 0.12), 120); }

export function setDrillHum(on) {
  if (!actx) return;
  try {
    if (on && !drillOsc) {
      drillOsc = actx.createOscillator();
      drillGain = actx.createGain();
      drillOsc.type = "sawtooth";
      drillOsc.frequency.setValueAtTime(70, actx.currentTime);
      drillGain.gain.setValueAtTime(0.045, actx.currentTime);
      drillOsc.connect(drillGain); drillGain.connect(actx.destination);
      drillOsc.start();
    } else if (!on && drillOsc) {
      drillOsc.stop();
      drillOsc.disconnect(); drillGain.disconnect();
      drillOsc = null; drillGain = null;
    }
  } catch (e) { drillOsc = null; }
}
