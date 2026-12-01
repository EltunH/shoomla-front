// Gate BG1b checker G, inventory bw8c-parties-employees.md C1-19, C3-16, C3-17, C4-11: the party tabs and «İşçilər» per
// role (sahib, muhasib, menecer, baxis, teskilat «Bütün bağlar»): rows, write controls, kassa buttons, every request
// checked against api/openapi.json, every /v1 answer >= 400.
// Usage: timeout 900 node scripts/parity/gates/bg1b/G-roles.mjs [width] > scripts/parity/gates/bg1b/out/G-roles-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';
import { go, listTexts, overflow, show, step, wait, wire } from './G-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await launchLocked();
const t0 = Date.now();
const controls = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    const main = document.querySelector('main') ?? document.body;
    const names = [...main.querySelectorAll('button, [role=switch]')]
      .filter(vis)
      .map((b) => (b.getAttribute('aria-label') || b.getAttribute('title') || b.textContent || '').trim())
      .map((n) => n.replace(/:.*$/, ':').replace(/ — aktivlik$/, ' — aktivlik').slice(0, 30));
    const count = {};
    for (const n of names) count[n] = (count[n] ?? 0) + 1;
    return count;
  });
try {
  for (const email of ['sahib', 'muhasib', 'menecer', 'baxis', 'teskilat']) {
    const page = await openApp(browser, '/registry/customers', width, 900, `${email}@shoomla.az`);
    const log = wire(page);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await wait(page, 900);
    console.log(`\n== ${email} width ${width} ==`);
    show('url', page.url());
    for (const route of ['/registry/customers', '/registry/suppliers', '/registry/landowners', '/registry/staff']) {
      await step(page, `${email} ${route}`, async () => {
        await go(page, route);
        const rows = await listTexts(page, phone, 4);
        show(`${route} rows`, [rows.length, ...rows.slice(0, 3)]);
        const c = await controls(page);
        show(`${route} controls`, Object.fromEntries(Object.entries(c).filter(([k]) => /Yeni|Redaktə|aktivlik|Sil|İmport|İxrac|Kassa|Əlavə/.test(k))));
        show(`${route} overflow`, (await overflow(page)).page);
      });
    }
    await step(page, `${email} party detail delete button`, async () => {
      await go(page, '/registry/customers');
      const table = page.getByRole('table');
      const first = (await listTexts(page, phone, 1))[0]?.split(/ \| | · /)[0];
      if (await table.count()) await table.getByRole('button', { name: first, exact: true }).click();
      else await page.locator('li').getByText(first, { exact: true }).first().click();
      await wait(page, 1000);
      const d = page.getByRole('dialog').last();
      show(`${email} detail of ${first} buttons`, await d.getByRole('button').allInnerTexts());
      await page.keyboard.press('Escape');
      await wait(page, 400);
    });
    show(`${email} VIOLATIONS`, log.viol);
    show(`${email} problems`, log.bad);
    await page.context().close();
  }
  show('seconds', Math.round((Date.now() - t0) / 1000));
} finally {
  await browser.close();
}
