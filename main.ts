// Node 22 entrypoint: walk game/, build a dossier describing the entry, write it to out/dossier.json.
// Runs directly under node's TS type-stripping (no build step, no deps).

import { readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, sep, posix } from 'node:path';

const ROOT = 'game';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || 'out';

type FileEntry = { path: string; bytes: number };

// Recursively collect files under `dir`, returning posix-style paths relative to the repo root
// so the dossier is identical regardless of the OS the game was authored on.
function collect(dir: string, acc: FileEntry[] = []): FileEntry[] {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      collect(full, acc);
    } else if (st.isFile()) {
      acc.push({ path: relative('.', full).split(sep).join(posix.sep), bytes: st.size });
    }
  }
  return acc;
}

function main(): void {
  const files = collect(ROOT);
  const dossier = {
    title: 'Drift Horizon',
    entrypoint: 'game/index.html',
    files,
  };

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const outPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(outPath, JSON.stringify(dossier, null, 2) + '\n', 'utf8');
  console.log(outPath);
}

main();
