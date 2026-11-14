// Gate land-b14d-b15 round 2, G-2 live: complete the pending prune Sİ-015 (f1k1) with 15 cərgə (at the norm, so no
// below-norm reason) and the fact note «Ugurlu oldu», then open f1k1 «Tarixçə» for the first time (no cached
// timeline) and print the Sİ-015 row. App only (MSW mock, one page, no reload): sahib@.
// Read only. Usage: node r2-g2-note.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(3000);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(600); }
  await p.locator('tr', { hasText: 'Sİ-015' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(1000);
  const d = p.getByRole('dialog').last();
  await d.getByLabel('Axşam: faktiki kəmiyyət').fill('15');
  await d.getByPlaceholder('məs. yağış düşdü, yarıda qaldı').fill('Ugurlu oldu');
  const combos = d.getByRole('combobox');
  for (let i = 0; i < (await combos.count()); i++) {
    const c = combos.nth(i);
    if (await c.inputValue().catch(() => 'x')) continue;
    await c.click().catch(() => {}); await p.waitForTimeout(250);
    const opt = p.getByRole('option').first();
    if (await opt.count()) await opt.click();
    await p.waitForTimeout(250);
  }
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  const open = await p.getByRole('dialog').count();
  show('dialog open after submit', open);
  if (open) show('messages', (await p.getByRole('dialog').last().innerText()).split('\n').filter((x) => /məcburi|səbəb|yazın|seçin/i.test(x)).slice(0, 8));
  show('journal row', (await p.locator('tr', { hasText: 'Sİ-015' }).first().innerText()).replace(/\s+/g, ' ').slice(0, 200));
  await p.evaluate(() => { history.pushState({}, '', '/orchards/f1k1'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(3000);
  const tl = p.locator('[data-timeline]');
  if ((await tl.locator('button[aria-expanded]').getAttribute('aria-expanded')) !== 'true') {
    await tl.locator('button[aria-expanded]').click(); await p.waitForTimeout(800);
  }
  const texts = await tl.locator('li').evaluateAll((li) => li.map((x) => x.innerText.replace(/\n+/g, ' | ')));
  show('timeline Sİ-015', texts.find((x) => x.startsWith('Sİ-015')) ?? '(none)');
  await p.context().close();
} finally {
  await browser.close();
}
