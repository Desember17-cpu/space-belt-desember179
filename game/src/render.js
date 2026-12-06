// Drawing only: the world's state and the current screen in, pixels out.
// The camera shows a 1280x720 window onto the 2560x1440 world; the HUD is
// drawn afterwards in screen space, every label on its own solid panel, so
// no HUD text ever touches a planet or a rock (the v2 defect this version
// fixes). Flat canvas shapes, gradients and text only — no images, no
// network. Text that holds a number is rebuilt only when it changes.

import {
  DENSE_ZONE, FONT, GOLD, MISSION_TIME, MOTHERLODE, PALETTE, PLANET, ROCK_COLORS,
  SHIP, STATION, SUN, TARGET_CREDITS, VIEW, WORLD,
} from './config.js';
import { CONTROLS_HINT } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function mmss(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  const labels = new Map();

  function font(size, bold) {
    const key = `${bold ? '700 ' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function cached(key, value) {
    if (labels.get(key) !== value) labels.set(key, value);
    return labels.get(key);
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  /** Text in logical (1280x720) coordinates. */
  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function measure(value, size, bold) {
    context.font = font(size, bold);
    return context.measureText(value).width;
  }

  function panel(x, y, w, h, edge) {
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = edge || PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.beginPath();
    context.roundRect(x, y, w, h, 10);
    context.fill();
    context.stroke();
  }

  /** A pill of text with a dark backing, centred on (cx, cy). Callers keep it on screen. */
  function pill(value, cx, cy, size, color, fill) {
    const w = measure(value, size, true) + 28;
    const h = size + 16;
    context.fillStyle = fill || 'rgba(6, 12, 24, 0.78)';
    context.strokeStyle = 'rgba(140, 170, 220, 0.4)';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
    context.fill();
    context.stroke();
    text(value, cx, cy + size * 0.36, size, color, 'center', true);
    return w;
  }

  /** The HUD rectangles a world label must not sit under — only the ones actually drawn. */
  function hudRects(state) {
    const rects = [
      { x: 16, y: 14, w: 300, h: 66 },
      { x: 490, y: 14, w: 300, h: 66 },
      { x: 964, y: 14, w: 300, h: 66 },
      { x: 16, y: 586, w: 430, h: 118 },
      { x: 1044, y: 554, w: 220, h: 150 },
      { x: 490, y: 682, w: 300, h: 24 },
    ];
    if (state.ship.drilling) rects.push({ x: 92, y: 544, w: 280, h: 32 });
    if (state.inDenseZone) rects.push({ x: 500, y: 644, w: 280, h: 32 });
    if (state.bannerT > 0) rects.push({ x: 390, y: 131, w: 500, h: 34 });
    return rects;
  }

  /** Whether a label of size (w, h) centred at (cx, cy) clears every HUD panel. */
  function labelClear(state, cx, cy, w, h) {
    const x0 = cx - w / 2;
    const y0 = cy - h / 2;
    for (const r of hudRects(state)) {
      if (x0 < r.x + r.w && x0 + w > r.x && y0 < r.y + r.h && y0 + h > r.y) return false;
    }
    return true;
  }

  /**
   * Whether a world label may be drawn at all: its whole pill inside the
   * frame, and clear of every HUD panel. A landmark off frame gets no
   * label dragged in after it.
   */
  function labelVisible(state, cx, cy, w, h) {
    if (cx - w / 2 < 4 || cx + w / 2 > VIEW.width - 4) return false;
    if (cy - h / 2 < 4 || cy + h / 2 > VIEW.height - 4) return false;
    return labelClear(state, cx, cy, w, h);
  }

  function bar(x, y, w, h, frac, color) {
    context.fillStyle = 'rgba(255,255,255,0.12)';
    context.beginPath();
    context.roundRect(x, y, w, h, h / 2);
    context.fill();
    if (frac > 0) {
      context.fillStyle = color;
      context.beginPath();
      context.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
      context.fill();
    }
  }

  /** World point -> logical screen point, through the camera. */
  function toScreen(state, wx, wy) {
    const cam = state.camera;
    return {
      x: (wx - cam.x) * cam.zoom + VIEW.width / 2,
      y: (wy - cam.y) * cam.zoom + VIEW.height / 2,
    };
  }

  function onScreen(state, wx, wy, margin) {
    const p = toScreen(state, wx, wy);
    return p.x > -margin && p.x < VIEW.width + margin && p.y > -margin && p.y < VIEW.height + margin;
  }

  function drawSpace(state) {
    const cam = state.camera;
    // Deep-space gradient across the whole logical frame.
    const bg = context.createLinearGradient(0, 0, 0, VIEW.height);
    bg.addColorStop(0, PALETTE.spaceTop);
    bg.addColorStop(1, PALETTE.spaceBottom);
    context.fillStyle = bg;
    context.fillRect(0, 0, VIEW.width, VIEW.height);

    // Nebulae drift slower than the world (parallax 0.2): soft colour clouds.
    const nebulaColors = [PALETTE.nebulaA, PALETTE.nebulaB, PALETTE.nebulaC];
    for (const neb of state.nebulae) {
      const p = {
        x: (neb.x - cam.x * 0.2) * cam.zoom + VIEW.width / 2,
        y: (neb.y - cam.y * 0.2) * cam.zoom + VIEW.height / 2,
      };
      const r = neb.r * cam.zoom;
      if (p.x < -r || p.x > VIEW.width + r || p.y < -r || p.y > VIEW.height + r) continue;
      const g = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, nebulaColors[neb.hue]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = g;
      context.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }

    // Stars in three parallax layers, gently twinkling.
    for (const star of state.stars) {
      const f = [0.3, 0.55, 0.85][star.layer];
      const p = {
        x: (star.x - cam.x * f) * cam.zoom + VIEW.width / 2,
        y: (star.y - cam.y * f) * cam.zoom + VIEW.height / 2,
      };
      if (p.x < 0 || p.x > VIEW.width || p.y < 0 || p.y > VIEW.height) continue;
      const tw = 0.55 + 0.45 * Math.sin(state.elapsed * 2 + star.twinkle);
      context.globalAlpha = tw;
      context.fillStyle = star.layer === 2 ? '#ffffff' : '#cdd8ea';
      context.fillRect(p.x, p.y, star.size, star.size);
    }
    context.globalAlpha = 1;
  }

  function drawSun(state) {
    const p = toScreen(state, SUN.x, SUN.y);
    const z = state.camera.zoom;
    if (!onScreen(state, SUN.x, SUN.y, 500)) return;
    const glow = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, 320 * z);
    glow.addColorStop(0, 'rgba(255, 246, 200, 0.85)');
    glow.addColorStop(0.25, 'rgba(255, 214, 120, 0.35)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    context.fillStyle = glow;
    context.fillRect(p.x - 320 * z, p.y - 320 * z, 640 * z, 640 * z);
    // Flare streaks, horizontal and diagonal.
    context.strokeStyle = 'rgba(255, 230, 160, 0.5)';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(p.x - 150 * z, p.y);
    context.lineTo(p.x + 150 * z, p.y);
    context.moveTo(p.x - 70 * z, p.y - 70 * z);
    context.lineTo(p.x + 70 * z, p.y + 70 * z);
    context.stroke();
    context.fillStyle = '#fff8dc';
    context.beginPath();
    context.arc(p.x, p.y, 42 * z, 0, Math.PI * 2);
    context.fill();
  }

  function drawPlanet(state) {
    const p = toScreen(state, PLANET.x, PLANET.y);
    const z = state.camera.zoom;
    const r = PLANET.radius * z;
    if (!onScreen(state, PLANET.x, PLANET.y, r + 120)) return;
    // Back half of the ring, behind the globe.
    context.save();
    context.translate(p.x, p.y);
    context.rotate(-0.32);
    context.strokeStyle = 'rgba(210, 190, 150, 0.55)';
    context.lineWidth = 16 * z;
    context.beginPath();
    context.ellipse(0, 0, r * 1.85, r * 0.42, 0, Math.PI, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(230, 210, 170, 0.35)';
    context.lineWidth = 5 * z;
    context.beginPath();
    context.ellipse(0, 0, r * 2.05, r * 0.5, 0, Math.PI, Math.PI * 2);
    context.stroke();
    context.restore();
    // The globe: bands, then the night side away from the sun.
    context.save();
    context.beginPath();
    context.arc(p.x, p.y, r, 0, Math.PI * 2);
    context.clip();
    const bands = ['#c98f5f', '#a86b42', '#d9a878', '#8f5a38', '#e0b184', '#b57a4e'];
    for (let i = 0; i < bands.length; i += 1) {
      context.fillStyle = bands[i];
      const y0 = p.y - r + (i * 2 * r) / bands.length;
      context.fillRect(p.x - r, y0, r * 2, (2 * r) / bands.length + 2);
    }
    // Storm spot, low on the globe.
    context.fillStyle = 'rgba(120, 60, 30, 0.55)';
    context.beginPath();
    context.ellipse(p.x + r * 0.25, p.y + r * 0.42, r * 0.2, r * 0.1, 0, 0, Math.PI * 2);
    context.fill();
    const shade = context.createLinearGradient(p.x - r, p.y, p.x + r, p.y);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(4, 6, 16, 0.55)');
    context.fillStyle = shade;
    context.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    context.restore();
    // Atmosphere rim on the sun side.
    context.strokeStyle = 'rgba(255, 220, 170, 0.5)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(p.x, p.y, r, Math.PI * 0.6, Math.PI * 1.45);
    context.stroke();
    // Front half of the ring.
    context.save();
    context.translate(p.x, p.y);
    context.rotate(-0.32);
    context.strokeStyle = 'rgba(220, 200, 160, 0.75)';
    context.lineWidth = 16 * z;
    context.beginPath();
    context.ellipse(0, 0, r * 1.85, r * 0.42, 0, 0, Math.PI);
    context.stroke();
    context.restore();
    // Name pill below the globe, clear of the ring — skipped when a HUD
    // panel would sit under it.
    const planetLabel = PLANET.name;
    const planetLabelW = measure(planetLabel, 17, true) + 28;
    if (labelVisible(state, p.x, p.y + r + 30, planetLabelW, 33)) {
      pill(planetLabel, p.x, p.y + r + 30, 17, PALETTE.text);
    }
  }

  function drawStation(state) {
    const p = toScreen(state, STATION.x, STATION.y);
    const z = state.camera.zoom;
    if (!onScreen(state, STATION.x, STATION.y, 320)) return;
    // The deposit zone: a faint dashed circle, so the player can see it.
    context.setLineDash([8, 10]);
    context.strokeStyle = 'rgba(126, 224, 210, 0.30)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(p.x, p.y, STATION.radius * z, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    // Solar wings, hub and docking ring.
    context.fillStyle = '#2c4a6b';
    context.fillRect(p.x - 150 * z, p.y - 12 * z, 64 * z, 24 * z);
    context.fillRect(p.x + 86 * z, p.y - 12 * z, 64 * z, 24 * z);
    context.strokeStyle = '#7ee0d2';
    context.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(p.x - 150 * z + i * 22 * z, p.y - 12 * z);
      context.lineTo(p.x - 150 * z + i * 22 * z, p.y + 12 * z);
      context.moveTo(p.x + 86 * z + i * 22 * z, p.y - 12 * z);
      context.lineTo(p.x + 86 * z + i * 22 * z, p.y + 12 * z);
      context.stroke();
    }
    context.fillStyle = '#dfe6ee';
    context.beginPath();
    context.arc(p.x, p.y, 46 * z, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#3a4a5c';
    context.beginPath();
    context.arc(p.x, p.y, 30 * z, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#7ee0d2';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(p.x, p.y, 62 * z, 0, Math.PI * 2);
    context.stroke();
    // Blinking dock lights.
    const blink = Math.sin(state.elapsed * 4) > 0;
    context.fillStyle = blink ? '#7ee0d2' : '#2c6b60';
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + 0.4;
      context.beginPath();
      context.arc(p.x + Math.cos(a) * 62 * z, p.y + Math.sin(a) * 62 * z, 4 * z, 0, Math.PI * 2);
      context.fill();
    }
    // Label pill above the station, clear of the ring and the wings —
    // skipped when a HUD panel would sit under it.
    const stationLabel = 'BANK — STASIUN DAGANG';
    const stationLabelW = measure(stationLabel, 17, true) + 28;
    if (labelVisible(state, p.x, p.y - 96 * z, stationLabelW, 33)) {
      pill(stationLabel, p.x, p.y - 96 * z, 17, PALETTE.station);
    }
  }

  function drawSites(state) {
    for (const site of state.sites) {
      const p = toScreen(state, site.x, site.y);
      const z = state.camera.zoom;
      if (!onScreen(state, site.x, site.y, 160)) continue;
      const label = site.discovered ? site.name : '???';
      if (site.kind === 'derelict') {
        context.save();
        context.translate(p.x, p.y);
        context.rotate(0.5);
        context.fillStyle = site.discovered ? '#7d838d' : '#565b64';
        context.beginPath();
        context.moveTo(-52 * z, -8 * z);
        context.lineTo(10 * z, -16 * z);
        context.lineTo(48 * z, -4 * z);
        context.lineTo(20 * z, 10 * z);
        context.lineTo(-40 * z, 14 * z);
        context.closePath();
        context.fill();
        context.strokeStyle = '#3c4048';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(10 * z, -16 * z);
        context.lineTo(26 * z, -34 * z);
        context.stroke();
        context.restore();
      } else if (site.kind === 'ice') {
        context.fillStyle = site.discovered ? 'rgba(168, 216, 234, 0.9)' : 'rgba(140, 180, 200, 0.55)';
        for (const [dx, dy, r] of [[-40, 10, 26], [10, -14, 34], [48, 16, 20]]) {
          context.beginPath();
          context.arc(p.x + dx * z, p.y + dy * z, r * z, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = 'rgba(255,255,255,0.8)';
        context.beginPath();
        context.arc(p.x + 4 * z, p.y - 22 * z, 3 * z, 0, Math.PI * 2);
        context.fill();
      } else {
        // Beacon: a mast with rings that keep pulsing, found or not.
        const pulse = (state.elapsed % 1.6) / 1.6;
        context.strokeStyle = `rgba(242, 201, 76, ${0.7 * (1 - pulse)})`;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(p.x, p.y, (10 + pulse * 46) * z, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = '#c9ced6';
        context.fillRect(p.x - 3 * z, p.y - 26 * z, 6 * z, 30 * z);
        context.fillStyle = GOLD;
        context.beginPath();
        context.arc(p.x, p.y - 28 * z, 6 * z, 0, Math.PI * 2);
        context.fill();
      }
      const labelW = measure(label, 15, true) + 28;
      if (labelVisible(state, p.x, p.y - 64 * z, labelW, 31)) {
        pill(label, p.x, p.y - 64 * z, 15, site.discovered ? PALETTE.text : PALETTE.muted);
      }
    }
  }

  /** Deterministic veins for one rock: a hash of its position, not Math.random. */
  function drawVeins(rock, p, z, glow) {
    let h = (Math.floor(rock.x) * 374761393 + Math.floor(rock.y) * 668265263) >>> 0;
    const next = () => {
      h = (h * 1664525 + 1013904223) >>> 0;
      return h / 4294967296;
    };
    const veins = rock.hero ? 4 : 2;
    context.strokeStyle = GOLD;
    context.lineWidth = (rock.hero ? 3.5 : 2) * z;
    context.lineJoin = 'round';
    if (glow) {
      context.shadowColor = GOLD;
      context.shadowBlur = 16;
    }
    for (let v = 0; v < veins; v += 1) {
      const a0 = next() * Math.PI * 2;
      let x = p.x + Math.cos(a0) * rock.r * 0.55 * z;
      let y = p.y + Math.sin(a0) * rock.r * 0.55 * z;
      context.beginPath();
      context.moveTo(x, y);
      const segs = 3 + Math.floor(next() * 2);
      for (let s = 0; s < segs; s += 1) {
        x += (next() - 0.5) * rock.r * 0.9 * z;
        y += (next() - 0.5) * rock.r * 0.9 * z;
        context.lineTo(x, y);
      }
      context.stroke();
    }
    context.shadowBlur = 0;
  }

  function drawRocks(state) {
    const cam = state.camera;
    // Ore pills: only the richest few scanned rocks, only where no HUD
    // panel lives, spaced apart, clear of the ship and of the hero label,
    // so the numbers never crowd the frame or clip an edge.
    const shipP = toScreen(state, state.ship.x, state.ship.y);
    const hero = state.rocks.find((rock) => rock.hero);
    const heroLabel = hero ? toScreen(state, hero.x, hero.y) : null;
    const heroLabelR = hero ? hero.r * cam.zoom : 0;
    const candidates = [];
    for (const rock of state.rocks) {
      if (rock.hero || !rock.scanned || rock.scanT <= 0 || rock.depleted) continue;
      const left = rock.ore - rock.mined;
      if (left < 55) continue;
      const p = toScreen(state, rock.x, rock.y);
      // The pill sits above the rock: judge the pill's place, not the rock's.
      const pillY = p.y - rock.r * cam.zoom - 18;
      if (p.x < 24 || p.x > VIEW.width - 24 || pillY < 110 || pillY > 545) continue;
      if (Math.hypot(p.x - shipP.x, p.y - shipP.y) < 80) continue;
      if (heroLabel && Math.abs(p.x - heroLabel.x) < 260 && pillY > heroLabel.y + heroLabelR - 10 && pillY < heroLabel.y + heroLabelR + 70) continue;
      candidates.push(rock);
    }
    candidates.sort((a, b) => (b.ore - b.mined) - (a.ore - a.mined));
    const richSet = new Set();
    for (const rock of candidates) {
      if (richSet.size >= 6) break;
      const p = toScreen(state, rock.x, rock.y);
      let crowded = false;
      for (const taken of richSet) {
        const q = toScreen(state, taken.x, taken.y);
        if (Math.hypot(p.x - q.x, p.y - q.y) < 110) { crowded = true; break; }
      }
      if (!crowded) richSet.add(rock);
    }
    for (const rock of state.rocks) {
      const p = toScreen(state, rock.x, rock.y);
      const z = cam.zoom;
      const r = rock.r * z;
      if (p.x < -r - 60 || p.x > VIEW.width + r + 60 || p.y < -r - 60 || p.y > VIEW.height + r + 60) continue;
      const color = ROCK_COLORS[rock.color];
      // The rock's faceted body.
      context.save();
      context.beginPath();
      const n = rock.points.length;
      for (let i = 0; i < n; i += 1) {
        const a = rock.angle + (i / n) * Math.PI * 2;
        const rr = r * rock.points[i];
        const px = p.x + Math.cos(a) * rr;
        const py = p.y + Math.sin(a) * rr;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fillStyle = rock.depleted ? '#4c4a48' : color.base;
      context.fill();
      context.clip();
      // Craters: darker bowls, shaded on the sun side.
      for (const crater of rock.craters) {
        context.fillStyle = color.crater;
        context.beginPath();
        context.arc(
          p.x + crater.dx * r, p.y + crater.dy * r, crater.r * r, 0, Math.PI * 2,
        );
        context.fill();
        context.fillStyle = 'rgba(255,255,255,0.10)';
        context.beginPath();
        context.arc(
          p.x + crater.dx * r - crater.r * r * 0.3, p.y + crater.dy * r - crater.r * r * 0.3,
          crater.r * r * 0.55, 0, Math.PI * 2,
        );
        context.fill();
      }
      // Night side: a dark wash away from the sun.
      const sunA = Math.atan2(SUN.y - rock.y, SUN.x - rock.x);
      const shade = context.createRadialGradient(
        p.x - Math.cos(sunA) * r * 0.7, p.y - Math.sin(sunA) * r * 0.7, r * 0.2,
        p.x - Math.cos(sunA) * r * 0.7, p.y - Math.sin(sunA) * r * 0.7, r * 1.5,
      );
      shade.addColorStop(0, 'rgba(0,0,0,0.42)');
      shade.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = shade;
      context.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      context.restore();
      // Rim light on the sun side.
      context.strokeStyle = color.light;
      context.globalAlpha = 0.55;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, r * 0.96, sunA - 0.9, sunA + 0.9);
      context.stroke();
      context.globalAlpha = 1;
      // Gold veins: always on the motherlode, on scanned rich rocks.
      if (rock.hero) {
        context.globalAlpha = 0.75 + 0.25 * Math.sin(state.elapsed * 3);
        drawVeins(rock, p, z, true);
        context.globalAlpha = 1;
        // The broken ring that marks the prize.
        context.setLineDash([16, 12]);
        context.lineDashOffset = -state.elapsed * 24;
        context.strokeStyle = 'rgba(242, 201, 76, 0.85)';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(p.x, p.y, r + 26, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
      } else if (rock.scanned && rock.ore >= 40 && !rock.depleted) {
        drawVeins(rock, p, z, false);
      }
      if (rock.depleted && !rock.hero) {
        pill('HABIS', p.x, p.y - r - 18, 13, PALETTE.muted);
      }
    }
    // Ore pills after every rock, so no later rock half-hides one.
    for (const rock of richSet) {
      const p = toScreen(state, rock.x, rock.y);
      const left = Math.max(0, Math.round(rock.ore - rock.mined));
      pill(`+${left} BIJIH`, p.x, p.y - rock.r * cam.zoom - 18, 14, GOLD);
    }
    // The hero label last, on top of every ore pill — skipped when a HUD
    // panel would sit under it.
    if (hero) {
      const hp = toScreen(state, hero.x, hero.y);
      const hr = hero.r * cam.zoom;
      const heroLabel = 'MOTHERLODE · URAT EMAS 400';
      const heroLabelW = measure(heroLabel, 18, true) + 28;
      if (labelVisible(state, hp.x, hp.y + hr + 34, heroLabelW, 34)) {
        pill(heroLabel, hp.x, hp.y + hr + 34, 18, GOLD);
      }
    }
  }

  function drawPickups(state) {
    for (const cell of state.pickups) {
      if (cell.taken) continue;
      const bob = Math.sin(state.elapsed * 2 + cell.x) * 4;
      const p = toScreen(state, cell.x, cell.y + bob);
      const z = state.camera.zoom;
      if (!onScreen(state, cell.x, cell.y, 40)) continue;
      context.fillStyle = 'rgba(126, 224, 129, 0.25)';
      context.beginPath();
      context.arc(p.x, p.y, 18 * z, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#7ee081';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, 18 * z, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = '#7ee081';
      context.fillRect(p.x - 2 * z, p.y - 8 * z, 4 * z, 16 * z);
      context.fillRect(p.x - 8 * z, p.y - 2 * z, 16 * z, 4 * z);
    }
  }

  function drawShip(state) {
    const ship = state.ship;
    const p = toScreen(state, ship.x, ship.y);
    const z = state.camera.zoom;
    // The drill beam: from the nose to the rock's edge, with a hot impact.
    if (ship.drilling && ship.drillRock) {
      const rock = ship.drillRock;
      const rp = toScreen(state, rock.x, rock.y);
      const a = Math.atan2(rp.y - p.y, rp.x - p.x);
      const nx = p.x + Math.cos(ship.angle) * 75 * z;
      const ny = p.y + Math.sin(ship.angle) * 75 * z;
      const ex = rp.x - Math.cos(a) * rock.r * 0.92 * z;
      const ey = rp.y - Math.sin(a) * rock.r * 0.92 * z;
      const beam = context.createLinearGradient(nx, ny, ex, ey);
      beam.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      beam.addColorStop(1, 'rgba(242, 201, 76, 0.9)');
      context.strokeStyle = beam;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(nx, ny);
      context.lineTo(ex, ey);
      context.stroke();
      context.fillStyle = 'rgba(255, 240, 180, 0.9)';
      context.beginPath();
      context.arc(ex, ey, 9 * z, 0, Math.PI * 2);
      context.fill();
    }
    // The hull: a chunky miner, blinking while its armour holds a hit.
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) return;
    context.save();
    context.translate(p.x, p.y);
    context.rotate(ship.angle);
    // Drawn 1.4x its physics radius: the ship must read as a ship, not a dot.
    context.scale(1.4, 1.4);
    if (ship.thrusting) {
      const flick = 14 + 6 * Math.sin(state.elapsed * 42);
      const flame = context.createLinearGradient(-26 * z, 0, (-26 - flick) * z, 0);
      flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
      flame.addColorStop(1, 'rgba(255, 110, 40, 0)');
      context.fillStyle = flame;
      context.beginPath();
      context.moveTo(-24 * z, -7 * z);
      context.lineTo((-26 - flick) * z, 0);
      context.lineTo(-24 * z, 7 * z);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#d8dde6';
    context.strokeStyle = '#2c313a';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(34 * z, 0);
    context.lineTo(18 * z, -14 * z);
    context.lineTo(-14 * z, -16 * z);
    context.lineTo(-26 * z, -8 * z);
    context.lineTo(-26 * z, 8 * z);
    context.lineTo(-14 * z, 16 * z);
    context.lineTo(18 * z, 14 * z);
    context.closePath();
    context.fill();
    context.stroke();
    // Orange work stripe and the glass cockpit.
    context.fillStyle = '#e8823a';
    context.fillRect(-14 * z, -16 * z, 20 * z, 5 * z);
    context.fillStyle = '#8fd4ff';
    context.beginPath();
    context.ellipse(10 * z, 0, 10 * z, 7 * z, 0, 0, Math.PI * 2);
    context.fill();
    // The drill arm and bit, pointing out of the nose.
    context.strokeStyle = '#9aa2ae';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(30 * z, 0);
    context.lineTo(44 * z, 0);
    context.stroke();
    context.fillStyle = '#c9ced6';
    context.beginPath();
    context.moveTo(44 * z, -5 * z);
    context.lineTo(54 * z, 0);
    context.lineTo(44 * z, 5 * z);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      if (!pt.active) continue;
      const p = toScreen(state, pt.x, pt.y);
      if (p.x < -20 || p.x > VIEW.width + 20 || p.y < -20 || p.y > VIEW.height + 20) continue;
      context.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      context.fillStyle = pt.color;
      context.beginPath();
      context.arc(p.x, p.y, pt.size * state.camera.zoom, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawScan(state) {
    const ship = state.ship;
    if (ship.scanPulse <= 0) return;
    const p = toScreen(state, ship.x, ship.y);
    const z = state.camera.zoom;
    const r = ship.scanPulse * z;
    const fade = 1 - ship.scanPulse / 720;
    context.strokeStyle = `rgba(79, 195, 247, ${0.8 * fade})`;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(p.x, p.y, r, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = `rgba(79, 195, 247, ${0.08 * fade})`;
    context.beginPath();
    context.arc(p.x, p.y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawWorld(state) {
    drawSpace(state);
    drawSun(state);
    drawPlanet(state);
    drawStation(state);
    drawSites(state);
    drawRocks(state);
    drawPickups(state);
    drawScan(state);
    drawShip(state);
    drawParticles(state);
  }

  function drawHud(state) {
    const ship = state.ship;
    const timeLeft = MISSION_TIME - state.elapsed;

    // Top-left: what the hold carries, on a solid panel.
    panel(16, 14, 300, 66, state.depositFlash > 0 ? GOLD : undefined);
    text('BIJIH', 32, 40, 15, PALETTE.muted, 'left', true);
    text(cached('ore', String(Math.floor(ship.ore))), 300, 42, 26, GOLD, 'right', true);
    text('KREDIT', 32, 66, 15, PALETTE.muted, 'left', true);
    text(cached('credits', String(Math.floor(ship.credits))), 300, 68, 26, PALETTE.text, 'right', true);

    // Top-centre: the clock and the target, on a solid panel.
    panel(490, 14, 300, 66);
    text('WAKTU', 640, 36, 14, PALETTE.muted, 'center', true);
    text(cached('time', mmss(timeLeft)), 640, 62, 26, timeLeft < 120 ? PALETTE.danger : PALETTE.text, 'center', true);
    text(`TARGET ${TARGET_CREDITS} KREDIT`, 640, 76, 12, PALETTE.muted, 'center', true);

    // Top-right: fuel and hull bars, on a solid panel.
    panel(964, 14, 300, 66);
    text('BAHAN BAKAR', 980, 36, 14, PALETTE.muted, 'left', true);
    bar(980, 44, 190, 12, ship.fuel / SHIP.fuelMax, ship.fuel < 25 ? PALETTE.danger : PALETTE.fuel);
    text(cached('fuel', `${Math.round(ship.fuel)}%`), 1248, 56, 16, PALETTE.text, 'right', true);
    text('LAMBUNG', 980, 70, 14, PALETTE.muted, 'left', true);
    bar(980, 74, 190, 12, ship.hull / SHIP.hullMax, ship.hull < 30 ? PALETTE.danger : PALETTE.hull);
    text(cached('hull', `${Math.round(ship.hull)}%`), 1248, 86, 16, PALETTE.text, 'right', true);

    // Dense-zone chip: bottom-centre screen space, clear of the rocks above
    // and of the log, the map and the hint — never over a rock's edge.
    if (state.inDenseZone) {
      pill('▲ ZONA PADAT — BIJIH KAYA', 640, 660, 16, GOLD);
    }

    // Discovery banner, top-centre below the clock panel.
    if (state.bannerT > 0) {
      context.globalAlpha = Math.min(1, state.bannerT);
      pill(`★ ${state.banner}`, 640, 148, 19, state.bannerKind === 'motherlode' ? GOLD : PALETTE.text);
      context.globalAlpha = 1;
    }

    // Drill readout, above the log panel, clear of the world below the belt.
    if (ship.drilling) {
      pill('MENGEBOR… +14 BIJIH/dtk', 232, 560, 16, GOLD);
    }

    // Bottom-left: the discovery log, last three lines, on a solid panel.
    panel(16, 586, 430, 118);
    text('LOG PENEMUAN', 32, 610, 15, GOLD, 'left', true);
    const entries = state.log.slice(-3);
    for (let i = 0; i < entries.length; i += 1) {
      text(`${entries[i].clock}  ${entries[i].text}`, 32, 636 + i * 24, 15, PALETTE.text, 'left');
    }

    // Bottom-right: the minimap — the whole belt at a glance.
    panel(1044, 554, 220, 150);
    text('PETA', 1058, 574, 14, PALETTE.muted, 'left', true);
    const mapX = 1052;
    const mapY = 582;
    const mapW = 204;
    const mapH = 114;
    const sx = mapW / WORLD.width;
    const sy = mapH / WORLD.height;
    context.fillStyle = 'rgba(10, 16, 36, 0.9)';
    context.fillRect(mapX, mapY, mapW, mapH);
    for (const rock of state.rocks) {
      context.fillStyle = rock.hero ? GOLD : 'rgba(180, 185, 195, 0.7)';
      const rx = mapX + rock.x * sx;
      const ry = mapY + rock.y * sy;
      context.fillRect(rx - 1, ry - 1, rock.hero ? 5 : 2, rock.hero ? 5 : 2);
    }
    for (const site of state.sites) {
      if (!site.discovered) continue;
      context.fillStyle = '#7ee0d2';
      context.fillRect(mapX + site.x * sx - 2, mapY + site.y * sy - 2, 4, 4);
    }
    context.fillStyle = PALETTE.station;
    context.fillRect(mapX + STATION.x * sx - 3, mapY + STATION.y * sy - 3, 6, 6);
    context.strokeStyle = 'rgba(255,255,255,0.65)';
    context.lineWidth = 1;
    const cam = state.camera;
    const vw = (VIEW.width / cam.zoom) * sx;
    const vh = (VIEW.height / cam.zoom) * sy;
    context.strokeRect(
      mapX + (cam.x - VIEW.width / 2 / cam.zoom) * sx,
      mapY + (cam.y - VIEW.height / 2 / cam.zoom) * sy,
      vw, vh,
    );
    context.fillStyle = '#ffffff';
    const shx = mapX + ship.x * sx;
    const shy = mapY + ship.y * sy;
    context.beginPath();
    context.moveTo(shx, shy - 4);
    context.lineTo(shx + 3, shy + 3);
    context.lineTo(shx - 3, shy + 3);
    context.closePath();
    context.fill();

    // Controls, centred, short enough to clear both bottom panels.
    text(CONTROLS_HINT, 640, 700, 15, PALETTE.muted, 'center');
  }

  function drawCenterPanel(title, lines, prompt, titleColor) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = 'rgba(4, 6, 14, 0.72)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(x, y, width, height);
    text(title, VIEW.width / 2, y + 74, 52, titleColor || PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], VIEW.width / 2, y + 122 + i * 32, 20, PALETTE.muted, 'center');
    }
    text(prompt, VIEW.width / 2, y + height - 34, 22, GOLD, 'center', true);
  }

  /** Paint one frame: the world, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWorld(state);
    if (screen === SCREEN_TITLE) {
      drawCenterPanel('SABUK BATU', [
        'Tambang sabuk asteroid — setor 500 kredit di Bank',
        'sebelum waktu 15:00 habis. Makin jauh, makin kaya.',
        'Pindai dengan E. Bor dengan TAHAN SPASI.',
        best > 0 ? `Skor terbaik: ${best}` : 'Kapal PALU BESI siap berangkat.',
      ], 'Tekan ENTER atau klik untuk mulai');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawCenterPanel('JEDA', ['Batu-batu menunggu. Bahan bakar tidak berkurang.'], 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_OVER) {
      const ship = state.ship;
      const score = Math.floor(ship.credits);
      const title = state.won ? 'MISI SELESAI' : state.overReason === 'time' ? 'WAKTU HABIS' : 'LAMBUNG HANCUR';
      drawCenterPanel(title, [
        `Kredit disetor: ${Math.floor(state.deposited)}  ·  Bonus penemuan: ${state.bonus}`,
        `Penemuan: ${state.discoveries}  ·  Skor: ${score}  ·  Terbaik: ${Math.max(best, score)}`,
        state.won ? 'Target 500 kredit tercapai — sabuk ini milikmu.' : 'Target 500 kredit belum tercapai — coba rute lebih dalam.',
      ], 'Tekan ENTER untuk main lagi', state.won ? GOLD : PALETTE.text);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
