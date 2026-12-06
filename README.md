# SABUK BATU — Space Exploration

[![Sabuk Batu](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Desember17-cpu/space-belt-desember179/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Desember17-cpu/space-belt-desember179/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

Kapal tambang **PALU BESI** menyusuri sabuk asteroid yang padat: pindai batu
untuk tahu isinya, bor urat emasnya, dan setor **500 kredit** di Bank
(Stasiun Dagang) sebelum waktu misi 15:00 habis. Makin jauh dari Bank,
makin kaya bijihnya — tapi makin jauh pula jalan pulang saat bahan bakar
menipis. Di tengah sabuk menunggu **MOTHERLODE**, batu raksasa berurat emas
dengan cincin putus-putusnya, plus bangkai kapal, ladang es, dan suar kuno
yang masing-masing membayar bonus penemuan.

## Cara main

| Tombol | Aksi |
| --- | --- |
| WASD / panah | Dorong kapal (ada kelembaman — terbang itu melayang) |
| E | Pindai: gelombang pindai mengungkap isi batu di sekitar |
| TAHAN SPASI | Bor batu terdekat — bijih mengalir selama beam menyala |
| P / Esc | Jeda |
| Enter / klik | Mulai / main lagi |

Terbang ke **Bank** (kiri peta) untuk mengisi bahan bakar dan mengubah
bijih jadi kredit. Tabrakan keras merusak lambung; bahan bakar habis
berarti melayang tanpa daya. Peta di kanan bawah menunjukkan seluruh
sabuk, dan log penemuan di kiri bawah mencatat semua yang ditemukan.

## Isi repo

- `game/` — gamenya: `index.html` + modul ES di `game/src/`, tanpa
  library dan tanpa network. `config.js` (semua angka & warna),
  `random.js` (RNG berseed), `world.js` (aturan & keadaan game),
  `input.js` (keyboard), `render.js` (semua gambar canvas),
  `autopilot.js` (pilot untuk adegan screenshot), `shots.js` (4 adegan),
  `main.js` (boot & loop).
- `screenshots/` — 4 tangkapan nyata dari kode game ini: `1-motherlode`
  (sampul: pengeboran Motherlode), `2-panorama` (seluruh sabuk),
  `3-bank` (setoran di Bank), `4-scan` (gelombang pindai).
- `main.ts` — entrypoint: menyalin `game/` + `screenshots/` ke
  `MAKEFUN_OUTPUT_DIR` (default `/output`) dan menulis `dossier.json`
  lewat `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — pustaka make.fun dari kit resmi, tak diubah.

## Menjalankan lokal

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Lalu sajikan `out/game/` dari server statis apa pun dan buka di desktop
Chrome. Adegan screenshot: `game/index.html?shot=a&seed=7` (a/b/c/d).

## Lisensi

MIT — lihat `LICENSE`.

## Skor

Skor akhir = kredit yang berhasil disetor di Bank + bonus penemuan
(Motherlode +100, Suar Kuno +80, Bangkai Kapal +60, Ladang Es +40).
Misi selesai saat 500 kredit terkumpul; skor terbaik tersimpan di
browser (`sabuk-batu.best`).
