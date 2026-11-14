// Gate land-b14d-b15 round 2: field-work writes and the kvartal detail (G-2, G-3).
// App only (MSW mock, one page, no reload so the in-page mock db keeps the writes): sahib@.
// 1. «Bu sezon su» on f1k1 / f1k2 before any write (the f1k1 parcel read is cached).
// 2. Complete the pending irrigation Sİ-016 (f1k1) with 2 hours of water -> back to f1k1 at once (G-3 path).
// 3. Write the water fact of the completed Sİ-018 (f1k1, none yet) with 3 hours from the entry detail -> back to f1k1
//    at once (the water-fact write, `useSaveWaterMutation`), then again after 35 s.
// 4. Complete the pending prune Sİ-015 (f1k1) with 5 and a fact note -> the «Tarixçə» rows of Sİ-015 / Sİ-016 (G-2).
// 5. The land list after the writes.
// Read only. Usage: node r2-fw-writes.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const show = (tag, v) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(3)} s] ${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  let loads = 0;
  p.on('load', () => { loads += 1; });
  await p.waitForTimeout(3000);
  const go = async (path) => {
    await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
    await p.waitForTimeout(2500);
  };
  const water = () =>
    p.evaluate(() => {
      const lines = document.querySelector('main').innerText.split('\n').map((x) => x.trim()).filter(Boolean);
      const i = lines.indexOf('Bu sezon su');
      return i < 0 ? '(no «Bu sezon su» cell)' : lines.slice(i, i + 3).join(' | ');
    });
  const toJournal = async () => {
    await go('/field-work');
    const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
    if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(600); }
  };
  const submit = async (d, tag) => {
    await d.getByRole('button', { name: 'İşi tamamla' }).click();
    await p.waitForTimeout(1500);
    const still = await p.getByRole('dialog').count();
    if (still) {
      show(`${tag} still open`, (await p.getByRole('dialog').last().innerText()).split('\n').filter((x) => /məcburi|seçin|səbəb|xəta|yazın|tələb/i.test(x)).slice(0, 10));
      // Pick the first option of any empty combobox, as the a3-fw gate scripts do, then try once more.
      const combos = d.getByRole('combobox');
      for (let i = 0; i < (await combos.count()); i++) {
        const c = combos.nth(i);
        if (await c.inputValue().catch(() => 'x')) continue;
        await c.click().catch(() => {}); await p.waitForTimeout(250);
        const opt = p.getByRole('option').first();
        if (await opt.count()) await opt.click();
        await p.waitForTimeout(250);
      }
      await d.getByRole('button', { name: 'İşi tamamla' }).click().catch(() => {});
      await p.waitForTimeout(1500);
      show(`${tag} open after retry`, await p.getByRole('dialog').count());
    }
  };

  show('1 f1k1', await water());
  await go('/orchards/f1k2');
  show('1 f1k2', await water());
  await go('/orchards/f1k1');
  show('1 f1k1 again (cached read)', await water());

  // 2. Complete the irrigation Sİ-016 with 2 hours.
  await toJournal();
  await p.locator('tr', { hasText: 'Sİ-016' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(1000);
  let d = p.getByRole('dialog').last();
  await d.getByLabel('Axşam: faktiki kəmiyyət').fill('20').catch(() => show('2 no qty field', ''));
  await d.locator('#work-complete-water-hours').fill('2');
  await submit(d, '2 Sİ-016');
  await go('/orchards/f1k1');
  show('2 f1k1 right after completing Sİ-016 (2 h)', await water());

  // 3. Water fact of the completed Sİ-018 (3 h), from the entry detail.
  await toJournal();
  await p.locator('tr', { hasText: 'Sİ-018' }).first().click();
  await p.waitForTimeout(1000);
  d = p.getByRole('dialog').last();
  await d.getByRole('button', { name: 'Su faktını yaz' }).click();
  await p.waitForTimeout(400);
  await d.getByLabel('Neçə saat').fill('3');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(1500);
  show('3 detail water line', (await d.innerText()).split('\n').filter((x) => /^Su:|Su yazılmayıb/.test(x.trim())));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  await go('/orchards/f1k1');
  show('3 f1k1 right after the Sİ-018 water fact (3 h)', await water());
  await go('/orchards');
  await p.waitForTimeout(35000);
  await go('/orchards/f1k1');
  show('3 f1k1 after 35 s more', await water());

  // 4. Complete the prune Sİ-015 with 5 and a fact note.
  await toJournal();
  await p.locator('tr', { hasText: 'Sİ-015' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(1000);
  d = p.getByRole('dialog').last();
  await d.getByLabel('Axşam: faktiki kəmiyyət').fill('5');
  const note = d.getByPlaceholder('məs. yağış düşdü, yarıda qaldı');
  show('4 note field', await note.count());
  if (await note.count()) await note.fill('Ugurlu oldu');
  await submit(d, '4 Sİ-015');
  await go('/orchards/f1k1');
  const tl = p.locator('[data-timeline]');
  if ((await tl.locator('button[aria-expanded]').getAttribute('aria-expanded')) !== 'true') {
    await tl.locator('button[aria-expanded]').click(); await p.waitForTimeout(800);
  }
  show('4 head', (await tl.locator('button[aria-expanded]').innerText()).replace(/\n/g, ' '));
  const texts = await tl.locator('li').evaluateAll((li) => li.map((x) => x.innerText.replace(/\n+/g, ' | ')));
  show('4 rows', texts.length);
  for (const row of texts.filter((x) => /Sİ-01[5-8]/.test(x))) show('4 row', row);

  // 5. The land list after the writes.
  await go('/orchards');
  const list = await p.evaluate(() => ({
    links: [...document.querySelectorAll('main a[href^="/orchards/"]')].filter((a) => a.offsetParent).length,
    error: /xəta|Yenidən cəhd/i.test(document.querySelector('main').innerText),
  }));
  show('5 list', list);
  show('page loads (must be 0)', loads);
  await p.context().close();
} finally {
  await browser.close();
}
