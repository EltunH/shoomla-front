// Bundle budget (owner 2026-11-10), run after `vite build` in verify: what the user downloads must not grow unseen.
// Limits (gzip KB) live in bundle-budget.json: the entry chunk (loaded on every first visit), any single chunk, and all
// app JS together. The MSW mock chunks are built but only fetched when VITE_API_MOCKING is true (src/main.tsx): they
// have their own limit `mockGzipKB` and do not count in `totalGzipKB` (owner Q500 a, OA5; split by the Vite manifest).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { loadEnv } from 'vite';
import { appFiles } from './bundle-split.mjs';

const root = join(import.meta.dirname, '..');
const assets = join(root, 'dist', 'assets');
const budget = JSON.parse(readFileSync(join(root, 'bundle-budget.json'), 'utf8'));
const html = join(root, 'dist', 'index.html');
const entry = existsSync(html)
  ? readFileSync(html, 'utf8').match(/src="\/assets\/([^"]+\.js)"/)?.[1]
  : undefined;
if (!entry) {
  console.error('bundle check: no entry script in dist/index.html (run the build first)');
  process.exit(2);
}

const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;
const chunks = readdirSync(assets)
  .filter((file) => file.endsWith('.js'))
  .map((file) => ({ file, gz: kb(gzipSync(readFileSync(join(assets, file))).length) }))
  .sort((a, b) => b.gz - a.gz);
const manifestPath = join(root, 'dist', '.vite', 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('bundle check: no dist/.vite/manifest.json (build.manifest in vite.config.ts)');
  process.exit(2);
}
const app = appFiles(JSON.parse(readFileSync(manifestPath, 'utf8')));
const sum = (list) => kb(list.reduce((s, c) => s + c.gz * 1024, 0));
const total = sum(chunks.filter((c) => app.has(c.file)));
const mock = sum(chunks.filter((c) => !app.has(c.file)));
const entryGz = chunks.find((c) => c.file === entry)?.gz ?? 0;

const failures = [];
if (entryGz > budget.entryGzipKB)
  failures.push(`entry ${entry}: ${entryGz} KB > ${budget.entryGzipKB} KB`);
for (const c of chunks)
  if (c.gz > budget.chunkGzipKB)
    failures.push(`chunk ${c.file}: ${c.gz} KB > ${budget.chunkGzipKB} KB`);
if (total > budget.totalGzipKB) failures.push(`app JS: ${total} KB > ${budget.totalGzipKB} KB`);
// A build for the real backend carries no demo data or demo sign-ins (BS6 F-2).
if (mock > 0 && loadEnv('production', root).VITE_API_MOCKING !== 'true')
  failures.push(`mock JS: ${mock} KB in a build without VITE_API_MOCKING=true`);
if (mock > budget.mockGzipKB) failures.push(`mock JS: ${mock} KB > ${budget.mockGzipKB} KB`);

const summary = `entry ${entryGz}/${budget.entryGzipKB} KB, largest ${chunks[0].file} ${chunks[0].gz}/${budget.chunkGzipKB} KB, app ${total}/${budget.totalGzipKB} KB, mock ${mock}/${budget.mockGzipKB} KB (gzip)`;
if (failures.length) {
  console.error(
    `bundle check FAILED (bundle-budget.json):\n  ${failures.join('\n  ')}\n${summary}`,
  );
  process.exit(1);
}
console.log(`bundle check ok: ${summary}`);
