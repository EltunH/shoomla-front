// Gate land-b14d-b15 round 2: does «Tarixçə» show a field-work line's new status after the line is completed elsewhere?
// App only (MSW mock, one page, no reload): sahib@. f1k1 with «Tarixçə» open -> Sahə işləri -> complete the pending
// irrigation Sİ-016 (20, 2 hours) -> back to f1k1 at once. Logs every GET of the f1k1 timeline with its time, and the
// Sİ-016 row before and after. Variant «fresh» (argv[3]) skips the first f1k1 visit (no cached timeline). Variant «chip»
// also reads «Sahə işləri» before the write (its cache inactive afterwards) and picks it after the return.
// Read only. Usage: node r2-tl-stale.mjs [width] [cached|fresh|chip]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const variant = process.argv[3] ?? 'cached';
const t0 = Date.now();
const sec = () => String(Math.round((Date.now() - t0) / 100) / 10).padStart(5);
const show = (tag, v) => console.log(`[${sec()} s] ${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, variant === 'fresh' ? '/field-work' : '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  let loads = 0;
  p.on('load', () => { loads += 1; });
  p.on('request', (r) => { if (r.method() === 'GET' && /\/parcels\/f1k1\/timeline/.test(r.url())) show('  GET timeline', new URL(r.url()).search); });
  p.on('request', (r) => { if (r.method() === 'POST' && /work-entries\/[^/]+\/complete$/.test(r.url())) show('  POST complete', new URL(r.url()).pathname); });
  await p.waitForTimeout(3000);
  const go = async (path) => {
    show('go', path);
    await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
    await p.waitForTimeout(2500);
  };
  const row = async (tag) => {
    const tl = p.locator('[data-timeline]');
    if ((await tl.locator('button[aria-expanded]').getAttribute('aria-expanded')) !== 'true') {
      await tl.locator('button[aria-expanded]').click(); await p.waitForTimeout(800);
    }
    const texts = await tl.locator('li').evaluateAll((li) => li.map((x) => x.innerText.replace(/\n+/g, ' | ')));
    show(tag, texts.find((x) => x.startsWith('Sİ-016')) ?? '(no Sİ-016 row)');
  };
  const chip = (name) => p.locator('[data-timeline] button[aria-pressed]').filter({ hasText: name });
  if (variant !== 'fresh') await row('before, f1k1');
  if (variant === 'chip') {
    await chip('Sahə işləri').click(); await p.waitForTimeout(1500);
    await row('before, f1k1 «Sahə işləri»');
    await chip('Hamısı').click(); await p.waitForTimeout(1500);
  }
  if (variant !== 'fresh') await go('/field-work');
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(600); }
  await p.locator('tr', { hasText: 'Sİ-016' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(1000);
  const d = p.getByRole('dialog').last();
  await d.getByLabel('Axşam: faktiki kəmiyyət').fill('20');
  await d.locator('#work-complete-water-hours').fill('2');
  // The two required pickers (Tapşırıq verən / Ödəyən): first option each.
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
  show('dialog open after submit', await p.getByRole('dialog').count());
  show('journal row', (await p.locator('tr', { hasText: 'Sİ-016' }).first().innerText()).replace(/\s+/g, ' ').slice(0, 160));
  await go('/orchards/f1k1');
  await row('after, f1k1 at once');
  await p.waitForTimeout(3000);
  await row('after, f1k1 3 s later');
  if (variant === 'chip') {
    await chip('Sahə işləri').click(); await p.waitForTimeout(2000);
    await row('after, f1k1 chip «Sahə işləri»');
    await chip('Hamısı').click(); await p.waitForTimeout(2000);
    await row('after, f1k1 chip «Hamısı» again');
  }
  show('page loads (must be 0)', loads);
  await p.context().close();
} finally {
  await browser.close();
}
