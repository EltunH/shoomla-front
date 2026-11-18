// RCV unit 6: a write to a repo file outside src/ (docs, scripts/parity/out) must not reload the dev page (Tailwind
// scans src/ only). Starts its own Vite server on RCV_PORT (default 5199) with a cache outside the repo, so the shared
// 5173 server and its node_modules/.vite cache stay untouched and the current styles.css is read fresh; opens the app,
// appends a new class to an existing file of each folder, restores its exact bytes, and counts main-frame navigations.
// Usage: node scripts/parity/s3-rc/rcv-reload-check.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from '../proto.mjs';

const port = Number(process.env.RCV_PORT ?? 5199);
const probes = ['docs/questions/registry-catalog-rc.md', 'scripts/parity/s3-rc/out/rc-dialog-mutation.txt'];
const server = await createServer({
  cacheDir: join(tmpdir(), 'shoomla-rcv-vite-cache'),
  server: { port, strictPort: true, open: false },
  logLevel: 'warn',
});
await server.listen();
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.goto(`http://localhost:${port}/registry/losses`);
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  let navigations = 0;
  p.on('framenavigated', (f) => {
    if (f === p.mainFrame()) navigations += 1;
  });
  for (const file of probes) {
    const original = await readFile(file);
    try {
      // A class no file has yet: under the full-repo scan it reached Tailwind and reloaded the page.
      const probe = `\nmt-[${1000 + Math.floor(Math.random() * 9000)}px]\n`;
      await writeFile(file, Buffer.concat([original, Buffer.from(probe)]));
      await p.waitForTimeout(4000);
    } finally {
      await writeFile(file, original);
    }
    await p.waitForTimeout(2000);
    console.log(`${file}: navigations so far ${navigations}`);
  }
  console.log(navigations === 0 ? 'ok: no reload' : `FAIL: ${navigations} reload(s)`);
} finally {
  await browser.close();
  await server.close();
}
