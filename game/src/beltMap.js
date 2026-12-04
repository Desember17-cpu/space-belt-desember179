// beltMap.js — peta sabuk "SABUK KERTAS": 3 zona kerapatan, depot, marker discovery.
// Peta menghadiahi yang pergi lebih jauh: zona BADAI = kadar tertinggi.
// Minimap di HUD + peta penuh (tombol M) memakai data yang sama.

import { beltZone } from './asteroids.js';

export function createBeltMap() {
  return {
    showFull: false,   // overlay peta penuh
    showLog: false,    // overlay log penuh
    ping: null,        // {x, y, t} cincin scan yang menjawab
    pingTarget: null,  // batu hasil scan terakhir
    discoveries: [],   // {x, y, kind, label} marker di peta
    route: [],         // jejak rute kapal (untuk peta penuh)
  };
}

export function addDiscovery(map, kind, rock) {
  map.discoveries.push({
    x: rock.x, y: rock.y,
    kind,
    label: kind === 'motherlode' ? `MOTHERLODE ${rock.name}` : `ARTEFAK ${rock.name}`,
  });
}

// Scan (tombol E): ping meluas, batu terdekat yang belum discan menjawab.
export function fireScan(map, ship, rocks) {
  let best = null;
  let bestD = 900;
  for (const rock of rocks) {
    if (rock.oreLeft <= 0) continue;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < bestD) { bestD = d; best = rock; }
  }
  map.ping = { x: ship.x, y: ship.y, t: 0 };
  map.pingTarget = best;
  if (best) best.scanned = true;
  return best;
}

export function updateMap(map, ship, dt) {
  if (map.ping) {
    map.ping.t += dt;
    if (map.ping.t > 1.6) map.ping = null;
  }
  map.route.push({ x: ship.x, y: ship.y });
  if (map.route.length > 400) map.route.shift();
}

// Ringkasan zona untuk HUD / peta: nama + jumlah batu + kadar rata-rata.
export function zoneSummary(rocks) {
  const zones = ['JARANG', 'PADAT', 'BADAI BATU'];
  return zones.map((name) => {
    const inZone = rocks.filter((r) => beltZone(r.x).name === name && r.oreLeft > 0);
    const avg = inZone.length
      ? Math.round(inZone.reduce((s, r) => s + r.grade, 0) / inZone.length)
      : 0;
    return { name, count: inZone.length, avgGrade: avg };
  });
}
