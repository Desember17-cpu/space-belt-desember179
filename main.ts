// main.ts — SABUK BATU v2 (Space Exploration R2, @desember179).
// Menyalin game/ + screenshots/ ke output lalu membangun dossier.json via vendor.
// Node 22 stdlib saja. Deterministik: dua run menghasilkan dossier byte-identik.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const gameSrc = join(repoRoot, "game");
const shotsSrc = join(repoRoot, "screenshots");
if (!existsSync(gameSrc)) throw new Error("game/ tidak ditemukan di " + repoRoot);
if (!existsSync(shotsSrc)) throw new Error("screenshots/ tidak ditemukan di " + repoRoot);

mkdirSync(outDir, { recursive: true });
cpSync(gameSrc, join(outDir, "game"), { recursive: true });
cpSync(shotsSrc, join(outDir, "screenshots"), { recursive: true });

// Dossier: byte-identik dengan yang ditulis buildDossier (skema makefun/dossier/v1).
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, "dossier.json"), Buffer.from(dossier));
console.log("dossier.json ditulis: " + dossier.length + " byte ke " + outDir);
