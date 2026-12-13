// LAKON hand-in program. Copies the static game and its screenshots
// into the output directory and writes dossier.json with the kit's
// buildDossier, byte for byte as the gate rebuilds it. Runs under
// Node 22 with the standard library only; MAKEFUN_OUTPUT_DIR stands
// in for /output outside the grader.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror the bounty gate: 160 KiB of source text in the dossier,
// 3-4 screenshots of at most 256 KiB each.
const dossier = buildDossier(here, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`LAKON | One Card, Two Shadows — dossier ${dossier.length} bytes -> ${join(out, 'dossier.json')}`);
