// Group RC slice RC1 (registry catalogue frame + «Vahidlər»), app side (MSW mock, `npx vite` on 5173). Counterpart of
// rc1-proto.mjs: the same parts and tags, the same measures (geometry, font, colour, text), app selectors. Parts: nav,
// list, search, sort, detail, add, edit, switch, allfarms, roles, readers (the unit / loss pickers of other screens, read
// only: Q204 is open, they are not rewired). Each part logs in on a fresh context; inside a part only clicks, no goto
// (a reload resets the MSW data). Writes stay in the mock of that page.
// Usage: node scripts/parity/s3-rc/rc1-app.mjs [width=1280] [part=all]
//   (APP_URL overrides http://localhost:5173; outputs saved by the caller as out/rc1-app-{width}-{part}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const STYLE = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'cursor', 'opacity'];
const styleOf = (loc, props = STYLE) =>
  loc.evaluate((e, props) => {
    const c = getComputedStyle(e); const r = e.getBoundingClientRect();
    const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    for (const k of props) o[k] = c[k];
    return o;
  }, props);

/** The list: head, banners, search, «Təmizlə», columns, rows (cells by kind), phone cards. */
const view = (p, nRows = 20) => p.evaluate((nRows) => {
  const main = document.querySelector('main');
  const st = (e, ks) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const k of ks) o[k] = c[k]; return o; };
  const visible = (e) => e && e.getClientRects().length > 0;
  const table = main.querySelector('table');
  const kind = (td) => { const sw = td.querySelector('[role="switch"]'); const b = td.querySelector('button'); if (sw) return `switch[${sw.title}|${getComputedStyle(sw).backgroundColor}|${sw.offsetWidth}x${sw.offsetHeight}]`; if (b && !b.innerText.trim()) { const c = getComputedStyle(b); return `btn[${b.title}|${c.backgroundColor}|${b.offsetWidth}x${b.offsetHeight}]`; } return td.innerText.trim(); };
  const rows = visible(table) ? [...table.querySelectorAll('tbody tr')] : [];
  const search = main.querySelector('input[type="search"]');
  const clear = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Təmizlə');
  const cards = [...main.querySelectorAll('ul[aria-label] > li')].filter(visible);
  return {
    head: [main.querySelector('h1')?.innerText, main.querySelector('h1')?.nextElementSibling?.innerText],
    banners: [...main.querySelectorAll('[role="note"], .callout, div')].filter((d) => /yalnız baxış|Rolunuz|rolunuz/.test(d.innerText) && d.children.length <= 3 && d.innerText.length < 260).map((d) => d.innerText.trim()).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2),
    search: search ? st(search, ['fontSize', 'color', 'borderTopColor', 'borderRadius', 'padding']) : null,
    searchPh: search?.placeholder ?? null,
    clear: clear ? st(clear, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'padding']) : null,
    th: visible(table) ? [...table.querySelectorAll('th')].map((t) => `${t.innerText.trim()}|${getComputedStyle(t.querySelector('button') ?? t).cursor}`) : [],
    thStyle: visible(table) ? st(table.querySelector('th'), ['fontSize', 'fontWeight', 'color', 'textTransform', 'letterSpacing', 'padding', 'backgroundColor']) : null,
    rowCount: rows.length,
    rows: rows.slice(0, nRows).map((r) => ({ op: getComputedStyle(r).opacity, cells: [...r.querySelectorAll('td')].map(kind) })),
    td0: rows[0] ? st(rows[0].querySelector('td button') ?? rows[0].querySelector('td'), ['fontSize', 'fontWeight', 'color', 'cursor']) : null,
    td0pad: rows[0] ? getComputedStyle(rows[0].querySelector('td')).padding : null,
    td1: rows[0] && rows[0].querySelectorAll('td')[1] ? st(rows[0].querySelectorAll('td')[1], ['fontSize', 'fontWeight', 'color', 'padding', 'cursor']) : null,
    cardCount: cards.length,
    cards: cards.slice(0, nRows).map((c) => ({ text: c.innerText.replace(/\n+/g, ' | '), op: getComputedStyle(c).opacity, w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height) })),
    hScroll: document.documentElement.scrollWidth > window.innerWidth,
  };
}, nRows);

