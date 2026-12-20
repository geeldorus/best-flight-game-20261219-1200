// CINDERLINE hand-in program for the make.fun best-flight-game bounty.
// Copies the static game and its screenshots into the output directory and
// writes the dossier with the kit library, byte-identical on every run.

import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  // the forecast-table revision ships four shots; fail loudly if one is stale-missing
  for (const shot of ['1-cover.jpg', '2-title.jpg', '3-play.jpg', '4-end.jpg']) {
    if (!existsSync(join(here, 'screenshots', shot))) {
      throw new Error(`missing screenshots/${shot} — regenerate before hand-in`);
    }
  }
  for (const part of ['game', 'screenshots']) {
    const from = join(here, part);
    if (!existsSync(from)) throw new Error(`missing ${part}/ beside main.ts`);
    cpSync(from, join(outDir, part), { recursive: true });
  }
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`cinderline handed in: game + screenshots + dossier.json (${dossier.length} bytes) -> ${outDir}`);
}

handIn();
