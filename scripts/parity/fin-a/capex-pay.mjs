// M4 part A: the Sərmayə sub-tab and its drawer, the payment modal («Ödə» / «Ödəniş al»), the finance record detail and
// the void modal on the prototype with the owner's data. Maps: wiki/prototype/Finance Investment Logic.md,
// Finance Payment Logic.md, Finance Record Detail Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-a/capex-pay.mjs [width] [capex|pay|detail|all]
import { chromium, openFin, modal, toasts, show, LOGINS } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (p) => part === 'all' || part === p;
const browser = await chromium.launch();
const mainText = (p) => p.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const after = (t, from, n) => { const i = t.findIndex((x) => x.startsWith(from)); return i >= 0 ? t.slice(i, i + n) : null; };
const btn = (p, name) => p.getByRole('button', { name, exact: true }).last().click().then(() => p.waitForTimeout(350));
const pick = async (p, placeholder, label, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).click();
  await p.waitForTimeout(300);
  const items = await p.evaluate((label) => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
    if (!dd) return [];
    const kids = [...dd.children].filter((k) => k.innerText.trim());
    const hit = label ? kids.find((k) => k.innerText.trim() === label) : kids[0];
    if (hit) hit.click();
    return kids.map((k) => k.innerText.trim());
  }, label ?? null);
  await p.waitForTimeout(300);
  return items;
};

