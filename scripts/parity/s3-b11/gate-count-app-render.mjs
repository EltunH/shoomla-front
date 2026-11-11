// Gate S3 B11e1 (round 1) on the app: React «Cannot update a component while rendering a different component» when
// «Sayıma keç» lands on Materiallar — (a) Quba Bağı with the «Anbar» segment last, (b) «Bütün bağlar». Prints the
// warning with its component names.
// Usage: node scripts/parity/s3-b11/gate-count-app-render.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const dlg = (p) => p.getByRole('dialog').last();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const inApp = (p, path) => p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);

try {
  for (const mode of ['quba-anbar', 'all']) {
    const p = await openApp(browser, '/materials', width);
    const errs = [];
    p.on('console', async (m) => { if (m.type() === 'error') { const a = await Promise.all(m.args().map((x) => x.jsonValue().catch(() => '?'))); errs.push(a.map((x) => String(x).slice(0, 60)).join(' | ')); } });
    await wait(p, 800);
    await p.getByRole('button', { name: 'Anbar', exact: true }).click();
    await wait(p, 500);
    if (mode === 'all') {
      await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
      await wait(p, 300);
      await p.getByText('Bütün bağlar', { exact: true }).last().click();
      await wait(p, 800);
    }
    await inApp(p, '/finance?tab=opex');
    await wait(p, 1500);
    await p.getByRole('button', { name: /MS-002.*ləğv|ləğv.*MS-002/i }).first().click();
    await wait(p);
    await dlg(p).getByRole('textbox').fill('test ləğv');
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 900);
    await dlg(p).getByRole('button', { name: 'Sayıma keç' }).click();
    await wait(p, 1500);
    show(`${mode} result`, { card: (await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n')[0])) ?? null, tara: await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tara')?.getAttribute('aria-pressed') ?? null) });
    show(`${mode} console errors`, errs);
    await p.context().close();
  }
} finally {
  await browser.close();
}
