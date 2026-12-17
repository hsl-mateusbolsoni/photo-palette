// Copies one palette-engine release into vendor/palette-engine/: its src/, its LICENSE and a VERSION file naming the
// tag and commit. Only those: the engine's notes, .claude/ and history stay in its own (private) repository.
// Run with `npm run update-engine -- v0.1.0`. The engine's checkout is ~/Projects/palette-engine unless
// PALETTE_ENGINE names another. Files come from the tag itself, never from whatever the checkout has open.
import { execFileSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const tag = process.argv[2];
if (!tag || !/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error('Give a release tag, e.g. npm run update-engine -- v0.1.0');
  process.exit(1);
}
const repo = process.env.PALETTE_ENGINE ?? join(homedir(), 'Projects', 'palette-engine');
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'buffer', maxBuffer: 1 << 26 });

const commit = git('rev-parse', '--verify', `${tag}^{commit}`).toString().trim();
const files = git('ls-tree', '-r', '--name-only', commit, '--', 'src').toString().split('\n').filter((f) => f.endsWith('.js'));
if (!files.length) throw new Error(`${tag} has no src/*.js`);

const out = join(fileURLToPath(new URL('..', import.meta.url)), 'vendor', 'palette-engine');
await rm(out, { recursive: true, force: true });
await mkdir(join(out, 'src'), { recursive: true });
for (const f of [...files, 'LICENSE']) await writeFile(join(out, f), git('show', `${commit}:${f}`));
await writeFile(join(out, 'VERSION'), `${tag} ${commit}\n`);
console.log(`vendor/palette-engine/: ${tag} (${commit.slice(0, 7)}), ${files.length} source files and LICENSE`);
