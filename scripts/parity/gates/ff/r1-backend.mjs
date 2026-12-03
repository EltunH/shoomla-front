// FF gate round 1 (checker), real backend (app 5180, API 5000): one Owner login, then in-app navigation only (a reload
// ends the session, BR-02). Kassa «Verəcək — kənar» at 1280 and 390: summary status, no line, no crash, no overflow.
// Reads only; writes nothing. Usage: timeout 280 node scripts/parity/gates/ff/r1-backend.mjs > scripts/parity/gates/ff/out/r1-backend.txt
import { go, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { LINE, cardOf, rows } from './r1-lib.mjs';

const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await context.newPage();
  const reads = [];
  const bad = [];
  const errors = [];
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
  p.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/balances/summary') reads.push(`${r.status()} ${u.pathname}${u.search} ${(await r.text().catch(() => '')).slice(0, 160)}`);
    if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  await p.goto('http://localhost:5180/login');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  p.on('load', () => console.log(`RELOAD (session lost): ${p.url()}`));
  await go(p, '/finance?tab=cash');
  await wait(p, 1200);
  show('R card', await cardOf(p));
  await p.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
  await wait(p, 1500);
  for (const width of [1280, 390]) {
    await p.setViewportSize({ width, height: 900 });
    await wait(p, 900);
    const r = await rows(p);
    show(`R ${width} rows`, r);
    show(`R ${width} line count`, await p.getByText(LINE, { exact: true }).count());
    show(`R ${width} error boundary`, await p.getByText(/Xəta baş verdi|Something went wrong/).count());
    show(`R ${width} overflow`, await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  }
  show('R url', p.url());
  show('R summary reads', reads);
  show('R /v1>=400', bad);
  show('R console errors', errors);
  await context.close();
} finally {
  await browser.close();
}
