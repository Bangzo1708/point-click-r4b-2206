// The Night Bakery of Bramble Lane — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ beside this file: one self-contained
// index.html (canvas art, synthesized WebAudio sound, no network request, no library)
// that a desktop browser plays offline. This program's only job is to hand it in:
// copy game/ and screenshots/ into the output directory and write dossier.json there
// with the vendored make.fun library, which is the summary the judge reads.
//
// The grader runs this with /output as the destination. Locally, point
// MAKEFUN_OUTPUT_DIR at a scratch folder instead:
//   MAKEFUN_OUTPUT_DIR=/tmp/pc-r4b-out node main.ts
// Note: never delete, chmod or recreate the output directory itself — in the grader
// it is a mounted volume owned by another user. Only write inside it.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, a bounded game/ tree,
// and a text budget for the dossier's source outline. buildDossier refuses anything
// over these, so pass them explicitly and surface its refusal verbatim if it fires.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // Copy the playable game and its screenshots next to where the dossier will land.
  // recursive cpSync merges into existing directories, which is what a mounted
  // /output needs — the directory itself is never removed or re-permissioned.
  mkdirSync(join(out, 'game'), { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((n) => /\.(jpe?g|png)$/i.test(n)).sort()
    : [];
  console.log(`handed in: game/ + ${shots.length} screenshots (${shots.join(', ')}) + dossier.json (${dossier.length} bytes) -> ${out}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // A refusal names the file and the cap it broke; print it plainly and fail the
    // run so a bad entry is caught locally instead of silently scoring zero.
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
