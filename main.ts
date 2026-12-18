// Emberspire — the hand-in program for make.fun's program/v1 card-game bounty.
//
// The game is the static `game/` tree beside this file; this program does not run the game, it
// packages it: it copies `game/` and `screenshots/` into the output directory and writes the
// `dossier.json` the judge reads, using the vendored make.fun dossier builder unchanged.
//
// Run locally (the grader uses /output):
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program is deterministic: the same repository bytes always produce the same dossier bytes.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const PROJECT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The limits the bounty's gate applies to a hand-in. The dossier builder uses the text budget to
// cut the source it shows; the rest are the same numbers the scorer refuses an entry over.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a directory from the repository into the output, creating the destination first. */
function handIn(name: string): void {
  const from = join(PROJECT, name);
  const to = join(OUTPUT, name);
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

/** A quick report of what a dossier refusal is about, so a local run can be fixed before submitting. */
function explainRefusal(error: Error): string {
  const lines = [`main.ts: the dossier was not written — ${error.message}`];
  const shots = join(OUTPUT, 'screenshots');
  if (existsSync(shots)) {
    const files = readdirSync(shots).filter((file) => !file.startsWith('.'));
    const oversized = files
      .map((file) => ({ file, bytes: statSync(join(shots, file)).size }))
      .filter((entry) => entry.bytes > 262144);
    for (const entry of oversized) {
      lines.push(`  screenshots/${entry.file} is ${entry.bytes} bytes; the gate takes at most 262144.`);
    }
  }
  const game = join(OUTPUT, 'game');
  if (!existsSync(join(game, 'index.html'))) {
    lines.push('  game/index.html is missing: the page a browser opens must sit at game/’s root.');
  }
  return lines.join('\n');
}

function main(): void {
  mkdirSync(OUTPUT, { recursive: true });
  handIn('game');
  handIn('screenshots');

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT, CAPS);
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(explainRefusal(error));
    process.exitCode = 1;
    return;
  }
  if (dossier.byteLength > DOSSIER_MAX_BYTES) {
    console.error(`main.ts: the dossier is ${dossier.byteLength} bytes, over the ${DOSSIER_MAX_BYTES} the builder holds.`);
    process.exitCode = 1;
    return;
  }
  writeFileSync(join(OUTPUT, 'dossier.json'), dossier);
  console.log(
    `Emberspire hand-in: game/ + screenshots/ copied, dossier.json ${dossier.byteLength} bytes ` +
      `(${Math.min(DOSSIER_MAX_IMAGES, CAPS.screenshots?.max ?? DOSSIER_MAX_IMAGES)} screenshots max, ` +
      `${GAME_PATH_MAX_BYTES}-byte path cap).`,
  );
}

main();
