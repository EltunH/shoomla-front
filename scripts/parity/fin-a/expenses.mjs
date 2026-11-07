// M4 part A: the Məsrəf sub-tab, the «Yeni məsrəf» drawer and the monthly salary modal on the prototype with the
// owner's data. Maps: wiki/prototype/Finance Expenses Logic.md, Finance Expense Drawer Logic.md, Finance Salary Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-a/expenses.mjs [width] [view|drawer|salary|all]
import { chromium, openFin, finFarm, modal, toasts, show, st, LOGINS } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (p) => part === 'all' || part === p;
const browser = await chromium.launch();

/** Visible text lines of <main>. */
const mainText = (p) => p.locator('main').first().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
/** The drawer's text lines, its save button style and its inputs. */
const drawer = async (p) => {
  const m = await modal(p);
  return m ? { text: m.text, inputs: m.inputs, save: m.buttons.at(-1) } : null;
};
const fill = async (p, placeholder, v) => { await p.locator(`input[placeholder="${placeholder}"]`).first().fill(v); await p.waitForTimeout(250); };
/** Open a search picker (by placeholder, n-th match) and click its first item (or the item with `label`). */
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
const btn = (p, name) => p.getByRole('button', { name, exact: true }).last().click().then(() => p.waitForTimeout(300));

