// Fin-B: Maliyyə › Saxlama lotları (storage lots) on the prototype: tab, lot card, close / reopen, new-lot form, roles.
// Map: wiki/prototype/Finance Lots Logic.md (+ Finance Lots Dialogs Logic.md).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-b/lots.mjs proto [width] [list|card|form|roles|all]
// Opens a fresh prototype page per part (each context re-seeds the owner data), never resizes, never confirms alert().
import { chromium, protoNav, st, btnInfo } from '../a3-pl/gate/h.mjs';
import { PROTO_URL } from '../proto.mjs';
import { readFileSync } from 'node:fs';

const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

function ownerStorage() {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
}
/** openProto with a chosen login e-mail (the prototype checks no password). */
async function openAs(email = 'sahib@agroshefa.az') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, ownerStorage());
  const p = await context.newPage();
  p.on('dialog', (d) => { console.log('DIALOG (dismissed):', d.message()); d.dismiss(); });
  await p.goto(PROTO_URL);
  if (email !== 'sahib@agroshefa.az') {
    const em = p.locator('input:not([type="password"])').first();
    await em.fill(email);
  }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
async function goLots(p) {
  await protoNav(p, width, 'Maliyyə');
  // Sub-tabs are divs (P:1435), not buttons.
  await p.getByText('Daha çox ▾', { exact: true }).click();
  await p.waitForTimeout(300);
  await p.getByText('Saxlama lotları', { exact: true }).last().click();
  await p.waitForTimeout(700);
}
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.getClientRects().length && getComputedStyle(e).position === 'fixed' && e.children.length < 4 && e.innerText.trim() && e.innerText.length < 220 && !/rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor)).map((e) => e.innerText.trim()));
/** The top modal card (z-index highest fixed overlay). */
const modal = (p) => p.evaluate(() => {
  const ovs = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0.42\)/.test(getComputedStyle(e).backgroundColor) && e.getClientRects().length);
  const ov = ovs.sort((a, b) => (+getComputedStyle(b).zIndex) - (+getComputedStyle(a).zIndex))[0];
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const c = getComputedStyle(card);
  const vis = (e) => e.offsetParent !== null;
  return {
    z: getComputedStyle(ov).zIndex, box: `${Math.round(r.width)}x${Math.round(r.height)}`, maxH: c.maxHeight, pad: c.padding, radius: c.borderRadius,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...card.querySelectorAll('input, textarea, select')].filter(vis).map((i) => `${i.tagName.toLowerCase()}:${i.type || ''}=${i.value}|${i.placeholder || ''}|min=${i.min || ''}`),
    buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim() || b.title} | ${s.backgroundColor} ${s.color} ${s.cursor} ${s.fontSize}/${s.fontWeight}`; }),
  };
});
const modalOpen = async (p) => Boolean(await modal(p));

try {
  if (part === 'list' || part === 'all') {
    const p = await openAs();
    await goLots(p);
    show('L1 title', await p.evaluate(() => [...document.querySelectorAll('h1, h2')].filter((e) => e.offsetParent).map((e) => e.parentElement.innerText.split('\n').slice(0, 2))));
    show('L1 header buttons', await p.evaluate(() => [...document.querySelectorAll('header button, .agri-btn')].filter((e) => e.offsetParent).map((b) => b.innerText.trim()).filter(Boolean)));
    const bar = p.locator('input[placeholder="axtar: LT-№, məhsul, sort, yer…"]');
    show('L2 search', await st(bar, ['fontSize', 'borderRadius', 'padding']));
    show('L2 chips', await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => ['Hamısı', 'Açıq', 'Yekun'].includes(b.innerText.trim()) && b.offsetParent).map((b) => { const c = getComputedStyle(b); return [b.innerText.trim(), c.backgroundColor, c.color, c.borderTopColor, c.fontSize, c.fontWeight, c.borderRadius, c.padding]; })));
    const tableTxt = async () => p.evaluate(() => { const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /LT-№/i.test(x.innerText)); if (!t) return null; const r = t.getBoundingClientRect(); const sc = t.parentElement; return { w: Math.round(r.width), scroll: [sc.scrollWidth, sc.clientWidth], head: [...t.querySelectorAll('th')].map((h) => h.innerText.trim()), rows: [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => td.innerText.trim()).join(' | ')) }; });
    const count = () => p.evaluate(() => [...document.querySelectorAll('span.tnum')].filter((e) => e.offsetParent && / lot · /.test(e.innerText)).map((e) => e.innerText));
    const empty = () => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.getClientRects().length && /lot yoxdur/.test(e.innerText) && ![...e.children].some((c) => /lot yoxdur/.test(c.innerText))).map((e) => { const c = getComputedStyle(e); return [e.innerText, c.backgroundColor, c.color, c.fontSize, c.padding, c.borderRadius]; }));
    const ages = () => p.evaluate(() => [...document.querySelectorAll('tbody tr')].filter((x) => x.offsetParent && /LT-0/.test(x.innerText)).map((tr) => { const a = tr.children[8].firstElementChild; const s2 = tr.children[9].firstElementChild; const ca = getComputedStyle(a), cs = getComputedStyle(s2); return [tr.children[0].innerText.split(/\s/)[0], a.innerText, ca.color, ca.fontSize, ca.fontWeight, s2.innerText, cs.backgroundColor, cs.color, cs.padding, cs.borderRadius, cs.fontSize]; }));
    show('L3 count', await count());
    show('L3 table', await tableTxt());
    show('L3 note', await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && /^Lot = SATIŞSIZ/.test(e.innerText)).map((e) => e.innerText)));
    show('L3 row styles', await p.evaluate(() => { const tr = [...document.querySelectorAll('tbody tr')].find((x) => x.offsetParent && /LT-0/.test(x.innerText)); if (!tr) return null; return [...tr.querySelectorAll('td > span, td span span, td')].slice(0, 14).map((e) => { const c = getComputedStyle(e); return [e.tagName, e.innerText.trim().slice(0, 18), c.color, c.backgroundColor, c.fontSize, c.fontWeight]; }); }));
    show('L3b body excerpt', await p.evaluate(() => document.querySelector('.agri-view')?.innerText.slice(0, 300)));
    for (const chip of ['Açıq', 'Yekun', 'Yekun']) {
      await p.getByRole('button', { name: chip, exact: true }).click();
      await p.waitForTimeout(300);
      show(`L4 chip ${chip}`, { count: await count(), rows: (await tableTxt())?.rows.length ?? 0, empty: await empty() });
    }
    for (const q of ['fuji', 'SOYUDUCU', 'kənar', 'zzz', '']) {
      await bar.fill(q);
      await p.waitForTimeout(300);
      show(`L5 search «${q}»`, { rows: (await tableTxt())?.rows.map((r) => r.split(' | ')[0]) ?? [], empty: await empty() });
    }
    // Bütün bağlar
    await p.locator('button').filter({ hasText: /Quba Bağı/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click().catch(() => {});
    await p.waitForTimeout(800);
    show('L6 all farms count', await count());
    show('L6 all farms rows', (await tableTxt())?.rows);
    show('L6 age / status styles', await ages());
    await p.context().close();
  }

  if (part === 'card' || part === 'all') {
    const p = await openAs();
    await goLots(p);
    for (const id of ['LT-001', 'LT-008', 'LT-007']) {
      await p.locator('tbody tr', { hasText: id }).first().click();
      await p.waitForTimeout(500);
      show(`C1 card ${id}`, await modal(p));
      if (id === 'LT-001') {
        await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        show('C2 after Escape open', await modalOpen(p));
        await p.mouse.click(5, 450); await p.waitForTimeout(300);
        show('C2 after outside click open', await modalOpen(p));
        // Close dialog
        await p.getByRole('button', { name: 'Yekunlaşdır', exact: true }).first().click();
        await p.waitForTimeout(400);
        show('C3 close dialog', await modal(p));
        await p.getByRole('button', { name: 'İmtina', exact: true }).last().click();
        await p.waitForTimeout(300);
        show('C3 after İmtina, card open', (await modal(p))?.text?.[0]);
        await p.getByRole('button', { name: 'Yekunlaşdır', exact: true }).first().click();
        await p.waitForTimeout(300);
        await p.getByRole('button', { name: 'Yekunlaşdır', exact: true }).last().click();
        await p.waitForTimeout(700);
        show('C4 toasts after close', await toasts(p));
        show('C4 card after close', await modal(p));
        // Reopen
        await p.getByRole('button', { name: /Yenidən aç \(səbəblə\)/ }).click();
        await p.waitForTimeout(400);
        show('C5 reopen dialog', await modal(p));
        const rin = p.locator('input[placeholder="məs. gecikən nəqliyyat fakturası bağlanacaq"]');
        for (const v of ['ab', '   ab ', 'abc']) {
          await rin.fill(v); await p.waitForTimeout(250);
          show(`C6 reason «${v}»`, (await modal(p))?.buttons);
        }
        await p.getByRole('button', { name: 'Yenidən aç', exact: true }).click();
        await p.waitForTimeout(700);
        show('C7 toasts after reopen', await toasts(p));
        show('C7 card after reopen', (await modal(p))?.text);
        // + Xərc əlavə et → expense drawer
        await p.getByRole('button', { name: '+ Xərc əlavə et' }).click();
        await p.waitForTimeout(700);
        show('C8 drawer lot block', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Lota bağlı xərc/.test(e.innerText)).map((e) => e.parentElement.innerText.split('\n').filter(Boolean)).slice(-1)));
        show('C8 drawer cat/amount', await p.evaluate(() => [...document.querySelectorAll('select, input')].filter((e) => e.offsetParent).slice(0, 12).map((e) => `${e.tagName}:${e.value}`)));
        await p.goto(PROTO_URL); await p.waitForTimeout(1200);
        await p.getByRole('button', { name: 'Daxil ol' }).click().catch(() => {}); await p.waitForTimeout(1200);
        await goLots(p);
        continue;
      }
      await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
      await p.waitForTimeout(300);
    }
    await p.context().close();
  }

  if (part === 'form' || part === 'all') {
    const p = await openAs();
    await goLots(p);
    const hdr = p.getByRole('button', { name: 'Yeni lot' });
    show('F0 header button', await st(hdr, ['backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding']));
    await hdr.click();
    await p.waitForTimeout(500);
    const m0 = await modal(p);
    show('F1 form default', m0);
    show('F1 product options', await p.evaluate(() => [...document.querySelectorAll('select')].filter((e) => e.offsetParent).map((s) => [...s.options].map((o) => o.text))));
    const ddItems = () => p.evaluate(() => [...document.querySelectorAll('[data-selbox] div')].filter((e) => getComputedStyle(e).position === 'absolute' && e.innerText.trim()).map((box) => box.innerText.split(String.fromCharCode(10)).map((t) => t.trim()).filter(Boolean)).flat());
    const blur = async () => { await p.getByText('Yeni saxlama lotu', { exact: true }).click(); await p.waitForTimeout(250); };
    const saveInfo = async () => (await modal(p))?.buttons.filter((b) => /Lotu yarat/.test(b));
    show('F2 save empty', await saveInfo());
    const sel = (i) => p.locator('select').filter({ has: p.locator('option', { hasText: '— məhsul seç' }) }).first();
    await sel().selectOption('Alma'); await p.waitForTimeout(300);
    const sortIn = p.locator('input[placeholder="sort axtar…"]').first();
    await sortIn.click(); await p.waitForTimeout(300);
    show('F3 sort items', await ddItems());
    await p.locator('[data-selbox] div div', { hasText: /^Golden$/ }).first().click(); await p.waitForTimeout(300);
    const qty = p.locator('input[placeholder="kq *"]').first();
    for (const v of ['', '0', '-5', '2.5', '1500', '999999']) {
      await qty.fill(v); await p.waitForTimeout(300);
      const m = await modal(p);
      show(`F4 qty «${v}»`, { stock: m.text.filter((t) => /sərbəst|YIĞIM FAKTI|Cəmi:|yığılan miqdardan/.test(t)), save: m.buttons.filter((b) => /Lotu yarat/.test(b)) });
    }
    const reason = p.locator('textarea[placeholder="səbəb (ən azı 5 hərf)"]');
    if (await reason.count()) {
      for (const v of ['abcd', 'abcde']) { await reason.fill(v); await p.waitForTimeout(250); show(`F5 overReason «${v}»`, await saveInfo()); }
    }
    await qty.fill('10'); await p.waitForTimeout(250);
    const date = p.locator('input.lot-date-inp');
    for (const v of ['2099-01-01', '2026-09-01', '']) {
      await date.fill(v); await p.waitForTimeout(300);
      const m = await modal(p);
      show(`F6 date «${v}»`, { warn: m.text.filter((t) => /Gələcək|30 gündən/.test(t)), save: m.buttons.filter((b) => /Lotu yarat/.test(b)) });
    }
    await date.fill(new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)); await p.waitForTimeout(250);
    // other farms: free stock line texts
    for (const farm of ['uf1786880248260', 'f2']) {
      await p.locator('select').first().selectOption(farm); await p.waitForTimeout(300);
      const opts = await p.evaluate(() => [...document.querySelectorAll('select')][1] && [...[...document.querySelectorAll('select')].filter((e) => e.getClientRects().length)[1].options].map((o) => o.value));
      if (opts && opts[1]) await sel().selectOption(opts[1]); await p.waitForTimeout(250);
      await p.locator('input[placeholder="sort axtar…"]').first().click(); await p.waitForTimeout(250);
      const items = await ddItems();
      show(`F6b farm ${farm} products / sorts`, { opts, items });
      if (items && items[0] && items[0] !== 'Tapılmadı.') await p.locator('[data-selbox] div', { hasText: new RegExp('^' + items[0] + '$') }).last().click();
      await p.waitForTimeout(250);
      await p.locator('input[placeholder="kq *"]').first().fill('10'); await p.waitForTimeout(250);
      const mm = await modal(p);
      show(`F6b farm ${farm} stock`, mm.text.filter((t) => /sərbəst|YIĞIM FAKTI|yığılan miqdardan/.test(t)));
    }
    await p.locator('select').first().selectOption('f1'); await p.waitForTimeout(300);
    await sel().selectOption('Alma'); await p.waitForTimeout(250);
    await p.locator('input[placeholder="sort axtar…"]').first().click(); await p.waitForTimeout(250);
    await p.locator('[data-selbox] div div', { hasText: /^Golden$/ }).first().click(); await p.waitForTimeout(250);
    await p.locator('input[placeholder="kq *"]').first().fill('10'); await p.waitForTimeout(250);
    // duplicate sort line
    await p.getByRole('button', { name: 'Sort sətri' }).click(); await p.waitForTimeout(300);
    const sortIn2 = p.locator('input[placeholder="sort axtar…"]').nth(1);
    await sortIn2.click(); await p.waitForTimeout(250);
    await p.locator('[data-selbox] div div', { hasText: /^Golden$/ }).first().click(); await p.waitForTimeout(250);
    await p.locator('input[placeholder="kq *"]').nth(1).fill('5'); await p.waitForTimeout(250);
    let m = await modal(p);
    show('F7 duplicate', { warn: m.text.filter((t) => /təkrarlanır|Cəmi/.test(t)), save: m.buttons.filter((b) => /Lotu yarat|Sətri sil|×/.test(b)) });
    await p.locator('button[title="Sətri sil"]').last().click(); await p.waitForTimeout(250);
    // warn days
    const warn = p.locator('input[type="number"][min="1"]').last();
    for (const v of ['0', '', '-3', '2.6']) { await warn.fill(v); await p.waitForTimeout(250); show(`F8 warnDays «${v}»`, await saveInfo()); }
    await warn.fill('90');
    // place kənar
    await p.getByRole('button', { name: 'Kənar tərəfdə' }).click(); await p.waitForTimeout(250);
    m = await modal(p);
    show('F9 kənar', { inputs: m.inputs.filter((i) => /Soyuducu/.test(i)), save: m.buttons.filter((b) => /Lotu yarat|Öz yerimizdə|Kənar/.test(b)) });
    const party = p.locator('input[placeholder="məs. Quba Soyuducu MMC"]');
    for (const v of ['A', 'AB']) { await party.fill(v); await p.waitForTimeout(250); show(`F9 party «${v}»`, await saveInfo()); }
    await p.getByRole('button', { name: 'Öz yerimizdə' }).click(); await p.waitForTimeout(250);
    // Alış source
    await p.getByRole('button', { name: 'Alış (ticarət malı)' }).click(); await p.waitForTimeout(400);
    m = await modal(p);
    show('F10 alış form', m);
    show('F10 alış product options', await p.evaluate(() => [...document.querySelectorAll('select')].filter((e) => e.offsetParent).map((s) => [...s.options].map((o) => o.text).slice(0, 30))));
    await sel().selectOption('Alma'); await p.waitForTimeout(300);
    await p.locator('input[placeholder="sort axtar…"]').first().click(); await p.waitForTimeout(250);
    show('F11 alış sort items', await ddItems());
    await p.locator('[data-selbox] div div', { hasText: /^Golden$/ }).first().click(); await p.waitForTimeout(250);
    await p.locator('input[placeholder="kq *"]').first().fill('100');
    const price = p.locator('input[placeholder="₼/kq *"]').first();
    for (const v of ['0', '1.25', '999999']) { await price.fill(v); await p.waitForTimeout(300); m = await modal(p); show(`F12 price «${v}»`, { sum: m.text.filter((t) => /Alış cəmi|Kassada/.test(t)), save: m.buttons.filter((b) => /Lotu yarat/.test(b)) }); }
    await p.locator('select').filter({ has: p.locator('option', { hasText: 'Nisyə' }) }).first().selectOption('Nisyə'); await p.waitForTimeout(300);
    m = await modal(p);
    show('F13 nisyə', { text: m.text.filter((t) => /Alış cəmi|Gözlənilən|Ödəyən|Kassada/.test(t)), inputs: m.inputs });
    // pickers
    await p.locator('input[placeholder="təchizatçı axtar…"]').click(); await p.waitForTimeout(250);
    show('F14 supplier picker', await ddItems());
    await blur();
    await p.locator('input[placeholder="işçi axtar…"]').first().click(); await p.waitForTimeout(250);
    show('F15 tapşıran picker', await ddItems());
    await blur();
    await p.locator('input[placeholder="işçi axtar…"]').first().fill('zzq'); await p.waitForTimeout(250);
    show('F15b tapşıran typed zzq', await ddItems());
    await blur();
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    show('F16 after Escape open', await modalOpen(p));
    await p.mouse.click(5, 450); await p.waitForTimeout(250);
    show('F16 after outside click open', await modalOpen(p));
    await p.getByRole('button', { name: 'İmtina', exact: true }).click(); await p.waitForTimeout(300);
    show('F17 after İmtina open', await modalOpen(p));
    // A valid own-harvest save
    await hdr.click(); await p.waitForTimeout(400);
    show('F18 reopened form keeps nothing', (await modal(p))?.inputs);
    await sel().selectOption('Alma'); await p.waitForTimeout(250);
    await p.locator('input[placeholder="sort axtar…"]').first().click(); await p.waitForTimeout(250);
    await p.locator('[data-selbox] div div', { hasText: /^Golden$/ }).first().click(); await p.waitForTimeout(250);
    await p.locator('input[placeholder="kq *"]').first().fill('3');
    await p.waitForTimeout(250);
    await p.locator('textarea[placeholder="səbəb (ən azı 5 hərf)"]').fill('test qalıq').catch(() => {}); await p.waitForTimeout(250);
    await p.getByRole('button', { name: 'Lotu yarat' }).click(); await p.waitForTimeout(700);
    show('F19 toasts', await toasts(p));
    show('F19 card after save', (await modal(p))?.text);
    await p.context().close();
  }

  if (part === 'roles' || part === 'all') {
    for (const [role, email] of [['Mühasib', 'qa-muhasib@qa.az'], ['Baxış', 'qa-baxis@qa.az'], ['Aqronom', 'qa-aqronom@qa.az'], ['Operator', 'qa-operator@qa.az']]) {
      const p = await openAs(email);
      const navs = await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((e) => e.innerText.trim()));
      show(`R ${role} nav has Maliyyə`, navs.some((n) => /Maliyyə/.test(n)));
      if (!navs.some((n) => /Maliyyə/.test(n))) { await p.context().close(); continue; }
      await goLots(p);
      show(`R ${role} header`, await p.evaluate(() => [...document.querySelectorAll('.agri-btn, button')].filter((e) => e.offsetParent && /Yeni lot|İxrac/.test(e.innerText)).map((b) => b.innerText.trim())));
      show(`R ${role} banner`, await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && /rolunuz yalnız baxışdır/.test(e.innerText)).map((e) => e.innerText)));
      show(`R ${role} farm / rows`, await p.evaluate(() => [document.querySelector('header')?.innerText.split(String.fromCharCode(10)).slice(0, 3), [...document.querySelectorAll('tbody tr')].filter((x) => x.getClientRects().length && /LT-/.test(x.innerText)).map((x) => x.innerText.split(String.fromCharCode(9))[0])]));
      const row = p.locator('tbody tr', { hasText: 'LT-' }).first();
      if (await row.count()) { await row.click(); await p.waitForTimeout(400); show(`R ${role} card buttons`, (await modal(p))?.buttons); }
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
