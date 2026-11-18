// Group RC pre-gate: why a Reyestr catalogue switch fails. Switches the named rows off one after another on `segment`
// and logs every API answer >= 400 (with its body) and every console error, then the rows left.
// Usage: node scripts/parity/s3-rc/rcx-switch-debug.mjs [width=1280] [segment=products] [names=Şaftalı] > <outside the repo>
import { chromium, show, start, toggleRow } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const segment = process.argv[3] ?? 'products';
const names = (process.argv[4] ?? 'Şaftalı').split(',');
const browser = await chromium.launch();
try {
  const p = await start(browser, `/registry/${segment}`, width);
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`console ${m.type()}: ${m.text().slice(0, 600)}`); });
  p.on('pageerror', (e) => console.log(`pageerror: ${e.message.slice(0, 600)}`));
  p.on('response', async (r) => { if (r.url().includes('/v1/') && r.status() >= 400) console.log(`api ${r.request().method()} ${r.url()} -> ${r.status()} ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  for (const name of names) show(`switch «${name}»`, await toggleRow(p, width, name));
  show('rows after', await p.locator('main table tbody tr').allInnerTexts().then((r) => r.map((t) => t.replace(/\s+/g, ' '))));
  show('main text', (await p.locator('main').innerText()).slice(0, 400));
} finally {
  await browser.close();
}