try {
  if (on('view')) {
    for (const farm of ['Quba Bağı', 'Bütün bağlar', 'Test']) {
      const p = await openFin(browser, width, { tab: 'Məsrəf', farm });
      const t = await mainText(p);
      const i = t.indexOf('Ümumi məsrəf');
      show(`V0 ${farm} head`, t.slice(i, i + 12));
      show(`V0 ${farm} year opts`, await p.locator('select[title="İl"] option').allInnerTexts());
      const deb = t.indexOf('Veriləcəklər');
      show(`V1 ${farm} debts`, deb >= 0 ? t.slice(deb, deb + 16) : null);
      show(`V2 ${farm} groups`, t.filter((x) => /^(Ödəniləsilər|Bütün məsrəflər)/.test(x)));
      show(`V2 ${farm} more`, await p.getByRole('button', { name: /^(Daha \d+ göstər|Göstər — )/ }).allInnerTexts());
      if (farm === 'Quba Bağı') {
        show('V3 card', await st(p.locator('main div', { hasText: /^Ümumi məsrəf/ }).locator('xpath=ancestor::div[1]'), ['borderLeftColor', 'borderLeftWidth', 'borderRadius', 'padding']));
        await p.locator('select[title="İl"]').selectOption('all');
        await p.waitForTimeout(400);
        show('V3 all years', (await mainText(p)).slice(i, i + 3));
        const rows = p.locator('main tr.agri-row');
        show('V4 first rows', (await rows.evaluateAll((r) => r.slice(0, 4).map((x) => x.innerText.replace(/\s+/g, ' ').trim()))));
        show('V4 status texts', [...new Set(await p.locator('main tr.agri-row td:nth-child(5)').allInnerTexts())]);
        await p.locator('input[placeholder="axtar: tərəf, sənəd №, təsvir, məbləğ…"]').fill('MS-1');
        await p.waitForTimeout(400);
        show('V5 search MS-1', (await mainText(p)).filter((x) => /nəticə$/.test(x)));
        await p.locator('input[placeholder="axtar: tərəf, sənəd №, təsvir, məbləğ…"]').fill('zzzz');
        await p.waitForTimeout(400);
        show('V5 search zzzz', (await mainText(p)).filter((x) => /nəticə$|^Bütün məsrəflər/.test(x)));
        show('V5 status opts', await p.locator('main select').nth(1).locator('option').allInnerTexts());
        await btn(p, 'Təmizlə');
        const more = p.getByRole('button', { name: /hamısına bax/ });
        if (await more.count()) {
          await more.first().click();
          await p.waitForTimeout(400);
          const m = await modal(p);
          show('V6 all debts modal', { box: m?.box, overlay: m?.overlay, z: m?.z, head: m?.text.slice(0, 4), rows: m?.text.length });
          await p.locator('input[placeholder="Tərəf adı ilə axtar..."]').fill('zzzz');
          await p.waitForTimeout(300);
          show('V6 search none', (await modal(p))?.text.slice(-1));
          await p.keyboard.press('Escape');
          await p.waitForTimeout(200);
          show('V6 open after Escape', Boolean(await modal(p)));
          await p.getByText('Veriləcəklər — tam siyahı', { exact: true }).locator('xpath=following-sibling::button').click();
          await p.waitForTimeout(300);
          show('V6 closed by ×', !(await modal(p)));
        }
        await p.locator('main tr.agri-row').first().click();
        await p.waitForTimeout(400);
        show('V7 row click → detail', (await modal(p))?.text.slice(0, 3));
      }
      await p.context().close();
    }
  }

  if (on('drawer')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await btn(p, 'Yeni məsrəf');
    show('D0 open', await drawer(p));
    await fill(p, '0.00', '100');
    show('D1 amount 100 (paid, no persons)', (await drawer(p)).save);
    show('D1 tapşırıq items', await pick(p, 'işçi axtar…'));
    show('D1 tapşırıq picked', (await drawer(p)).save);
    show('D1 ödəyən items', await pick(p, 'işçi axtar…', null, 1));
    show('D1 ödəyən picked', (await drawer(p)).save);
    await fill(p, '0.00', '99999999');
    show('D2 overdraft', (await drawer(p)).text.filter((x) => /Kassada|Sahibkar/.test(x)));
    await btn(p, 'Veriləcək (borc)');
    show('D3 owed, no party', { save: (await drawer(p)).save, persons: (await drawer(p)).text.filter((x) => /Tapşırıq|Ödəyən/.test(x)) });
    show('D3 party items', (await pick(p, 'təchizatçı axtar və ya yeni ad yaz…')).slice(0, 6));
    show('D3 owed + party', (await drawer(p)).save);
    await btn(p, 'Köhnə qeyd');
    show('D4 retro', { save: (await drawer(p)).save, persons: (await drawer(p)).text.filter((x) => /Tapşırıq|Ödəyən|Sistemə yazan/.test(x)) });
    await btn(p, 'Kvartal üzrə bölgü');
    show('D5 split', (await drawer(p)).text.filter((x) => /CƏMİ|Kvartal|kvartal|₼/.test(x)).slice(0, 8));
    show('D5 kvartal options', (await pick(p, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal')).slice(0, 12));
    await p.locator('input[placeholder="₼ *"]').first().fill('50.5');
    await p.waitForTimeout(250);
    for (const rows of ['abc', '0', '5-3', '1-99999', '1-5']) {
      await p.locator('input[placeholder="cərgə — məs. 1-15 (istəyə görə)"]').first().fill(rows);
      await p.waitForTimeout(250);
      const d = await drawer(p);
      show(`D6 rows «${rows}»`, { err: d.text.filter((x) => /Cərgə intervalı|yoxdur:/.test(x)), save: d.save, total: d.text[d.text.indexOf('CƏMİ') + 1] });
    }
    await btn(p, '+ Kvartal əlavə et');
    show('D7 two lines, second empty', (await drawer(p)).save);
    await p.locator('input[type="date"]').first().fill('2025-06-01');
    await p.waitForTimeout(300);
    show('D8 old date', (await drawer(p)).text.filter((x) => /Keçmiş|BAĞLI/.test(x)));
    show('D9 machine opts', await p.locator('select').filter({ hasText: 'texnikaya bağlı deyil' }).locator('option').allInnerTexts().catch(() => []));
    await p.keyboard.press('Escape');
    show('D10 open after Escape', Boolean(await modal(p)));
    await p.context().close();
    // Save path: paid general expense 10 ₼.
    const q = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await btn(q, 'Yeni məsrəf');
    await fill(q, '0.00', '10');
    await pick(q, 'işçi axtar…');
    await pick(q, 'işçi axtar…', null, 1);
    await btn(q, 'Məsrəfi qeyd et');
    show('S1 toasts', await toasts(q));
    show('S1 drawer open', Boolean(await modal(q)));
    show('S1 first row', await q.locator('main tr.agri-row').first().innerText().then((t) => t.replace(/\s+/g, ' ')));
    await q.context().close();
  }

  if (on('salary')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    const t = await mainText(p);
    show('S0 banner', t.slice(t.indexOf('Aylıq maaşlar'), t.indexOf('Aylıq maaşlar') + 3));
    await btn(p, 'Maaş hesabla');
    const m = await modal(p);
    show('S1 modal', m);
    const month = p.locator('input[type="month"]');
    for (const v of ['2026-09', '2026-11', '2026-10']) {
      await month.fill(v);
      await p.waitForTimeout(400);
      const d = await modal(p);
      show(`S2 month ${v}`, { text: d?.text.slice(0, 14), save: d?.buttons.at(-1) });
    }
    const amt = p.locator('input[type="number"][step="0.01"]').first();
    if (await amt.count()) {
      for (const v of ['0', '123.45']) {
        await amt.fill(v);
        await p.waitForTimeout(300);
        const d = await modal(p);
        show(`S3 amount «${v}»`, { text: d?.text.filter((x) => /Səbəb|Məbləğ 0|kartda|Kassa çatmır/.test(x)), inputs: d?.inputs.filter((x) => /Səbəb/.test(x)), save: d?.buttons.at(-1) });
      }
      await p.getByText('qismən ödə ›').first().click().catch(() => {});
      await p.waitForTimeout(300);
      show('S4 partial on', (await modal(p))?.text.filter((x) => /İndi ödənilən|qalıq|borc|veriləcək/.test(x)));
      await p.getByRole('button', { name: 'Veriləcək', exact: true }).first().click();
      await p.waitForTimeout(300);
      show('S5 debt', (await modal(p))?.text.filter((x) => /işçi ·|Ödəyən|Tapşırıq/.test(x)));
    }
    await p.getByText('ⓘ necə işləyir').click();
    await p.waitForTimeout(200);
    show('S6 info', (await modal(p))?.text.filter((x) => /Maaş işçinin/.test(x)));
    await p.keyboard.press('Escape');
    show('S7 open after Escape', Boolean(await modal(p)));
    await p.context().close();
    const b = await openFin(browser, width, { tab: 'Məsrəf', email: LOGINS.baxis });
    show('S8 Baxış banner', (await mainText(b)).filter((x) => /aylıq işçi|Maaş hesabla|İşçi əlavə et/.test(x)));
    await b.context().close();
  }
} finally {
  await browser.close();
}
