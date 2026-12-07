// The Lantern of Blackwood Manor — entrypoint (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file into
// the output directory and writes /output/dossier.json with the vendored
// make.fun library, which is the summary the judge reads.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output is fully deterministic: the same repository always produces the
// same bytes, so the grader's two runs agree.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The scorer's own caps for this competition: text is capped at 160 KiB,
// screenshots at 4 files of 256 KiB, game/ at 993 files and 48 MiB in all,
// every path under game/ at 1000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countEntries(dir) {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    total += 1;
    if (statSync(path).isDirectory()) total += countEntries(path);
  }
  return total;
}

function main() {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }

  // Sanity: the output must stay under the platform's own 1000-entry cap.
  const entries = countEntries(outDir);
  if (entries > 1000) {
    console.error(`refused: /output holds ${entries} entries, over the 1000-entry cap`);
    process.exitCode = 1;
    return;
  }

  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }

  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  console.log(`handed in: game/ + ${readdirSync(join(outDir, 'screenshots')).length} screenshots, dossier.json ${dossierBytes} bytes`);
}

main();
