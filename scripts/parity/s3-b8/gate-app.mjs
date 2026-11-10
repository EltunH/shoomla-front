// S3 B8a gate round 1, app side (dev server 5173, MSW): the edge set of the sale lot block «Lotdan götür» (R-43).
// A page load resets the mock DB, so the choice / forced parts push a purchase lot into the page's own mock DB (the
// exact `/src/mocks/db.ts?…` URL the page loaded) before the drawer opens; navigation after that is client-side only.
// Parts: toggle, sort, forced, choice, nolot, save, roles. Usage: node scripts/parity/s3-b8/gate-app.mjs [width] [part]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'toggle';
const browser = await chromium.launch();

const dialog = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
const state = (p) =>
  dialog(p).evaluate((d) => {
    const lotSel = [...d.querySelectorAll('select')].filter((s) => /^Lot — sətir/.test(s.getAttribute('aria-label') ?? ''));
    const save = [...d.querySelectorAll('button')].find((x) => /Gəliri qeyd et/.test(x.innerText));
    return {
      text: d.innerText.split('\n').map((x) => x.trim()).filter((x) => /lot|Lot|LT-|ÇOXDUR|Bölgü|R-43|Öz yığımı|əkilir|əkilmir|qalıq|anbardan|Bu sezon/.test(x) && !/kassası|^Satış bir neçə/.test(x)),
      lots: lotSel.map((s) => s.value),
      kq: [...d.querySelectorAll('input[placeholder="kq"]')].map((i) => i.value),
      save: save ? (save.disabled ? 'disabled' : 'enabled') : null,
    };
  });
async function pickCombo(p, name, query, option) {
  const box = dialog(p).getByRole('combobox', { name });
  await box.fill('');
  await box.type(query);
  await p.getByRole('option', { name: option }).first().click();
  await p.waitForTimeout(700);
}
const typeIn = async (p, name, v) => { const i = dialog(p).getByRole('textbox', { name }); await i.fill(v); await p.waitForTimeout(700); };
const sw = (p) => dialog(p).getByRole('switch');
const click = async (p, loc) => { await loc.click(); await p.waitForTimeout(700); };
const pushLot = (p, variety) =>
  p.evaluate(async (variety) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
    const { db } = await import(url);
    const own = db.storageLots[0];
    db.storageLots.push({ ...structuredClone(own), id: 'lot-buy', docNo: 'LT-009', businessDate: '2026-10-20', isPurchase: true, location: { kind: 'OWN' }, lines: [{ varietyName: variety, quantityGram: 50_000, unitPrice: 50 }] });
  }, variety);
