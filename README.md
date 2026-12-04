# SABUK BATU — Deep Belt Mining

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Desember17-cpu/space-belt-desember179/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Desember17-cpu/space-belt-desember179/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Kapal prospektor **PALU BESI** mengebor asteroid di sabuk **SABUK KERTAS**.
Bor batu, muat ore, hindari tabrakan — dan cari motherlode kadar 94% di zona Badai Batu.

## Cara main

- **WASD / panah** — terbang (thrust + drift, tanpa gesekan berarti)
- **SPASI** — bor asteroid terdekat (tahan; panas bor naik, overheat merusak lambung)
- **E** — scan: ping menjawab dengan kadar asteroid terdekat
- **M** — peta sabuk penuh · **L** — manifest assay penuh · **R** — terbang lagi bila hancur

## Sistem

- **ORE (ton)** — resource utama; kargo penuh (120 t) memperlambat kapal, bongkar di Depot Kertas.
- **SHIELD (%)** — menyerap tabrakan dulu; bila habis, lambung yang kena. Pulih pelan.
- **FUEL** — thrust membakar fuel; depot mengisi penuh saat bongkar.
- **WAKTU** — jam misi berjalan; discovery mengubah langkah berikut.
- **Discovery** — motherlode (kadar 90%+) dan artefak kuno di dalam batu.
- **Peta** — 3 zona kerapatan: JARANG → PADAT → BADAI BATU; makin jauh, kadar makin kaya.

## Teknologi

HTML5 + canvas 2D vanilla, ES modules, tanpa library, tanpa network, tanpa build step.
RNG ber-seed tetap (mulberry32, seed 3303) — dua run selalu identik.
Suara WebAudio synthesized di dalam kode, tanpa file aset.

## Jalankan lokal

```sh
node serve.ts   # http://localhost:8080
```

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

SPDX-License-Identifier: MIT
