// S3 B8a gate round 2, app side (dev server 5173, MSW): re-checks the round 1 fixes of the sale lot block «Lotdan götür»
// and every control that reads the changed data (lot options and order, stock line, switch on / off, lot-only lines,
// record detail, lot list remainders). A page load resets the mock DB, so purchase lots are pushed into the page's own
// mock DB (createdAt now: a new lot is the newest, as `userLots:[rec, ...]` P:12385) before the drawer opens.
// Parts: toggle, order, forced, choice, nolot, decimals, save, detail, sort, styles.
// Usage: node scripts/parity/s3-b8/gate-r2-app.mjs [width] [part]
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
      switch: d.querySelector('[role="switch"]')?.getAttribute('aria-checked') ?? null,
      save: save ? (save.disabled ? 'disabled' : 'enabled') : null,
    };
  });
const options = (p, n = 1) => dialog(p).getByRole('combobox', { name: `Lot — sətir ${n}` }).evaluate((s) => [...s.options].map((o) => o.text));
async function pickCombo(p, name, query, option) {
  const box = dialog(p).getByRole('combobox', { name });
  await box.fill('');
  await box.type(query);
  await p.getByRole('option', { name: option }).first().click();
  await p.waitForTimeout(700);
}
const typeIn = async (p, name, v) => { const i = dialog(p).getByRole('textbox', { name }); await i.fill(v); await p.waitForTimeout(700); };
const phiFill = async (p) => { const phi = dialog(p).getByRole('textbox', { name: /^Səbəb \(məcburi\)/ }); if (await phi.count()) await typeIn(p, /^Səbəb \(məcburi\)/, 'analiz 123'); };
// Client-side navigation only: a page load would reset the mock DB.
const go = async (p, path) => { await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path); await p.waitForTimeout(1500); };
const sw = (p) => dialog(p).getByRole('switch');
const click = async (p, loc) => { await loc.click(); await p.waitForTimeout(700); };
const pushLot = (p, variety, id = 'lot-buy', docNo = 'LT-009', gram = 50_000) =>
  p.evaluate(async ({ variety, id, docNo, gram }) => {
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
    const { db } = await import(url);
    const own = db.storageLots[0];
    db.storageLots.push({ ...structuredClone(own), id, docNo, businessDate: '2026-10-20', createdAt: new Date().toISOString(), isPurchase: true, location: { kind: 'OWN' }, lines: [{ varietyName: variety, quantityGram: gram, unitPrice: 50 }] });
  }, { variety, id, docNo, gram });
// MSW answers in the service worker, so the bodies are read from the page's own worker events.
const record = (p) =>
  p.evaluate(async () => {
    window.__posts = [];
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/browser\.ts/.test(n));
    const { worker } = await import(url);
    worker.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && /finance\/sales/.test(request.url)) window.__posts.push(`${request.url.replace(/.*finance/, '')} ${await request.clone().text()}`);
    });
  });
