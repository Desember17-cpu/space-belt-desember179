# SABUK BATU — Deep Belt Mining

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Desember17-cpu/space-belt-desember179/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Desember17-cpu/space-belt-desember179/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Prospector **PALU BESI** di sabuk asteroid **SABUK KERTAS**: bor asteroid, muat kargo,
hindari tabrakan. Bor yang terlalu panas merusak; kargo yang berat memperlambat kapal.
Temukan **motherlode** kadar 94% dengan urat emas berpijar — dan artefak kuno di dalam batu.

## Cara main

- **WASD** — thrust + drift (akselerasi 150 px/s², dibagi massa kargo).
- **SPASI** — bor asteroid terdekat (< 70 px). Panas bor naik 25/dtk; di atas 85°
  bor overheat: mati 3 detik + shield −5. Ore masuk kargo 12 t/dtk.
- **E** — scan (ping 450 px, ungkap kadar + nama asteroid) atau bank ore di
  **STASIUN BANK** (tepi kiri) bila kargo penuh.
- **M** — peta sabuk penuh. **L** — manifest assay besar.

## Aturan

- Kargo maks 120 t. Banked ore = skor; target bank **300 t**. Waktu 15:00.
- Shield 100: tabrakan −15 + goyangan + serpihan; shield 0 → lambung −20/dtk.
  Shield pulih +2/dtk setelah 5 detik tanpa tabrakan.
- Zona: **JARANG** (kiri, kadar rendah) → **PADAT** (tengah) → **BADAI BATU**
  (kanan, asteroid bergerak 20–45 px/dtk, tabrakan sering). Zona padat = ore kaya.
- Discovery: motherlode (kadar 94%) + artefak kuno (+150 t bonus bila dibor tuntas).

## Teknologi

Canvas 2D vanilla, ES modules, tanpa library, tanpa network, tanpa aset luar.
Suara WebAudio synthesized. RNG deterministik `mulberry32(1793)`.

## Struktur file

| File | Tugas |
|---|---|
| `game/main.js` | Bootstrap + loop langkah-tetap + staging adegan |
| `game/prospector.js` | Gerak kapal + thrust + gambar kapal PALU BESI |
| `game/asteroids.js` | Bentuk asteroid + kawah + rotasi + parallax + motherlode |
| `game/drill.js` | Bor + panas + overheat + percikan serpihan |
| `game/cargo.js` | Kargo + bank ore di STASIUN BANK |
| `game/shield.js` | Perisai + tabrakan + bar SHIELD/FUEL/WAKTU |
| `game/assayLog.js` | Manifest assay — log penemuan |
| `game/beltMap.js` | Peta mini + peta sabuk penuh + legenda kadar |
| `game/render.js` | Latar (matahari, planet, nebula) + HUD + banner |
| `game/audio.js` | Suara WebAudio synthesized |
| `game/index.html` | Halaman game 1280×720 |

## Bounty

Kompetisi: **Make the best space exploration game** —
https://make.fun/bounty/best-space-exploration-game-20261204-1200

<!-- SABUK BATU v2 — README ditulis segar untuk ronde 2. Kapal PALU BESI, sabuk SABUK KERTAS, motherlode 94%. -->