try {
  if (on('capex')) {
    for (const farm of ['Quba Bağı', 'Bütün bağlar']) {
      const p = await openFin(browser, width, { tab: 'Sərmayə', farm });
      const t = await mainText(p);
      show(`S0 ${farm} cards`, after(t, 'İlkin sərmayə', 11));
      show(`S0 ${farm} filter status opts`, await p.locator('main select').first().locator('option').allInnerTexts());
      const rows = p.locator('main tr.agri-row');
      show(`S1 ${farm} rows`, { n: await rows.count(), first: await rows.evaluateAll((r) => r.slice(0, 4).map((x) => x.innerText.replace(/\s+/g, ' ').trim())) });
      if (farm === 'Quba Bağı') {
        await btn(p, 'Dəyiş');
        const inp = p.locator('input[placeholder="məs. 2000000"]');
        show('S2 edit input', await inp.inputValue());
        for (const v of ['1500.75', '0', '']) {
          await inp.fill(v); await btn(p, 'Saxla');
          show(`S2 save «${v}»`, { card: after(await mainText(p), 'İlkin sərmayə', 3), toasts: await toasts(p) });
          if (v !== '') { await btn(p, 'Dəyiş'); }
        }
        await p.locator('main input[placeholder^="axtar: kateqoriya"]').fill('SR-'); await p.waitForTimeout(300);
        show('S3 search SR-', (await mainText(p)).filter((x) => /qeyd$/.test(x)));
        await btn(p, 'Sərmayə əlavə et');
        show('S4 drawer', await modal(p));
        await p.locator('input[placeholder="0.00"]').fill('100'); await p.waitForTimeout(200);
        show('S4 cats', (await pick(p, 'kateqoriya axtar və seçin…')).slice(0, 12));
        show('S4 objects', (await pick(p, 'obyekt/kvartal axtar…')).slice(0, 12));
        show('S4 save no persons', (await modal(p)).buttons.at(-1));
        await btn(p, 'Veriləcək (borc)');
        show('S5 owed no party', { save: (await modal(p)).buttons.at(-1), text: (await modal(p)).text.filter((x) => /Tapşırıq|Ödəyən/.test(x)) });
        await btn(p, 'Ödənildi');
        await p.locator('input[placeholder="0.00"]').fill('99999999'); await p.waitForTimeout(200);
        show('S6 overdraft', (await modal(p)).text.filter((x) => /Kassada|Sahibkar/.test(x)));
      }
      await p.context().close();
    }
  }

  if (on('pay')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    const pay = p.locator('main table').first().getByRole('button', { name: 'Ödə', exact: true });
    await pay.first().click(); await p.waitForTimeout(500);
    const m = await modal(p);
    show('P0 targeted', m);
    const amt = p.locator('input[type="number"][step="0.01"]').last();
    const max = await amt.inputValue();
    await amt.fill(String(Number(max) + 10)); await p.waitForTimeout(250);
    show('P1 over max', (await modal(p)).text.filter((x) => /avans|artıq/.test(x)));
    await amt.fill('99999999'); await p.waitForTimeout(250);
    show('P2 over kassa', { t: (await modal(p)).text.filter((x) => /kassasında qalıq/.test(x)), save: (await modal(p)).buttons.at(-1) });
    await amt.fill(max);
    const date = p.locator('input[type="date"]').last();
    await date.fill('2020-01-01'); await p.waitForTimeout(250);
    show('P3 date before debt', { t: (await modal(p)).text.filter((x) => /əvvəl ola bilməz/.test(x)), save: (await modal(p)).buttons.at(-1) });
    await date.fill(new Date().toISOString().slice(0, 10)); await p.waitForTimeout(200);
    show('P4 today', (await modal(p)).buttons.at(-1));
    await p.keyboard.press('Escape'); show('P4 open after Escape', Boolean(await modal(p)));
    await btn(p, 'İmtina');
    // Party-level from the strip: breakdown with picks.
    await p.locator('main').getByRole('button', { name: 'Ödə', exact: true }).first().click(); await p.waitForTimeout(500);
    show('P5 party pay', await modal(p));
    const seç = p.getByRole('button', { name: 'Seç', exact: true });
    if (await seç.count() > 1) {
      await seç.nth(0).click(); await p.waitForTimeout(250); await p.getByRole('button', { name: 'Seç', exact: true }).nth(0).click(); await p.waitForTimeout(300);
      show('P6 two picked', { amount: await amt.inputValue(), note: (await modal(p)).text.filter((x) => /^Seçilib/.test(x)), title: (await modal(p)).text[0] });
    }
    await btn(p, 'İmtina');
    await p.context().close();
    const q = await openFin(browser, width, { tab: 'Kassa', farm: 'QA-SEZON' });
    await q.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click(); await q.waitForTimeout(400);
    await q.getByRole('button', { name: 'Ödəniş al' }).first().click(); await q.waitForTimeout(500);
    show('P7 receive', await modal(q));
    await q.context().close();
  }

  if (on('detail')) {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await p.locator('main button[title="Ətraflı bax"]').first().click(); await p.waitForTimeout(500);
    show('F0 sale detail', await modal(p));
    await btn(p, 'Bağla');
    await p.locator('main button[title="Ləğv et"]').first().click(); await p.waitForTimeout(400);
    show('F1 void sale', await modal(p));
    const ta = p.locator('textarea').last();
    for (const v of ['ab', 'abc']) { await ta.fill(v); await p.waitForTimeout(200); show(`F2 reason «${v}»`, (await modal(p)).buttons.at(-1)); }
    await btn(p, 'İmtina');
    await p.context().close();
    const q = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    const rows = q.locator('main tr.agri-row');
    await rows.first().click(); await q.waitForTimeout(500);
    show('F3 partial auto expense detail', await modal(q));
    const d = q.locator('input[type="date"]').last();
    await d.fill('2099-01-01'); await q.waitForTimeout(300);
    show('F4 date after payment', { t: (await modal(q)).text.filter((x) => /gec ola bilməz|Dövr bağlıdır/.test(x)), b: (await modal(q)).buttons });
    await btn(q, 'Bağla');
    await q.locator('main button[title="Ləğv et"]').first().click(); await q.waitForTimeout(400);
    show('F5 void paid debt', await modal(q));
    await btn(q, 'İmtina');
    const all = await q.locator('main table').nth(1).locator('tr.agri-row').evaluateAll((r) => r.slice(0, 12).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 80)));
    show('F6 all rows', all);
    await q.locator('main table').nth(1).locator('tr.agri-row').first().click(); await q.waitForTimeout(500);
    show('F6 first all-row detail', await modal(q));
    await q.context().close();
  }
} finally {
  await browser.close();
}