const posts = (p) => p.evaluate(async () => { await new Promise((r) => setTimeout(r, 50)); return window.__posts.splice(0); });
const styles = (p) =>
  dialog(p).evaluate((d) => {
    const r = (e) => { const q = e.getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`; };
    const cs = (e, k) => k.map((x) => getComputedStyle(e)[x]).join(' ');
    const s = [...d.querySelectorAll('select')].find((x) => /^Lot — sətir 1/.test(x.getAttribute('aria-label') ?? ''));
    // The lot box: the nearest ancestor with the prototype's #fafbfc.
    const boxOf = (e) => { while (e && getComputedStyle(e).backgroundColor !== 'rgb(250, 251, 252)') e = e.parentElement; return e; };
    const out = { docW: document.documentElement.scrollWidth, dialogW: Math.round(d.getBoundingClientRect().width) };
    if (s) out.row = [...s.parentElement.children].map((c) => `${c.tagName} ${r(c)} ${cs(c, ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'borderTopColor', 'borderTopWidth', 'backgroundColor', 'lineHeight'])}${c.querySelector('svg') ? ` svg ${Math.round(c.querySelector('svg').getBoundingClientRect().width)}` : ''}`);
    if (s) out.box = `${r(s.closest('div.rounded-\\[10px\\]') ?? s.parentElement.parentElement.parentElement)} ${cs(s.closest('div.rounded-\\[10px\\]') ?? s.parentElement.parentElement.parentElement, ['padding', 'backgroundColor', 'borderTopColor', 'borderRadius'])}`;
    const add = [...d.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Lot sətri');
    if (add) out.add = `${r(add)} ${cs(add, ['fontSize', 'fontWeight', 'color', 'padding', 'borderRadius', 'borderTopColor', 'gap'])} svg=${add.querySelector('svg') ? Math.round(add.querySelector('svg').getBoundingClientRect().width) : 0}`;
    const notes = [...d.querySelectorAll('p')].filter((x) => /ÇOXDUR|Bölgü|bütün miqdar|bu qədər qalıq/.test(x.innerText));
    out.notes = notes.map((n) => `${n.innerText.slice(0, 30)}… ${cs(n, ['fontSize', 'fontWeight', 'color', 'marginTop'])}`);
    const swt = [...d.querySelectorAll('span')].find((x) => x.innerText.startsWith('Lotdan götür (saxlama'));
    if (swt) out.swText = `${r(swt)} ${cs(swt, ['fontSize', 'fontWeight', 'color', 'lineHeight'])}`;
    const hint = [...d.querySelectorAll('p')].find((x) => x.innerText.startsWith('Bu sortdan'));
    if (hint) out.hint = `${r(hint.parentElement)} ${cs(hint.parentElement, ['padding', 'gap', 'backgroundColor', 'borderTopColor', 'borderRadius'])} text ${cs(hint, ['fontSize', 'color', 'lineHeight'])} icon ${hint.parentElement.querySelector('svg') ? r(hint.parentElement.querySelector('svg')) : '-'}`;
    const own = [...d.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Öz yığımı');
    if (own) { const box = own.parentElement.parentElement; out.choice = `${r(box)} ${cs(box, ['padding', 'gap', 'backgroundColor', 'borderTopColor', 'borderRadius'])} row gap ${getComputedStyle(own.parentElement).gap} btn ${r(own)} ${cs(own, ['fontSize'])} text ${cs(box.children[0], ['fontSize', 'color', 'lineHeight'])}`; }
    const forced = [...d.querySelectorAll('p')].find((x) => /bu bağda əkilmir — satış/.test(x.innerText));
    if (forced) { const box = forced.parentElement.parentElement; out.forced = `${r(forced.parentElement)} box ${r(box)} ${cs(box, ['backgroundColor', 'borderTopColor', 'padding', 'borderRadius'])} text ${cs(forced, ['fontSize', 'fontWeight', 'color', 'lineHeight'])} icon ${cs(forced.parentElement.querySelector('svg'), ['color', 'width', 'height'])} gap ${getComputedStyle(forced.parentElement).gap}`; }
    const yOf = (e) => (e ? Math.round(e.getBoundingClientRect().y) : null);
    const phiIn = [...d.querySelectorAll('input')].find((i) => /^Səbəb \(məcburi\)/.test(i.getAttribute('aria-label') ?? ''));
    out.order = { hint: yOf(hint?.parentElement), phi: yOf(phiIn?.parentElement), choice: yOf(own?.parentElement.parentElement), lotBox: yOf(boxOf(swt ?? forced ?? s)) };
    const sws = d.querySelector('[role="switch"]');
    if (sws) out.switch = `${r(sws)} ${cs(sws, ['backgroundColor'])}`;
    return out;
  });

try {
  const p = await login(browser, { width, path: '/finance' });
  if (part === 'forced') await pushLot(p, 'Aport');
  if (part === 'choice' || part === 'order') await pushLot(p, 'Golden');
  await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await dialog(p).waitFor();
  await record(p);
  if (part === 'toggle') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    show('A0 Golden, off', await state(p));
    await click(p, sw(p));
    show('A1 on, no sale qty (kq empty expected)', await state(p));
    await click(p, sw(p));
    await typeIn(p, /^Miqdar/, '50');
    await click(p, sw(p));
    show('A2 off, qty 50, on again (kept empty line, as P:15589 `_giLK.length ? _giLK`)', await state(p));
    await dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }).click(); await p.waitForTimeout(700);
    await click(p, sw(p)); await click(p, sw(p));
    show('A3 × the line, off, on (fresh line, qty 50)', await state(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '20');
    await posts(p);
    await click(p, sw(p));
    show('T2 line 20, switch off', await state(p));
    show('T2b preview bodies while off', (await posts(p)).map((x) => x.replace(/"clientUuid":"[^"]+",?/, '')));
    await click(p, sw(p));
    show('T3 on again (20 kept)', await state(p));
    show('T3b preview bodies on', (await posts(p)).map((x) => x.replace(/"clientUuid":"[^"]+",?/, '')));
    await typeIn(p, /^Miqdar/, '400');
    await typeIn(p, /^Lotdan kq — sətir 1/, '20');
    show('T4 qty 400, lot 20 (stock line with lots)', await state(p));
    await click(p, sw(p));
    show('T5 qty 400, off (stock line without lots)', await state(p));
    await posts(p);
    await typeIn(p, /^Miqdar/, '401');
    show('T6 off with kept lines, qty 401: preview bodies', (await posts(p)).map((x) => x.replace(/"clientUuid":"[^"]+",?/, '')));
    await click(p, sw(p));
    show('T7 on again: preview bodies', (await posts(p)).map((x) => x.replace(/"clientUuid":"[^"]+",?/, '')));
  }
  if (part === 'offsave') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '10');
    await typeIn(p, /^Qiymət/, '2');
    await click(p, sw(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '5');
    await click(p, sw(p));
    await pickCombo(p, /^Müştəri/, 'Bakı', /Bakı/);
    if (await dialog(p).getByRole('combobox', { name: /^Qəbul edən/ }).count()) await pickCombo(p, /^Qəbul edən/, 'Elşən', /Elşən/);
    await phiFill(p);
    show('W1 off with a kept 5 kq line, before save', await state(p));
    await posts(p);
    await dialog(p).getByRole('button', { name: 'Gəliri qeyd et' }).click();
    await p.waitForTimeout(1500);
    show('W2 POST', (await posts(p)).filter((x) => !/preview/.test(x)).map((x) => x.replace(/"clientUuid":"[^"]+",?/, '')));
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await dialog(p).waitFor();
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    show('W3 next sale (LT-002 untouched)', await state(p));
  }
  if (part === 'order') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    show('O0 Golden with purchase LT-009 (choice text ids)', await state(p));
    await typeIn(p, /^Miqdar/, '30');
    await click(p, dialog(p).getByRole('button', { name: 'Lotdan', exact: true }));
    show('O1 Lotdan: preselected', await state(p));
    show('O1b options', await options(p));
    await click(p, dialog(p).getByRole('button', { name: 'Lot sətri' }));
    await dialog(p).getByRole('combobox', { name: 'Lot — sətir 2' }).selectOption({ index: 2 }); await p.waitForTimeout(700);
    show('O2 second line, 2nd option picked (refill with what is left = 0 → empty)', await state(p));
  }
  if (part === 'forced') {
    await pickCombo(p, /^Məhsul & sort/, 'Aport', /Aport — Alma · alış lotu/);
    show('F0 picked', await state(p));
    await typeIn(p, /^Miqdar/, '30');
    show('F1 qty 30', await state(p));
    await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
    show('F3 × the only line, qty 30', await state(p));
    await typeIn(p, /^Miqdar/, '80');
    show('F3a qty 80 after ×', await state(p));
    await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
    show('F3b × again at 80', await state(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '20');
    show('F4 line 20 of 80', await state(p));
    await click(p, dialog(p).getByRole('button', { name: 'Lot sətri' }));
    show('F5 second empty line', await state(p));
    await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
    await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
    show('F6 both lines removed', await state(p));
    show('F7 styles', await styles(p));
  }
  if (part === 'choice') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '150');
    await click(p, dialog(p).getByRole('button', { name: 'Lotdan', exact: true }));
    show('C1 Lotdan, qty 150', await state(p));
    await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 1' }));
    show('C3 Lotdan then × the line', await state(p));
    show('C4 styles', await styles(p));
  }
  if (part === 'nolot') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '50');
    await click(p, sw(p));
    await click(p, dialog(p).getByRole('button', { name: 'Lot sətri' }));
    show('N0 second line, no lot, empty kq', await state(p));
    await typeIn(p, /^Lotdan kq — sətir 2/, '10');
    show('N1 second line no lot, kq 10', await state(p));
    await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption(''); await p.waitForTimeout(700);
    show('N2 first line lot cleared', await state(p));
    await click(p, dialog(p).getByRole('button', { name: 'Sətri sil — sətir 2' }));
    await typeIn(p, /^Lotdan kq — sətir 1/, '0');
    await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption({ index: 1 }); await p.waitForTimeout(700);
    show('N3 kq 0 then lot picked (refill to 50)', await state(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, 'abc');
    await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption({ index: 2 }); await p.waitForTimeout(700);
    show('N4 kq abc then other lot (refill)', await state(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '0');
    await dialog(p).getByRole('combobox', { name: 'Lot — sətir 1' }).selectOption(''); await p.waitForTimeout(700);
    show('N5 kq 0 then lot cleared (prototype empties the kq)', await state(p));
  }
  if (part === 'decimals') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '50');
    await click(p, sw(p));
    for (const v of ['2.555', '2,555', '2.5555', '0.0001', '49.999', '50.0001']) {
      await typeIn(p, /^Lotdan kq — sətir 1/, v);
      show(`D line «${v}»`, await state(p));
    }
    await typeIn(p, /^Lotdan kq — sətir 1/, '2.555');
    await posts(p);
    await typeIn(p, /^Lotdan kq — sətir 1/, '2.556');
    show('D2 body for 2.556', (await posts(p)).map((x) => x.match(/"lotTake":\[[^\]]*\]/)?.[0]));
  }
  if (part === 'save' || part === 'detail') {
    const owed = part === 'detail';
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '10');
    await typeIn(p, /^Qiymət/, '2');
    await click(p, sw(p));
    show('V0 on, qty 10 (prefill 10 on LT-002)', await state(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '2.5');
    await pickCombo(p, /^Müştəri/, 'Bakı', /Bakı/);
    if (owed) {
      await click(p, dialog(p).getByRole('button', { name: 'Nisyə (borc)' }));
      await dialog(p).getByLabel(/^Gözlənilən ödəniş tarixi/).fill('2026-12-01'); await p.waitForTimeout(700);
    } else if (await dialog(p).getByRole('combobox', { name: /^Qəbul edən/ }).count()) await pickCombo(p, /^Qəbul edən/, 'Elşən', /Elşən/);
    await phiFill(p);
    show('V1 before save', { ...(await state(p)), form: await dialog(p).evaluate((d) => [...d.querySelectorAll('input, select')].map((i) => `${i.getAttribute('aria-label') ?? i.id}=${i.value}`)) });
    await posts(p);
    await dialog(p).getByRole('button', { name: 'Gəliri qeyd et' }).dblclick();
    await p.waitForTimeout(1500);
    show('V2 POST', { posts: (await posts(p)).filter((x) => !/preview/.test(x)).map((x) => x.replace(/"clientUuid":"[^"]+",?/, '')), open: await dialog(p).count(), toast: await p.locator('[data-sonner-toast]').allInnerTexts() });
    if (!owed) {
      await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
      await dialog(p).waitFor();
      await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
      show('V3a next sale, off (stock line)', await state(p));
      await click(p, sw(p));
      show('V3 next sale, Golden on', await state(p));
      show('V3o options', await options(p));
      await typeIn(p, /^Miqdar/, '600');
      await typeIn(p, /^Lotdan kq — sətir 1/, '497.5');
      show('V4 line 497.5 (the rest)', await state(p));
      await typeIn(p, /^Lotdan kq — sətir 1/, '498');
      show('V5 line 498', await state(p));
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      if (await dialog(p).count()) { await p.getByRole('button', { name: /Bağla|İmtina|Çıx/ }).last().click().catch(() => {}); await p.waitForTimeout(500); }
      await go(p, '/finance?tab=storage-lots');
      await p.waitForTimeout(1500);
      show('V6 lot list rows', await p.evaluate(() => [...document.querySelectorAll('tr, [role="row"]')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /LT-0/.test(t))));
      await p.locator('tr, [role="row"]').filter({ hasText: 'LT-002' }).first().click(); await p.waitForTimeout(1200);
      show('V7 lot card LT-002', await p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); return d ? d.innerText.split('\n').map((x) => x.trim()).filter((x) => /qalıq|Qalıq|satıl|Satıl|kq|Golden/.test(x)).slice(0, 20) : null; }));
    } else {
      await go(p, '/finance?tab=cash');
      await p.getByRole('button', { name: /^Alacaq — kənar/ }).first().click(); await p.waitForTimeout(1500);
      await p.waitForTimeout(1500);
      const eye = p.getByRole('button', { name: /^Bakı.* — detallar$/ });
      show('V3 detail buttons', await p.getByRole('button', { name: / — detallar$/ }).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label'))));
      await eye.first().click(); await p.waitForTimeout(1200);
      const row = p.getByRole('dialog').last().getByRole('button').filter({ hasText: /GS-0/ });
      show('V4 party rows', await row.allInnerTexts());
      await row.last().click(); await p.waitForTimeout(1200);
      show('V5 nisyə detail', await p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].at(-1); return d ? d.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30) : null; }));
    }
  }
  if (part === 'sort') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '50');
    await click(p, sw(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '20');
    show('S1 Golden on, line 20', await state(p));
    await pickCombo(p, /^Məhsul & sort/, 'Gala', /^Gala/).catch(async () => pickCombo(p, /^Məhsul & sort/, 'Fuji', /^Fuji/));
    show('S2 another sort', await state(p));
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    show('S3 back to Golden (cleared, off)', await state(p));
    await click(p, sw(p));
    show('S4 on again (fresh line)', await state(p));
  }
  if (part === 'styles') {
    await pickCombo(p, /^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await typeIn(p, /^Miqdar/, '50');
    show('Y0 hint (off)', await styles(p));
    await click(p, sw(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '999999');
    show('Y1 on, over', await styles(p));
    await typeIn(p, /^Lotdan kq — sətir 1/, '20');
    show('Y2 on, split', await styles(p));
    await p.mouse.move(0, 0);
    await dialog(p).getByRole('button', { name: 'Lot sətri' }).click(); await p.waitForTimeout(700);
    await p.mouse.move(0, 0); await p.waitForTimeout(300);
    show('Y3 two lines, no hover (× and line 2)', await dialog(p).evaluate((d) => [...d.querySelectorAll('button[aria-label^="Sətri sil"]')].map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.backgroundColor} ${c.borderTopColor} ${c.borderRadius} ${c.padding} title=${b.title}`; })));
    const help = await dialog(p).evaluate((d) => { const h = [...d.querySelectorAll('p')].find((x) => x.innerText.startsWith('Satış bir neçə lotdan')); const c = getComputedStyle(h); return `${c.marginTop} ${c.fontSize} ${c.color} ${c.lineHeight}`; });
    show('Y4 help', help);
  }
  await p.context().close();
} finally {
  await browser.close();
}