/** The open dialog (last): overlay z, card box and styles, texts, fields, buttons. */
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const r = card.getBoundingClientRect(); const cc = getComputedStyle(card);
  return {
    z: getComputedStyle(card.parentElement).zIndex,
    overlay: getComputedStyle(card.parentElement).backgroundColor,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    card: { radius: cc.borderRadius, padding: cc.padding, bg: cc.backgroundColor },
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].map((i) => { const c = getComputedStyle(i); const rr = i.getBoundingClientRect(); return `${i.type || 'textarea'}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}|${c.borderTopColor}|${c.borderRadius}|${c.padding}`; }),
    buttons: [...card.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); const rr = b.getBoundingClientRect(); return `${b.innerText.trim() || b.title || b.getAttribute('aria-label') || '(icon)'}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}/${c.fontWeight}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|disabled=${b.disabled}`; }),
  };
});

/** Every leaf text inside the open dialog with its font and colour. */
const modalTexts = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1);
  if (!card) return null;
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  return [...card.querySelectorAll('*')].filter((e) => own(e) && e.tagName !== 'BUTTON' && e.tagName !== 'OPTION').map((e) => { const c = getComputedStyle(e); return `${[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ')}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.lineHeight}`; });
});

const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const sleepToast = (p) => p.evaluate(() => document.querySelectorAll('[data-toaster] > *').forEach((t) => t.click())).then(() => wait(p, 400));
const dlg = (p) => p.locator('[role="dialog"]').last();
const btnInModal = (p, text) => dlg(p).getByRole('button', { name: text, exact: true });
const header = (p) => p.locator('main').getByRole('button', { name: 'Yeni vahid', exact: true });
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) }).first();
const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ has: p.locator('button span:first-child', { hasText: new RegExp(`^${name}$`) }) }).first();
const closeModal = async (p) => { const b = btnInModal(p, 'Ləğv et'); if (await b.count()) await b.click(); else await dlg(p).getByRole('button', { name: 'Bağla' }).first().click().catch(() => p.keyboard.press('Escape')); await wait(p); };
const xOf = (p) => dlg(p).locator('button').first();

/** Desktop: sidebar sub-item; phone: the «Bölmə» select. */
async function tab(p, segment) {
  if (phone) await p.locator('#registry-section').selectOption(segment);
  else await p.locator('nav a[href="/registry/' + segment + '"]').click();
  await wait(p, 600);
}

async function openUnits(email = 'sahib@shoomla.az') {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  await tab(p, 'units');
  return p;
}

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}

