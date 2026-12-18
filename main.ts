// Lantern Bazaar Duel — hand-in program for the make.fun best-card-game bounty.
// Copies the static game/ table and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with the kit's vendored buildDossier. Node standard library only, no network.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(output, { recursive: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
mkdirSync(join(output, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
}

// Caps mirroring the scorer: 160 KiB dossier text, 4 screenshots of 256 KiB,
// game/ within 993 entries / 48 MiB / 1000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
  console.log('Lantern Bazaar Duel: game/, screenshots/ and dossier.json written to', output);
} catch (error) {
  console.error('Lantern Bazaar Duel: dossier refused —', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
