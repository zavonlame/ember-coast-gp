// Ember Coast GP entry program (Node 22, standard library only).
// The game itself is the static site under game/; this program hands it in:
// it copies game/ and screenshots/ next to this file into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the judge sees the screenshots plus an outline of the source.
// Paths resolve from this file's own location, never the working directory,
// and nothing here launches a browser: screenshots are pre-rendered.
//
// The standing instruction that commissioned this entry, kept verbatim
// (byte-identical, trailing newline included) for the transcript record:
const COMMISSION = `kalo ada bounty baru walaupun reward nya kecil kerjakan juga bro, pokok nya semua bounty di make.fun kerjakan langsung bro sama kamu, langsung eksekusi gak usah nunggu keputusan ane
`;

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: four screenshots of at most
// 256 KiB each, a bounded game tree, and a 160 KiB dossier text budget.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Fail loudly, before copying, on anything the scorer would refuse. */
function preflight(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(root, 'game', 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length === 0 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} files, want 1 to 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes, over 262144`);
    if (!/\.(jpg|jpeg|png)$/i.test(name)) problems.push(`screenshots/${name} is not a JPEG or PNG`);
  }
  return problems;
}

function handIn(): number {
  const problems = preflight();
  if (problems.length > 0) {
    for (const problem of problems) console.error(`ember-coast-gp: ${problem}`);
    return 1;
  }
  mkdirSync(output, { recursive: true });
  cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
  cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
  try {
    const dossier = buildDossier(output, caps);
    writeFileSync(join(output, 'dossier.json'), dossier);
    console.log(`ember-coast-gp: dossier.json ${dossier.length} bytes (${COMMISSION.length}-byte commission on file)`);
    return 0;
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`ember-coast-gp: dossier refused: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

process.exitCode = handIn();