try {
  if (on('nav')) {
    const p = await openApp(browser, '/registry/customers', width, 900);
    await wait(p, 600);
    if (!phone) {
      show('NAV sub-nav', await p.evaluate(() => {
        const nav = document.querySelector('nav');
        const items = [...nav.querySelectorAll('a[href^="/registry/"], p')].filter((d) => d.getClientRects().length);
        return items.map((d) => { const c = getComputedStyle(d); const r = d.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(d); const tr = range.getBoundingClientRect(); return `${d.innerText.trim()}|text ${Math.round(tr.x)},${Math.round(tr.y)} ${Math.round(tr.width)}x${Math.round(tr.height)}|box ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.backgroundColor}|${c.padding}|${c.textTransform}`; });
      }));
      await tab(p, 'units');
      show('NAV units active item', await styleOf(p.locator('nav a[href="/registry/units"]'), ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'padding', 'borderRadius']));
    } else {
      const sel = p.locator('#registry-section');
      show('NAV select', { opts: await sel.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)), box: await styleOf(sel, ['fontSize', 'fontWeight', 'color', 'borderTopColor', 'borderRadius', 'padding', 'minHeight']), label: await styleOf(p.locator('label[for="registry-section"]'), ['fontSize', 'fontWeight', 'color']), row: await styleOf(sel.locator('xpath=..'), ['gap', 'marginBottom']) });
      await sel.selectOption('units'); await wait(p, 600);
      show('NAV select after units', { value: await sel.inputValue(), head: (await view(p, 0)).head, url: p.url() });
    }
    await p.context().close();
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az']) {
      const q = await openApp(browser, '/', width, 900, email);
      await wait(q, 600);
      if (phone) { await q.getByRole('button', { name: /menyu|Menyu|menu/i }).first().click().catch(() => {}); await wait(q, 400); }
      show(`NAV role ${email} Reyestr`, await q.locator('nav a[href="/registry"]').count() > 0);
      await q.context().close();
    }
  }

  if (on('list')) {
    const p = await openUnits();
    show('L units view', await view(p));
    show('L title', await styleOf(p.locator('main h1'), ['fontSize', 'fontWeight', 'color']));
    show('L subtitle', await p.locator('main h1').locator('xpath=following-sibling::p').innerText().catch(() => null));
    const btn = header(p);
    show('L primary', { text: await btn.innerText(), ...(await styleOf(btn, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderRadius', 'padding'])) });
    show('L header buttons', await p.locator('main button').evaluateAll((a) => a.filter((b) => b.getBoundingClientRect().y < 200 && b.offsetParent).map((b) => b.innerText.trim())));
    if (!phone) {
      const sw = rowByName(p, 'test').getByRole('switch');
      show('L switch', { title: await sw.getAttribute('title'), ...(await styleOf(sw, ['backgroundColor', 'borderRadius', 'cursor'])), knob: await sw.evaluate((b) => { const k = b.firstElementChild; const c = getComputedStyle(k); const kr = k.getBoundingClientRect(); return [k.offsetWidth, k.offsetHeight, `${Math.round(kr.x - b.getBoundingClientRect().x)}px`, c.backgroundColor, c.boxShadow]; }) });
      const pen = rowByName(p, 'test').locator('button[title="Redaktə et"]');
      show('L pencil', { title: await pen.getAttribute('title'), ...(await styleOf(pen, ['borderTopColor', 'borderRadius', 'backgroundColor', 'cursor'])), icon: await pen.evaluate((b) => { const s = b.querySelector('svg'); return s ? [Math.round(s.getBoundingClientRect().width), getComputedStyle(s).color] : null; }) });
      show('L base row Kiloqram', await rowByName(p, 'Kiloqram').evaluate((r) => [...r.querySelectorAll('td')].map((td) => `${td.innerText.trim()}|${td.querySelectorAll('button, [role=switch]').length}|${getComputedStyle(td).cursor}`)));
      show('L row height', await rowByName(p, 'test').evaluate((r) => Math.round(r.getBoundingClientRect().height)));
      await rowByName(p, 'test').hover(); await wait(p, 200);
      show('L hover row bg', await rowByName(p, 'test').evaluate((r) => getComputedStyle(r).backgroundColor));
    } else {
      show('L card style', await p.evaluate(() => {
        const c = [...document.querySelectorAll('main ul[aria-label] > li')].find((d) => /^test/.test(d.innerText));
        if (!c) return null; const cs = getComputedStyle(c); const r = c.getBoundingClientRect();
        const name = c.querySelector('button span'); const pill = [...c.querySelectorAll('span')].find((s) => /^(Aktiv|Deaktiv)$/.test(s.innerText.trim())); const ed = [...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Redaktə');
        const s2 = (e) => { if (!e) return null; const q = getComputedStyle(e); const rr = e.getBoundingClientRect(); return [e.innerText.trim(), Math.round(rr.x), Math.round(rr.y), Math.round(rr.width), Math.round(rr.height), q.fontSize, q.fontWeight, q.color, q.backgroundColor, q.borderRadius, q.padding]; };
        return { card: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), cs.padding, cs.borderRadius, cs.borderTopColor, cs.gap], name: s2(name), sub: s2(name?.nextElementSibling), pill: s2(pill), edit: s2(ed) };
      }));
      show('L base card', await cardByName(p, 'Kiloqram').innerText().catch(() => null));
      await cardByName(p, 'Kiloqram').locator('button').first().click(); await wait(p, 400);
      show('L base card click → detail', await modal(p));
    }
  }

  if (on('search')) {
    const p = await openUnits();
    const q = p.locator('main input[type="search"]');
    for (const v of ['kilo', 'KILO', 'Kq', 'çəki', 'ÇƏKİ', 'İstifadəçi', 'tst', 'zzzz', '  ', ' test ']) {
      await q.fill(v); await wait(p, 300);
      const w = await view(p, 12);
      show(`S «${v}»`, { n: phone ? w.cardCount : w.rowCount, names: phone ? w.cards.map((c) => c.text.split(' | ')[0]) : w.rows.map((r) => r.cells[0]), head: w.head, clear: Boolean(w.clear), empty: await p.locator('main').getByText('Axtarışa uyğun qeyd yoxdur.').count() });
    }
    await q.fill('kilo'); await wait(p);
    show('S clear button', (await view(p, 0)).clear);
    await tab(p, 'customers');
    show('S query on customers (per tab, Q202 a)', { value: await p.locator('main input[type="search"]').inputValue() });
    await tab(p, 'units');
    await p.locator('main input[type="search"]').fill('kilo'); await wait(p);
    await p.locator('main').getByRole('button', { name: 'Təmizlə' }).click(); await wait(p);
    show('S after Təmizlə', { value: await p.locator('main input[type="search"]').inputValue(), n: (await view(p, 0)).rowCount });
  }

  if (on('sort') && !phone) {
    const p = await openUnits();
    const th = (label) => p.locator('main table th button', { hasText: new RegExp(`^${label}`, 'i') }).first();
    const names = async () => (await view(p, 20)).rows.map((r) => r.cells.slice(0, 3).join('/'));
    for (const col of ['Vahid', 'Tip', 'Qısaltma', 'Status']) {
      for (let i = 0; i < 3; i += 1) { await th(col).click(); await wait(p, 250); show(`O ${col} click ${i + 1}`, { th: (await view(p, 0)).th, rows: await names() }); }
    }
    await th('Vahid').click(); await wait(p, 250);
    await tab(p, 'customers');
    show('O customers after units sort', { th: (await view(p, 0)).th });
    await tab(p, 'units');
    show('O units back', { th: (await view(p, 0)).th });
    await tab(p, 'customers');
    await p.locator('main table th button', { hasText: /^Ad/i }).first().click(); await wait(p, 250);
    await tab(p, 'units');
    show('O units after customers sorted', { th: (await view(p, 0)).th });
  }

  if (on('detail')) {
    const p = await openUnits();
    for (const name of ['Kiloqram', 'Ədəd', 'test', 'QA-Qutu', 'litr']) {
      if (!phone) await rowByName(p, name).locator('td').nth(1).click();
      else await cardByName(p, name).locator('button').first().click();
      await wait(p, 500);
      show(`D ${name}`, await modal(p));
      if (name === 'test' || name === 'Kiloqram') show(`D ${name} texts`, await modalTexts(p));
      await p.keyboard.press('Escape'); await wait(p, 250);
      show(`D ${name} after Escape open`, Boolean(await modal(p)));
      if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 250); show(`D ${name} after outside click open`, Boolean(await modal(p))); }
      if (await modal(p)) { await xOf(p).click(); await wait(p, 300); }
    }
    if (!phone) {
      await rowByName(p, 'test').locator('td').first().locator('button').click(); await wait(p, 300);
      await btnInModal(p, 'Redaktə et').click(); await wait(p, 300);
      show('D test → Redaktə et', await modal(p));
      await closeModal(p);
      await rowByName(p, 'test').locator('td').first().locator('button').click(); await wait(p, 300);
      await btnInModal(p, 'Sil').click(); await wait(p, 500);
      show('D test → Sil', await modal(p));
      await closeModal(p);
    }
  }

  if (on('add')) {
    const p = await openUnits();
    await header(p).click(); await wait(p, 400);
    show('A open', await modal(p));
    show('A texts', await modalTexts(p));
    show('A focus at open', await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}|${a.placeholder || a.innerText?.trim()}` : null; }));
    const seq = [];
    for (let i = 0; i < 6; i += 1) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName}|${a.placeholder || a.innerText?.trim() || a.title || a.getAttribute('aria-label')}` : null; })); }
    show('A Tab order', seq);
    const name = dlg(p).locator('input').first(); const short = dlg(p).locator('input').nth(1);
    const saveBtn = async () => (await modal(p))?.buttons.find((b) => /^Əlavə et/.test(b));
    for (const [n, s] of [['', ''], ['L', ''], ['Li', ''], ['Li', 'l'], ['  L  ', 'l'], ['Litr', ' '], ['Litr', '0'], ['Litr', '1,5'], ['12', '1']]) {
      await name.fill(n); await short.fill(s); await wait(p, 150);
      show(`A gate «${n}»/«${s}»`, await saveBtn());
    }
    await name.fill(''); await short.fill('');
    await btnInModal(p, 'Əlavə et').click({ force: true }).catch(() => {}); await wait(p, 300);
    show('A grey click', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await name.fill('x'.repeat(130)); await wait(p, 100);
    show('A name maxLength 130 typed', (await name.inputValue()).length);
    await p.keyboard.press('Escape'); await wait(p, 250);
    show('A after Escape open', Boolean(await modal(p)));
    if (await modal(p)) { await p.mouse.click(5, 5); await wait(p, 250); show('A after outside click open', Boolean(await modal(p))); }
    const before = (await view(p, 0)).rowCount;
    for (const [n, s] of [['Kiloqram', 'kq'], ['kiloqram', 'k'], ['KILOQRAM', 'k'], ['Kilo-qram', 'k'], ['ədəd', 'əd'], ['test', 't'], ['TEST', 't'], ['  test  ', 't'], ['bağlama', 'b']]) {
      if (!(await modal(p))) { await header(p).click(); await wait(p, 300); }
      await dlg(p).locator('input').first().fill(n); await dlg(p).locator('input').nth(1).fill(s); await wait(p, 150);
      await btnInModal(p, 'Əlavə et').click(); await wait(p, 500);
      const w = await view(p, 20);
      show(`A dup «${n}»`, { open: Boolean(await modal(p)), error: await dlg(p).locator('[id$="-error"]').allInnerTexts().catch(() => []), toast: await toasts(p), rows: phone ? w.cardCount : w.rowCount });
    }
    show('A rows before dups', before);
    await closeModal(p);
    for (const [n, s] of [['Litr', 'l'], ['Litr', 'l'], ['  Qab  ', '  q  ']]) {
      if (!(await modal(p))) { await header(p).click(); await wait(p, 300); }
      await dlg(p).locator('input').first().fill(n); await dlg(p).locator('input').nth(1).fill(s); await wait(p, 150);
      await btnInModal(p, 'Əlavə et').click(); await wait(p, 500);
      const w = await view(p, 20);
      show(`A add «${n}»/«${s}»`, { open: Boolean(await modal(p)), error: await dlg(p).locator('[id$="-error"]').allInnerTexts().catch(() => []), toast: await toasts(p), rows: phone ? w.cardCount : w.rowCount, last: phone ? w.cards.at(-1)?.text : w.rows.at(-1)?.cells, head: w.head });
      await sleepToast(p);
    }
    await closeModal(p);
    await header(p).click(); await wait(p, 300);
    await dlg(p).locator('input').first().fill('Çəllək'); await dlg(p).locator('input').nth(1).fill('çl');
    const nBefore = (await view(p, 0)).rowCount;
    await btnInModal(p, 'Əlavə et').dblclick(); await wait(p, 600);
    show('A double click', { open: Boolean(await modal(p)), toast: await toasts(p), before: nBefore, after: (await view(p, 0)).rowCount });
  }

  if (on('edit')) {
    const p = await openUnits();
    const openEdit = async (n) => {
      if (!phone) await rowByName(p, n).locator('button[title="Redaktə et"]').click();
      else await cardByName(p, n).getByRole('button', { name: 'Redaktə', exact: true }).click();
      await wait(p, 400);
    };
    await openEdit('test');
    show('E open', await modal(p));
    show('E texts', await modalTexts(p));
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('E same value save', { open: Boolean(await modal(p)), toast: await toasts(p) });
    await sleepToast(p);
    await openEdit('test');
    await dlg(p).locator('input').nth(1).fill(''); await wait(p, 150);
    show('E short emptied', (await modal(p))?.buttons);
    await dlg(p).locator('input').nth(1).fill('ts'); await dlg(p).locator('input').first().fill('Kiloqram'); await wait(p, 150);
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('E rename onto base «Kiloqram»', { open: Boolean(await modal(p)), error: await dlg(p).locator('[id$="-error"]').allInnerTexts().catch(() => []), toast: await toasts(p) });
    await dlg(p).locator('input').first().fill('QA-Qutu'); await wait(p, 150);
    await btnInModal(p, 'Yadda saxla').click(); await wait(p, 500);
    show('E rename onto user «QA-Qutu»', { open: Boolean(await modal(p)), error: await dlg(p).locator('[id$="-error"]').allInnerTexts().catch(() => []), toast: await toasts(p) });
    await closeModal(p);
    await openEdit('QA-S Yeşik');
    await btnInModal(p, 'Sil').click(); await wait(p, 500);
    show('E delete free', await modal(p));
    show('E delete free texts', await modalTexts(p));
    await p.keyboard.press('Escape'); await wait(p, 250);
    show('E delete after Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 5); await wait(p, 250);
    show('E delete after outside open', Boolean(await modal(p)));
    await closeModal(p);
    if (!phone) { await rowByName(p, 'litr').locator('td').first().locator('button').click(); await wait(p, 500); show('E detail «litr»', (await modal(p))?.text); await xOf(p).click(); await wait(p, 300); }
    await openEdit('litr');
    await btnInModal(p, 'Sil').click(); await wait(p, 500);
    show('E delete warn «litr»', await modal(p));
    await btnInModal(p, 'Sil').click(); await wait(p, 600);
    show('E delete confirm «litr»', { open: Boolean(await modal(p)), toast: await toasts(p), rows: phone ? (await view(p, 20)).cardCount : (await view(p, 20)).rowCount });
    await sleepToast(p);
    await openEdit('QA-S Yeşik');
    await btnInModal(p, 'Sil').click(); await wait(p, 500);
    await btnInModal(p, 'Sil').dblclick(); await wait(p, 600);
    show('E delete free dblclick', { open: Boolean(await modal(p)), toast: await toasts(p), rows: phone ? (await view(p, 20)).cardCount : (await view(p, 20)).rowCount });
  }

  if (on('switch')) {
    const p = await openUnits();
    const sw = () => (phone ? cardByName(p, 'QA-Qutu') : rowByName(p, 'QA-Qutu')).getByRole('switch');
    await sw().click(); await wait(p, 400);
    show('W confirm (app: owner rule 2026-10-29)', await modal(p));
    await btnInModal(p, 'Deaktiv et').click(); await wait(p, 600);
    const target = phone ? cardByName(p, 'QA-Qutu') : rowByName(p, 'QA-Qutu');
    show('W off', { toast: await toasts(p), op: await target.evaluate((r) => getComputedStyle(r).opacity), title: await sw().getAttribute('title'), bg: await sw().evaluate((b) => getComputedStyle(b).backgroundColor), knob: await sw().evaluate((b) => `${Math.round(b.firstElementChild.getBoundingClientRect().x - b.getBoundingClientRect().x)}px`) });
    await sleepToast(p);
    if (!phone) { await rowByName(p, 'QA-Qutu').locator('td').first().locator('button').click(); await wait(p, 400); show('W detail of off unit', (await modal(p))?.text); await xOf(p).click(); await wait(p, 300); }
    await header(p).click(); await wait(p, 300);
    await dlg(p).locator('input').first().fill('QA-Qutu'); await dlg(p).locator('input').nth(1).fill('q2');
    await btnInModal(p, 'Əlavə et').click(); await wait(p, 500);
    show('W add same name while off', { open: Boolean(await modal(p)), error: await dlg(p).locator('[id$="-error"]').allInnerTexts().catch(() => []), toast: await toasts(p) });
    await closeModal(p);
    await sw().click(); await wait(p, 600);
    show('W on', { toast: await toasts(p), op: await target.evaluate((r) => getComputedStyle(r).opacity), title: await sw().getAttribute('title') });
    await sleepToast(p);
    await sw().dblclick(); await wait(p, 600);
    // The second click of a double click asks the deactivate confirm (owner rule 2026-10-29); the page behind is
    // aria-hidden then, so the switch is read by its attribute.
    show('W double click switch', { toast: await toasts(p), confirm: (await modal(p))?.text?.[0] ?? null, title: await (phone ? cardByName(p, 'QA-Qutu') : rowByName(p, 'QA-Qutu')).locator('[role="switch"]').getAttribute('title') });
    if (phone) show('W phone card has switch', await cardByName(p, 'test').getByRole('switch').count());
  }

  if (on('allfarms')) {
    const p = await openApp(browser, '/registry/customers', width, 900, 'teskilat@shoomla.az');
    await wait(p, 600);
    await pickFarm(p, 'Bütün bağlar');
    await tab(p, 'units');
    show('F view', await view(p, 20));
    show('F + present', await header(p).count());
    if (!phone) {
      show('F switch present', await rowByName(p, 'test').getByRole('switch').count());
      show('F pencil present', await rowByName(p, 'test').locator('button[title="Redaktə et"]').count());
      await rowByName(p, 'test').locator('td').first().locator('button').click(); await wait(p, 400);
      show('F detail test', await modal(p));
      await xOf(p).click(); await wait(p, 300);
    }
    await pickFarm(p, 'Böyük Bağ');
    await tab(p, 'units');
    show('F another orchard rows (shared)', phone ? (await view(p, 20)).cards.map((c) => c.text) : (await view(p, 20)).rows.map((r) => r.cells.slice(0, 3).join('/')));
  }

  if (on('roles')) {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
      const p = await openUnits(email);
      const v = await view(p, 20);
      show(`R ${email} units`, { th: v.th, rows: v.rows.slice(0, 7), cards: v.cards.slice(0, 7), banners: v.banners, head: v.head });
      show(`R ${email} header buttons`, await header(p).count());
      if (!phone) await rowByName(p, 'test').locator('td').first().locator('button').click();
      else await cardByName(p, 'test').locator('button').first().click();
      await wait(p, 500);
      show(`R ${email} detail test`, await modal(p));
      await p.context().close();
    }
  }

  if (on('readers') && !phone) {
    // Q204 open: the tara type form still lists its own units (not the catalogue); recorded, not compared.
    const p = await openApp(browser, '/materials', width, 900);
    await wait(p, 800);
    await p.getByRole('tab', { name: 'Tara' }).or(p.getByRole('button', { name: 'Tara', exact: true })).first().click(); await wait(p, 600);
    const typeBtn = p.getByRole('button', { name: 'Tara növü' });
    if (await typeBtn.count()) {
      await typeBtn.first().click(); await wait(p, 1200);
      show('READER tara type unit options', await dlg(p).locator('select').first().evaluate((s) => [...s.options].map((o) => o.text)).catch((e) => `err ${e.message.slice(0, 80)}`));
    } else show('READER tara type button', 'absent for this role');
  }
} finally {
  await browser.close();
}