const styles = (p) =>
  dialog(p).evaluate((d) => {
    const r = (e) => { const q = e.getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`; };
    const cs = (e, k) => k.map((x) => getComputedStyle(e)[x]).join(' ');
    const s = [...d.querySelectorAll('select')].find((x) => /^Lot — sətir 1/.test(x.getAttribute('aria-label') ?? ''));
    const out = { docW: document.documentElement.scrollWidth, dialogW: Math.round(d.getBoundingClientRect().width) };
    if (s) out.row = [...s.parentElement.children].map((c) => `${c.tagName} ${r(c)} ${cs(c, ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'borderTopColor', 'borderTopWidth', 'backgroundColor'])}`);
    const add = [...d.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Lot sətri');
    if (add) out.add = `${r(add)} ${cs(add, ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'borderTopColor'])} svg=${!!add.querySelector('svg')}`;
    const help = [...d.querySelectorAll('p')].find((x) => x.innerText.startsWith('Satış bir neçə lotdan'));
    if (help) out.help = `${r(help)} ${cs(help, ['fontSize', 'color', 'lineHeight'])}`;
    const swt = [...d.querySelectorAll('span')].find((x) => x.innerText.startsWith('Lotdan götür (saxlama'));
    if (swt) out.swText = `${r(swt)} ${cs(swt, ['fontSize', 'fontWeight', 'color', 'lineHeight'])}`;
    const hint = [...d.querySelectorAll('p')].find((x) => x.innerText.startsWith('Bu sortdan'));
    if (hint) out.hint = `${r(hint.parentElement)} ${cs(hint.parentElement, ['padding', 'gap', 'backgroundColor', 'borderTopColor', 'borderRadius'])} text ${cs(hint, ['fontSize', 'color', 'lineHeight'])} icon ${hint.parentElement.querySelector('svg') ? r(hint.parentElement.querySelector('svg')) : '-'}`;
    const own = [...d.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Öz yığımı');
    if (own) { const box = own.parentElement.parentElement; out.choice = `${r(box)} ${cs(box, ['padding', 'gap', 'backgroundColor', 'borderTopColor', 'borderRadius'])} row gap ${getComputedStyle(own.parentElement).gap} btn ${r(own)} ${cs(own, ['fontSize'])} text ${cs(box.children[0], ['fontSize', 'color', 'lineHeight'])}`; }
    const forced = [...d.querySelectorAll('p')].find((x) => /bu bağda əkilmir — satış/.test(x.innerText));
    if (forced) out.forced = `${r(forced.parentElement)} parent ${cs(forced.parentElement.parentElement, ['backgroundColor', 'borderTopColor'])} text ${cs(forced, ['fontSize', 'fontWeight', 'color', 'lineHeight'])} icon ${cs(forced.parentElement.querySelector('svg'), ['color', 'width'])}`;
    const sws = d.querySelector('[role="switch"]');
    if (sws) out.switch = `${r(sws)} ${cs(sws, ['backgroundColor'])}`;
    return out;
  });

try {
  if (part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az']) {
      const p = await login(browser, { width, email, path: '/finance' });
      const btn = p.getByRole('button', { name: 'Yeni gəlir' });
      const out = { url: p.url().replace('http://localhost:5173', ''), newIncome: await btn.count() };
      if (out.newIncome) {
        await btn.first().click();
        await dialog(p).waitFor();
        await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
        out.block = (await state(p)).text.slice(0, 3);
      }
      show(`R ${email}`, out);
      await p.context().close();
    }
  } else {
    const p = await login(browser, { width, path: '/finance' });
    if (part === 'forced' || part === 'forcedsave') await pushLot(p, 'Aport');
    if (part === 'choice') await pushLot(p, 'Golden');
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await dialog(p).waitFor();
    if (part === 'toggle') {
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      await typeIn(p, /^Miqdar/, '50');
      await click(p, sw(p));
      show('T1 qty 50 then switch on (fresh)', await state(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '20');
      await click(p, sw(p));
      show('T2 switch off', await state(p));
      await click(p, sw(p));
      show('T3 switch on again', await state(p));
      await sw(p).dblclick(); await p.waitForTimeout(700);
      show('T4 switch double click', await state(p));
      if (!(await dialog(p).locator('input[placeholder="kq"]').count())) await click(p, sw(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '20');
      await dialog(p).getByRole('button', { name: 'Lot sətri' }).dblclick(); await p.waitForTimeout(700);
      show('T5 «Lot sətri» double click', await state(p));
      if (await dialog(p).count()) {
        await typeIn(p, /^Miqdar/, '');
        show('T7 sale qty emptied', await state(p));
        await typeIn(p, /^Miqdar/, '0');
        show('T8 sale qty 0', await state(p));
        await typeIn(p, /^Miqdar/, '50');
        for (const v of ['-5', 'abc', '2,5', '2.555', ' 20 ']) {
          await typeIn(p, /^Lotdan kq — sətir 1/, v);
          show(`T9 line «${v}»`, await state(p));
        }
        await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 2' }));
        await typeIn(p, /^Lotdan kq — sətir 1/, '20');
        show('T10 styles', await styles(p));
        await click(p, sw(p));
        show('T11 hint styles (off)', await styles(p));
        await p.keyboard.press('Escape'); await p.waitForTimeout(500);
        show('T12 Escape', { open: await dialog(p).count() });
      }
    }
    if (part === 'sort') {
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      await typeIn(p, /^Miqdar/, '50');
      await click(p, sw(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '20');
      show('S1 Golden on, line 20', await state(p));
      const opts = await dialog(p).getByRole('combobox', { name: /^Məhsul & sort/ }).evaluate(() => [...document.querySelectorAll('[role="option"]')].map((o) => o.innerText));
      show('S1b product options visible', opts);
      await pickCombo(p, /^Məhsul & sort/, 'Fuji', /^Fuji/).catch(async () => pickCombo(p, /^Məhsul & sort/, 'Gala', /^Gala/));
      show('S2 then another sort', await state(p));
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      show('S3 back to Golden', await state(p));
    }
    if (part === 'forced') {
      await pickCombo(p, /^Məhsul & sort/, 'Aport', /Aport — Alma · alış lotu/);
      show('F0 picked', await state(p));
      await typeIn(p, /^Miqdar/, '30');
      show('F1 qty 30', await state(p));
      await typeIn(p, /^Miqdar/, '80');
      show('F2 qty 80', await state(p));
      await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
      show('F3 × the only line', await state(p));
      await click(p, dialog(p).getByRole('button', { name: 'Lot sətri' }));
      show('F3b «Lot sətri» after ×', await state(p));
      await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption('lot-buy'); await p.waitForTimeout(700);
      await typeIn(p, /^Lotdan kq — sətir 1/, '20');
      show('F4 line 20 of 80', await state(p));
      await click(p, dialog(p).getByRole('button', { name: 'Lot sətri' }));
      await dialog(p).getByRole('combobox', { name: 'Lot — sətir 2' }).selectOption('lot-buy'); await p.waitForTimeout(700);
      show('F5 same lot twice', await state(p));
      show('F6 styles', await styles(p));
    }
    if (part === 'forcedsave') {
      await pickCombo(p, /^Məhsul & sort/, 'Aport', /Aport — Alma · alış lotu/);
      await typeIn(p, /^Miqdar/, '20');
      await typeIn(p, /^Qiymət/, '2');
      await pickCombo(p, /^Müştəri/, 'Bakı', /Bakı/);
      if (await dialog(p).getByRole('combobox', { name: /^Qəbul edən/ }).count()) await pickCombo(p, /^Qəbul edən/, 'Elşən', /Elşən/);
      show('FS1 before save', await state(p));
      await p.evaluate(() => { window.__posts = []; const o = window.fetch; window.fetch = async (i, init) => { if ((init?.method ?? 'GET') === 'POST' && /finance\/sales$/.test(String(i.url ?? i))) window.__posts.push(init.body); return o(i, init); }; });
      await dialog(p).getByRole('button', { name: 'Gəliri qeyd et' }).click();
      await p.waitForTimeout(1500);
      show('FS2 post', { posts: await p.evaluate(() => window.__posts), open: await dialog(p).count() });
      await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
      await dialog(p).waitFor();
      await pickCombo(p, /^Məhsul & sort/, 'Aport', /Aport — Alma · alış lotu/);
      show('FS3 next sale', await state(p));
    }
    if (part === 'choice') {
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      show('C0 picked', await state(p));
      await typeIn(p, /^Miqdar/, '150');
      await click(p, dialog(p).getByRole('button', { name: 'Lotdan', exact: true }));
      show('C1 Lotdan, qty 150', await state(p));
      show('C1b options', await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).evaluate((s) => [...s.options].map((o) => o.text)));
      await click(p, dialog(p).getByRole('button', { name: 'Öz yığımı', exact: true }));
      show('C2 Öz yığımı', await state(p));
      await click(p, dialog(p).getByRole('button', { name: 'Lotdan', exact: true }));
      await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
      show('C3 Lotdan then × the line', await state(p));
      show('C4 styles', await styles(p));
    }
    if (part === 'nolot') {
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      await typeIn(p, /^Miqdar/, '50');
      await click(p, sw(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '50');
      await click(p, dialog(p).getByRole('button', { name: 'Lot sətri' }));
      await typeIn(p, /^Lotdan kq — sətir 2/, '10');
      show('N1 second line no lot, kq 10', await state(p));
      await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption(''); await p.waitForTimeout(700);
      show('N2 first line lot cleared', await state(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '0');
      await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption({ index: 1 }); await p.waitForTimeout(700);
      show('N3 first line kq 0 then lot picked (refill?)', await state(p));
    }
    if (part === 'save') {
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      await typeIn(p, /^Miqdar/, '10');
      await typeIn(p, /^Qiymət/, '2');
      await click(p, sw(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '2.5');
      await pickCombo(p, /^Müştəri/, 'Bakı', /Bakı/);
      if (await dialog(p).getByRole('combobox', { name: /^Qəbul edən/ }).count()) await pickCombo(p, /^Qəbul edən/, 'Elşən', /Elşən/);
      const phi = dialog(p).getByRole('textbox', { name: /^Səbəb \(məcburi\)/ });
      if (await phi.count()) await typeIn(p, /^Səbəb \(məcburi\)/, 'analiz 123');
      show('V1 before save', { ...(await state(p)), form: await dialog(p).evaluate((d) => [...d.querySelectorAll('input, select')].map((i) => `${i.getAttribute('aria-label') ?? i.id}=${i.value}`)) });
      await p.evaluate(() => { window.__posts = []; const o = window.fetch; window.fetch = async (i, init) => { if ((init?.method ?? 'GET') === 'POST' && /finance\/(sales|incomes?)\b/.test(String(i.url ?? i))) window.__posts.push(init.body); return o(i, init); }; });
      await dialog(p).getByRole('button', { name: 'Gəliri qeyd et' }).dblclick();
      await p.waitForTimeout(1500);
      show('V2 posts + toast', { posts: await p.evaluate(() => window.__posts), open: await dialog(p).count(), toast: await p.locator('[role="status"], [data-sonner-toast]').allInnerTexts() });
      await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
      await dialog(p).waitFor();
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      await click(p, sw(p));
      show('V3 next sale, Golden on', await state(p));
      await typeIn(p, /^Miqdar/, '400');
      await typeIn(p, /^Lotdan kq — sətir 1/, '298');
      show('V3b line 298 (the shown rest)', await state(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '297.5');
      show('V3c line 297.5', await state(p));
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      if (await dialog(p).count()) { await dialog(p).getByRole('button', { name: /Bağla|İmtina/ }).first().click().catch(() => {}); await p.waitForTimeout(500); }
      const tab = p.getByRole('tab', { name: /Saxlama lotları/ });
      if (await tab.count()) await tab.click();
      else { await p.getByRole('button', { name: /Daha çox/ }).first().click().catch(() => {}); await p.getByText('Saxlama lotları').first().click(); }
      await p.waitForTimeout(1500);
      show('V4 lot list rows', await p.evaluate(() => [...document.querySelectorAll('tr, [role="row"]')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /LT-0/.test(t))));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
