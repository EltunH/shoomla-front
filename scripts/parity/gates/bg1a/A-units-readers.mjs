// Gate BG1a round 1, checker A: the unit pickers of other screens read «Vahidlər» (active rows only). One page as the
// Sahib (client-side navigation keeps the mock data): QA-Qutu switched off, «Qutu9» / «q9» added, then the unit options
// of «Yeni material», «Yeni əməliyyat» and the tara type form. Bağlama is seeded off.
// Usage: node scripts/parity/gates/bg1a/A-units-readers.mjs [width=1280] [lang=az]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const go = async (p, to) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, to);
  await wait(p, 1500);
};
const selects = (p) =>
  p.locator('[role=dialog]').last().evaluate((d) =>
    [...d.querySelectorAll('select')].map((s) => `${s.labels?.[0]?.innerText ?? s.name ?? '?'}: ${[...s.options].map((o) => o.text).join(', ')}`),
  );
try {
  const p = await openApp(browser, '/registry/units', width);
  await wait(p, 1200);
  const sw = p.locator('main tr, main ul > li', { has: p.getByText('QA-Qutu', { exact: true }) }).locator('[role=switch]').locator('visible=true').first();
  await sw.click(); await wait(p, 500);
  await p.locator('[role=alertdialog],[role=dialog]').last().getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 900);
  await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 400);
  const d = p.locator('[role=dialog]').last();
  await d.locator('input').nth(0).fill('Qutu9'); await d.locator('input').nth(1).fill('q9');
  await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 1000);
  show('units after', await p.evaluate(() => [...document.querySelectorAll('main tbody tr, main ul > li')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 40)).slice(9)));

  await go(p, '/registry/materials');
  await p.getByRole('button', { name: 'Yeni material' }).first().click(); await wait(p, 900);
  show('Yeni material selects', await selects(p));
  await p.keyboard.press('Escape'); await wait(p);

  await go(p, '/registry/tasks');
  await p.getByRole('button', { name: 'Yeni əməliyyat' }).first().click(); await wait(p, 900);
  show('Yeni əməliyyat selects', await selects(p));
  await p.keyboard.press('Escape'); await wait(p);

  await go(p, '/materials');
  const tara = p.getByRole('tab', { name: 'Tara' }).or(p.getByRole('button', { name: 'Tara', exact: true })).first();
  if (await tara.count()) { await tara.click(); await wait(p, 800); }
  const typeBtn = p.getByRole('button', { name: /Tara növü/ }).first();
  show('tara type button', await typeBtn.count());
  if (await typeBtn.count()) {
    await typeBtn.click(); await wait(p, 1200);
    show('tara type selects', await selects(p));
  }
} finally {
  await browser.close();
}
