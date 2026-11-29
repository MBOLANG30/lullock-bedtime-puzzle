// Lullock's hand-in: copy the game and its screenshots into the output
// directory, then write the dossier the judge reads. It runs as
// `node main.ts` with no network, in at most 10 seconds.
//
// The grader mounts the output directory, so this program never removes
// that directory itself: deleting a mount point fails, and the failure
// would take the whole entry down. It only clears what is inside the
// directory, making each child writable first when it needs to be, and
// leaves the directory standing. Outside the grader, the environment
// variable MAKEFUN_OUTPUT_DIR stands in for /output.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync,
  cpSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The dossier's caps, from this bounty's gate: the text holds at most
// 160 KiB, at most 4 screenshots of at most 256 KiB each, game/ at most
// 993 entries and 48 MiB in all.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Make one entry inside a directory writable, walking into directories
// first so a read-only folder never shields what it holds.
function makeWritable(path) {
  try {
    chmodSync(path, 0o755);
  } catch {
    return;
  }
  let stats;
  try {
    stats = statSync(path);
  } catch {
    return;
  }
  if (!stats.isDirectory()) return;
  let children;
  try {
    children = readdirSync(path);
  } catch {
    return;
  }
  for (const child of children) makeWritable(join(path, child));
}

// Clear a directory's contents and leave the directory itself in place.
// A child that refuses to go (read-only, or a stale mount entry) is made
// writable and tried once more before the failure is allowed to surface.
function emptyContents(dir) {
  const children = readdirSync(dir);
  for (const child of children) {
    const path = join(dir, child);
    try {
      rmSync(path, { recursive: true, force: true });
    } catch {
      makeWritable(path);
      rmSync(path, { recursive: true, force: true });
    }
  }
}

mkdirSync(outDir, { recursive: true });
// A previous run may have left the output directory itself read-only;
// make sure it accepts writes before clearing what it holds.
try {
  chmodSync(outDir, 0o755);
} catch {
  // The grader guarantees a writable /output; a failure here surfaces
  // at the first write instead of being hidden behind a stale mode.
}
emptyContents(outDir);
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), {
  recursive: true,
});
const dossier = buildDossier(outDir, DOSSIER_CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier.json written (${dossier.length} bytes)`);
