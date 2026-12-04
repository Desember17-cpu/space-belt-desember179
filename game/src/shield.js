// shield.js — perisai + lambung "PALU BESI": tabrakan batu dulu memakan perisai,
// bila perisai habis lambung yang kena. Perisai pulih pelan saat tidak tertabrak.
// Denting perisai + kilat benturan = feel tabrakan.

import { clamp } from './rng.js';

export function createShield() {
  return {
    shield: 100,       // % perisai
    hull: 100,         // % lambung — 0 = kapal hancur
    regenDelay: 0,     // detik sejak tabrakan terakhir
    flash: 0,          // kilat benturan untuk render
    sparks: [],        // percikan benturan
  };
}

// Tabrakan dengan batu: damage sebanding kecepatan relatif + ukuran batu.
export function hitRock(shield, speed, rockR, shipX, shipY) {
  const dmg = clamp(speed * 0.09 + rockR * 0.12, 4, 26);
  const absorbed = Math.min(shield.shield, dmg);
  shield.shield -= absorbed;
  shield.hull = clamp(shield.hull - (dmg - absorbed) * 1.4, 0, 100);
  shield.regenDelay = 0;
  shield.flash = 1;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    shield.sparks.push({
      x: shipX, y: shipY,
      vx: Math.cos(a) * (60 + k * 14), vy: Math.sin(a) * (60 + k * 14),
      life: 0.5, size: 2,
    });
  }
  return dmg;
}

export function updateShield(shield, dt) {
  shield.regenDelay += dt;
  if (shield.regenDelay > 4 && shield.shield < 100) {
    shield.shield = clamp(shield.shield + 5 * dt, 0, 100);
  }
  if (shield.flash > 0) shield.flash -= dt * 2.5;
  for (const s of shield.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  shield.sparks = shield.sparks.filter((s) => s.life > 0);
  return shield;
}

export function shipDestroyed(shield) {
  return shield.hull <= 0;
}

export function shieldStatus(shield) {
  if (shield.shield <= 0) return 'PERISAI HABIS';
  if (shield.shield < 30) return 'PERISAI KRITIS';
  return 'PERISAI OK';
}
