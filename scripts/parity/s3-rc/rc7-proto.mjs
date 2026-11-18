// S3 RC7 (group RC, audit AR-02 part 1 + D-8): the registry «Maliyyə kateqoriyaları» tab and the finance-category
// forms (`fincat`, `xcat`, `srcat`, `chan`) on the prototype with the owner's data, plus the category pickers of the
// Məsrəf / Sərmayə / Gəlir drawers (quick add, full form, duplicate, «Bütün bağlar», roles).
// Map: wiki/prototype/Registry Catalog 2 Logic.md §3; drawers: Finance Expense Drawer / Investment / Income Drawer Logic.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-rc/rc7-proto.mjs [width] [part]
//   part: tab | add | edit | detail | delete | switch | roles | allfarms | xc | sr | gi | phone (390) | drawerroles | all (default)
// Every write stays in the throw-away browser context (seeded from the owner file once per page). Never resized.
import { chromium, openFin, finFarm, finTab, modal, toasts, show, st, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);

/** Prototype on Reyestr › Maliyyə kateqoriyaları as `email`, orchard `farm` (optional). */
async function openCats(email = LOGINS.sahib, farm) {
  const p = await openFin(browser, width, { email, noNav: true });
  if (farm) await finFarm(p, farm);
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  await wait(p, 800);
  if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption('categories');
  else await p.locator('aside div').filter({ hasText: /^Maliyyə kateqoriyaları$/ }).last().click();
  await wait(p, 600);
  return p;
}

/** Title line, chips (text, colours, box), header cells, every row (cells, last-cell kind), phone cards. */
const view = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const table = [...main.querySelectorAll('table')].at(-1);
  const kind = (td) => { const b = td.querySelector('button'); if (b) { const c = getComputedStyle(b); return `btn[${b.innerText.trim() || b.title}|${c.backgroundColor}|${b.offsetWidth}x${b.offsetHeight}]`; } const s = td.querySelector('span'); return td.innerText.trim() + (s && td.innerText.trim() ? `{${getComputedStyle(s).fontSize} ${getComputedStyle(s).color}}` : ''); };
  const chipEls = [...main.querySelectorAll('button')].filter((b) => /^(Hamısı|Gəlir|Xərc|Sərmayə) · \d+$/.test(b.innerText.trim()));
  const strip = chipEls[0]?.parentElement;
  return {
    head: main.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4),
    strip: strip ? { gap: getComputedStyle(strip).gap, mb: getComputedStyle(strip).marginBottom } : null,
    chips: chipEls.map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText.trim()}|${c.backgroundColor}|${c.color}|${c.borderTopColor}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}/${c.fontWeight}|${c.padding}|${c.borderRadius}`; }),
    th: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rows: table ? [...table.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')].map(kind).join(' ¦ ')) : [],
    cards: [...main.querySelectorAll('div')].filter((d) => d.style.cursor === 'pointer' && d.style.borderRadius === '12px').map((c) => { const r = c.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.innerText.replace(/\n+/g, ' | ')}`; }),
    primary: [...main.querySelectorAll('button.agri-btn')].map((b) => b.innerText.trim()),
  };
});
const rowCell = (p, name, tip) => p.locator('main table tbody tr').filter({ has: p.locator('td', { hasText: new RegExp(`^${name.replace(/[()….]/g, '\\$&')}$`) }) }).filter({ has: p.locator('td', { hasText: new RegExp(`^${tip}$`) }) }).first();
const card = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor) && e.getClientRects().length).sort((a, b) => Number(getComputedStyle(a).zIndex) - Number(getComputedStyle(b).zIndex)).at(-1);
  if (!ov) return null;
  const c = ov.firstElementChild; const r = c.getBoundingClientRect(); const cs = getComputedStyle(c);
  const title = c.querySelector('div[style*="font-size:17px"], div[style*="font-size: 17px"]');
  return {
    overlay: `${getComputedStyle(ov).backgroundColor} z${getComputedStyle(ov).zIndex}`,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} pad ${cs.padding} radius ${cs.borderRadius}`,
    title: title ? `${title.innerText.split('\n')[0]}|${getComputedStyle(title).fontSize}/${getComputedStyle(title).fontWeight}` : null,
    text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    labels: [...c.querySelectorAll('label')].map((l) => `${l.innerText.replace(/\s+/g, ' ').trim()}|${getComputedStyle(l).fontSize}/${getComputedStyle(l).fontWeight}`),
    fields: [...c.querySelectorAll('input, select, textarea')].map((i) => { const r2 = i.getBoundingClientRect(); const s = getComputedStyle(i); return i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}] ${Math.round(r2.width)}x${Math.round(r2.height)}` : `${i.type}=${i.type === 'checkbox' ? i.checked : i.value}|${i.placeholder}|${Math.round(r2.width)}x${Math.round(r2.height)}|${s.fontSize}|${s.borderRadius}|${s.padding}|${s.accentColor}`; }),
    buttons: [...c.querySelectorAll('button')].filter((b) => b.innerText.trim()).map((b) => { const s = getComputedStyle(b); const r2 = b.getBoundingClientRect(); return `${b.innerText.trim()}|${s.backgroundColor}|${s.color}|${s.cursor}|${Math.round(r2.width)}x${Math.round(r2.height)}`; }),
    chk: (() => { const l = c.querySelector('input[type=checkbox]')?.closest('label'); if (!l) return null; const s = getComputedStyle(l); const sp = [...l.querySelectorAll('span')].map((x) => `${x.innerText}|${getComputedStyle(x).fontSize}/${getComputedStyle(x).fontWeight}|${getComputedStyle(x).color}`); return { bg: s.backgroundColor, border: s.borderTopColor, radius: s.borderRadius, pad: s.padding, sp }; })(),
  };
});
// The category modal is the overlay with z-index 80 (the drawer is z 50, the delete dialog z 85).
const TOP = ':is(div[style*="position: fixed"][style*="z-index: 8"], div[style*="position:fixed"][style*="z-index:8"])';
const cardInput = (p, n = 0) => p.locator(`${TOP} input:not([type=checkbox])`).nth(n);
const cardBtn = (p, re) => p.locator(`${TOP} button`).filter({ hasText: re }).last();
/** Close every toast of the stack (z 130), so the next read holds only the new ones. */
const clearToasts = async (p) => { await p.evaluate(() => { const c = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).zIndex === '130' && getComputedStyle(e).position === 'fixed'); if (c) c.querySelectorAll('button').forEach((b) => b.click()); }); await p.waitForTimeout(250); };
const fresh = async (p, act) => { const before = await toasts(p); await act(); await p.waitForTimeout(150); const after = await toasts(p); const left = [...before]; return after.filter((t) => { const i = left.indexOf(t); if (i >= 0) { left.splice(i, 1); return false; } return true; }); };
const header = (p) => p.locator('main button.agri-btn').last();
// Below 820 the side menu overlaps <main> in the headless run: dispatch the click on the element itself.
const clk = (loc) => (width < 820 ? loc.dispatchEvent('click') : loc.click());
const focused = (p) => p.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName} ${a.innerText?.trim().slice(0, 30) || a.placeholder || a.value || ''}` : null; });
const rowNames = async (p) => (await view(p)).rows.map((r) => r.split(' ¦ ').slice(0, 2).join(' / '));

try {
  if (on('tab')) {
    const p = await openCats();
    const v = await view(p);
    show('T0 view', v);
    show('T0 row count', v.rows.length);
    if (width >= 960) {
      show('T0 table th style', await st(p.locator('main table th'), ['fontSize', 'fontWeight', 'color', 'padding', 'textTransform']));
      show('T0 system cell', await st(p.locator('main table td', { hasText: /^sistem qeydi — söndürülmür$/ }), ['fontSize', 'color', 'fontWeight']));
      show('T0 switch', await st(p.locator('main table tbody tr').nth(2).locator('button').first(), ['width', 'height', 'backgroundColor', 'borderRadius']));
      show('T0 user edit btn', await st(p.locator('main table tbody tr').filter({ hasText: 'Yanacaq' }).locator('button').last(), ['backgroundColor', 'color', 'fontSize', 'padding', 'borderRadius']));
    }
    for (const tip of ['Gəlir', 'Xərc', 'Sərmayə', 'Sərmayə', 'Hamısı']) {
      await clk(p.locator('main button', { hasText: new RegExp(`^${tip} · `) }));
      await wait(p);
      const w = await view(p);
      show(`T1 chip ${tip}`, { chips: w.chips.map((c) => c.split('|').slice(0, 2).join('|')), rows: w.rows.length, first: (w.rows[0] ?? w.cards[0] ?? '').slice(0, 80) });
    }
    await p.context().close();
  }

  if (on('add')) {
    const p = await openCats();
    await clk(header(p)); await wait(p, 400);
    show('A0 open', await card(p));
    show('A0 focus after open', await focused(p));
    await p.keyboard.press('Tab'); show('A0 focus Tab1', await focused(p));
    await p.keyboard.press('Tab'); show('A0 focus Tab2', await focused(p));
    for (const nm of ['', 'S', '  S  ', 'Sı', '  Sı  ', '12']) {
      await cardInput(p).fill(nm); await wait(p, 150);
      show(`A1 name «${nm}»`, (await card(p)).buttons);
    }
    await cardInput(p).fill('Sı'); await cardBtn(p, /^Əlavə et$/).click(); await wait(p, 120);
    show('A1 save «Sı» toasts', await toasts(p));
    show('A1 save «Sı» open', Boolean(await card(p)));
    show('A1 rows after «Sı»', (await rowNames(p)).slice(-3));
    // Duplicate within the tip (Xərc default), different spelling, then across tips.
    for (const [tip, nm] of [['Xərc', 'əmək'], ['Xərc', 'E M E K'], ['Xərc', 'Yanacaq'], ['Sərmayə', 'tikili (anbar, hasar…)'], ['Gəlir', 'Əmək'], ['Gəlir', 'Kommunal']]) {
      await header(p).click(); await wait(p, 300);
      await p.locator('div[style*="position: fixed"] select').first().selectOption(tip); await wait(p, 150);
      await cardInput(p).fill(nm); await wait(p, 150);
      await cardBtn(p, /^Əlavə et$/).click(); await wait(p, 120);
      show(`A2 dup ${tip} «${nm}»`, { toast: await toasts(p), open: Boolean(await card(p)) });
      if (await card(p)) { await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200); }
    }
    const v = await view(p);
    show('A2 chips after', v.chips.map((c) => c.split('|')[0]));
    show('A2 rows tail', v.rows.slice(-4));
    // Escape / outside click on the add modal.
    await header(p).click(); await wait(p, 300);
    await p.keyboard.press('Escape'); await wait(p, 200);
    show('A3 open after Escape', Boolean(await card(p)));
    await p.mouse.click(5, 5); await wait(p, 200);
    show('A3 open after outside click', Boolean(await card(p)));
    // Double click on «Əlavə et».
    await cardInput(p).fill('Dbl test'); await wait(p, 150);
    await cardBtn(p, /^Əlavə et$/).dblclick(); await wait(p, 300);
    show('A4 dblclick toasts', await toasts(p));
    show('A4 rows named «Dbl test»', (await rowNames(p)).filter((r) => r.startsWith('Dbl test')));
    await p.context().close();
  }

  if (on('edit')) {
    const p = await openCats();
    // Gəlir user row: the fincat edit has no save branch.
    await rowCell(p, 'dwawd', 'Gəlir').locator('button').last().click(); await wait(p, 400);
    show('E0 dwawd edit', await card(p));
    await cardInput(p).fill('dwawd2'); await wait(p, 150);
    await cardBtn(p, /^(Yadda saxla|Saxla|Əlavə et)$/).click(); await wait(p, 120);
    show('E0 dwawd save', { toast: await toasts(p), open: Boolean(await card(p)), rows: (await rowNames(p)).filter((r) => /dwawd/.test(r)) });
    // Xərc user row rename.
    await rowCell(p, 'QA-Sığorta', 'Xərc').locator('button').last().click(); await wait(p, 400);
    show('E1 QA-Sığorta edit', await card(p));
    await cardInput(p).fill(''); await wait(p, 120); show('E1 empty name', (await card(p)).buttons);
    await cardInput(p).fill('QA-Sığorta'); await cardBtn(p, /^(Yadda saxla|Saxla)$/).click(); await wait(p, 120);
    show('E1 same name save', { toast: await toasts(p), open: Boolean(await card(p)) });
    await rowCell(p, 'QA-Sığorta', 'Xərc').locator('button').last().click(); await wait(p, 300);
    await cardInput(p).fill('QA-Sığorta 2'); await cardBtn(p, /^(Yadda saxla|Saxla)$/).click(); await wait(p, 120);
    show('E1 rename save', { toast: await toasts(p), open: Boolean(await card(p)), rows: (await rowNames(p)).filter((r) => /QA-Sığorta/.test(r)) });
    // Rename onto an existing Xərc name: no duplicate check in the prototype.
    await rowCell(p, 'Yanacaq', 'Xərc').locator('button').last().click(); await wait(p, 300);
    await cardInput(p).fill('kommunal'); await cardBtn(p, /^(Yadda saxla|Saxla)$/).click(); await wait(p, 120);
    show('E2 rename onto «kommunal»', { toast: await toasts(p), open: Boolean(await card(p)), rows: (await rowNames(p)).filter((r) => /ommunal|Yanacaq/.test(r)) });
    // Sərmayə user row: create then edit.
    await header(p).click(); await wait(p, 300);
    await p.locator('div[style*="position: fixed"] select').first().selectOption('Sərmayə');
    await cardInput(p).fill('QA-Hasar'); await cardBtn(p, /^Əlavə et$/).click(); await wait(p, 300);
    await rowCell(p, 'QA-Hasar', 'Sərmayə').locator('button').last().click(); await wait(p, 300);
    show('E3 Sərmayə edit', await card(p));
    await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200);
    await p.context().close();
  }

  if (on('detail') && width >= 960) {
    const p = await openCats();
    for (const [nm, tip] of [['Əmək', 'Xərc'], ['Məhsul satışı', 'Gəlir'], ['Xidmət', 'Gəlir'], ['Yanacaq', 'Xərc'], ['dwawd', 'Gəlir'], ['QA-Sığorta', 'Xərc'], ['Quyu / su infrastrukturu', 'Sərmayə'], ['Bağ salınma işçiliyi — podratçı', 'Sərmayə']]) {
      await rowCell(p, nm, tip).locator('td').first().click(); await wait(p, 400);
      show(`D ${nm} (${tip})`, await card(p));
      await p.keyboard.press('Escape'); await wait(p, 150);
      const still = Boolean(await card(p));
      await p.mouse.click(5, 5); await wait(p, 150);
      show(`D ${nm} after Escape / outside`, [still, Boolean(await card(p))]);
      const x = p.locator('div[style*="position: fixed"] button').filter({ has: p.locator('svg, i') }).first();
      if (await card(p)) { await x.click().catch(() => {}); await wait(p, 250); }
    }
    await p.context().close();
  }

  if (on('delete')) {
    const p = await openCats();
    for (const [nm, tip] of [['QA-Sığorta', 'Xərc'], ['Yanacaq', 'Xərc'], ['dwawd', 'Gəlir']]) {
      await rowCell(p, nm, tip).locator('button').last().click(); await wait(p, 300);
      const del = cardBtn(p, /^Sil$/);
      show(`X ${nm} edit has «Sil»`, await del.count());
      if (!(await del.count())) { await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200); continue; }
      await del.click(); await wait(p, 300);
      show(`X ${nm} dialog`, await card(p));
      if (nm === 'QA-Sığorta') {
        await cardBtn(p, /^Sil$/).click(); await wait(p, 120);
        show(`X ${nm} confirm`, { toast: await toasts(p), rows: (await rowNames(p)).filter((r) => /QA-Sığorta/.test(r)), chips: (await view(p)).chips.map((c) => c.split('|')[0]) });
      } else { await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200); }
    }
    await p.context().close();
  }

  if (on('switch')) {
    const p = await openCats();
    const row = rowCell(p, 'Kommunal', 'Xərc');
    await row.locator('button').first().click(); await wait(p, 120);
    show('W0 Kommunal off', { toast: await toasts(p), row: (await view(p)).rows.find((r) => r.startsWith('Kommunal')), opacity: await row.evaluate((r) => r.style.opacity || getComputedStyle(r).opacity) });
    await header(p).click(); await wait(p, 300);
    await cardInput(p).fill('Kommunal'); await cardBtn(p, /^Əlavə et$/).click(); await wait(p, 150);
    show('W1 add «Kommunal» while off', { toast: await toasts(p), open: Boolean(await card(p)), rows: (await rowNames(p)).filter((r) => /Kommunal/.test(r)) });
    if (await card(p)) { await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200); }
    // Məsrəf drawer picker of this orchard while Kommunal is off.
    await p.locator('.agri-nav', { hasText: 'Maliyyə' }).click(); await wait(p, 800);
    await finTab(p, 'Məsrəf');
    await p.getByRole('button', { name: 'Yeni məsrəf', exact: true }).last().click(); await wait(p, 400);
    await p.locator('input[placeholder="kateqoriya axtar…"]').first().click(); await wait(p, 300);
    show('W2 xc picker while Kommunal off', await ddItems(p));
    await p.context().close();
    // QA-SEZON: the user row «Əmək» (Gəlir) and its lock.
    const q = await openCats(LOGINS.sahib, 'QA-SEZON');
    show('W3 QA-SEZON rows', (await view(q)).rows);
    await q.context().close();
  }

  if (on('roles')) {
    for (const [who, email, farm] of [['muhasib', LOGINS.muhasib], ['baxis', LOGINS.baxis, 'QA-SEZON'], ['operator', LOGINS.operator], ['aqronom', LOGINS.aqronom]]) {
      const p = await openFin(browser, width, { email, noNav: true });
      if (farm) await finFarm(p, farm).catch(() => {});
      if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
      const nav = p.locator('.agri-nav', { hasText: 'Reyestr' });
      if (!(await nav.count())) { show(`R ${who}`, 'no Reyestr nav'); await p.context().close(); continue; }
      await nav.click(); await wait(p, 700);
      if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption('categories');
      else await p.locator('aside div').filter({ hasText: /^Maliyyə kateqoriyaları$/ }).last().click();
      await wait(p, 500);
      const v = await view(p);
      show(`R ${who}`, { head: v.head, th: v.th, rows: v.rows.slice(0, 3).concat(v.rows.slice(-2)), n: v.rows.length, primary: v.primary, chips: v.chips.map((c) => c.split('|')[0]) });
      if (width >= 960 && v.rows.length) {
        await p.locator('main table tbody tr').first().locator('td').first().click(); await wait(p, 300);
        show(`R ${who} detail`, (await card(p))?.buttons);
      }
      await p.context().close();
    }
  }

  if (on('allfarms')) {
    const p = await openCats(LOGINS.sahib, 'Bütün bağlar');
    const v = await view(p);
    show('B0 view', { head: v.head, chips: v.chips.map((c) => c.split('|')[0]), th: v.th, n: v.rows.length, rows: v.rows, primary: v.primary });
    await header(p).click(); await wait(p, 150);
    show('B1 «+» click', { toast: await toasts(p), open: Boolean(await card(p)) });
    await p.context().close();
  }

  if (on('xc') || on('sr')) {
    for (const [code, tab, btnName, ph, kind] of [['xc', 'Məsrəf', 'Yeni məsrəf', 'kateqoriya axtar…', 'Xərc'], ['sr', 'Sərmayə', 'Sərmayə əlavə et', 'kateqoriya axtar və seçin…', 'Sərmayə']]) {
      if (!on(code)) continue;
      const p = await openFin(browser, width, { tab, farm: 'Quba Bağı' });
      await p.getByRole('button', { name: btnName, exact: true }).last().click(); await wait(p, 400);
      const inp = p.locator(`input[placeholder="${ph}"]`).first();
      show(`${code}0 label`, await p.locator('label', { hasText: /^Kateqoriya/ }).first().innerText());
      show(`${code}0 input`, await st(inp, ['width', 'height', 'fontSize', 'borderRadius', 'padding']));
      show(`${code}0 value at open`, await inp.inputValue());
      await inp.click(); await wait(p, 300);
      show(`${code}1 items empty query`, await ddItems(p));
      for (const q of ['S', 'Sı', 'kommunal', 'KOMMUNAL', 'Kommunal.', 'zzzz']) {
        await inp.fill(q); await wait(p, 250);
        show(`${code}2 query «${q}»`, await ddItems(p));
      }
      // Quick add of a new name.
      await inp.fill('QA-Tez kat'); await wait(p, 250);
      show(`${code}3 add row text`, await addRow(p).innerText());
      show(`${code}3 quick add new`, { toast: await fresh(p, () => addRow(p).click()), value: await inp.inputValue(), modal: (await card(p))?.title });
      // Quick add of an existing name in another spelling (not caught by the picker's exact match).
      const dupQ = kind === 'Xərc' ? 'Kommunal.' : 'Tikili (anbar, hasar…).';
      await inp.click(); await inp.fill(dupQ); await wait(p, 250);
      show(`${code}4 dup query items`, await ddItems(p));
      show(`${code}4 quick add dup «${dupQ}»`, { toast: await fresh(p, () => addRow(p).click()), value: await inp.inputValue() });
      await inp.click(); await inp.fill(kind === 'Xərc' ? 'qa-tez kat' : 'qa-tez kat'); await wait(p, 250);
      show(`${code}4b query «qa-tez kat» items`, await ddItems(p));
      await p.keyboard.press('Escape'); await wait(p, 150);
      // Full form from the empty query.
      await inp.click(); await inp.fill(''); await wait(p, 200);
      show(`${code}5 add row text (empty)`, await addRow(p).innerText());
      await addRow(p).click(); await wait(p, 400);
      show(`${code}5 full form`, await card(p));
      show(`${code}5 focus`, await focused(p));
      for (const nm of ['', 'A', ' A ', 'Ab']) { await cardInput(p).fill(nm); await wait(p, 120); show(`${code}5 name «${nm}»`, (await card(p)).buttons); }
      await p.keyboard.press('Escape'); await wait(p, 150);
      show(`${code}5 open after Escape`, (await card(p))?.title);
      await p.mouse.click(5, 450); await wait(p, 150);
      show(`${code}5 open after outside click`, (await card(p))?.title);
      await cardInput(p).fill(kind === 'Xərc' ? 'QA-Tam xərc' : 'QA-Tam sərmayə'); await wait(p, 120);
      show(`${code}6 full form save`, { toast: await fresh(p, () => cardBtn(p, /^Əlavə et$/).click()), top: (await card(p))?.title, value: await inp.inputValue() });
      await inp.click(); await inp.fill(''); await wait(p, 200);
      await addRow(p).click(); await wait(p, 400);
      await cardInput(p).fill(kind === 'Xərc' ? 'kommunal' : 'tikili (anbar, hasar…)'); await wait(p, 120);
      show(`${code}7 full form dup`, { toast: await fresh(p, () => cardBtn(p, /^Əlavə et$/).click()), top: (await card(p))?.title, value: await inp.inputValue() });
      await inp.click(); await inp.fill(''); await wait(p, 200);
      await addRow(p).click(); await wait(p, 400);
      await cardInput(p).fill('QA-Ləğv'); await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200);
      show(`${code}7b full form cancel`, { top: (await card(p))?.title, value: await inp.inputValue() });
      // The registry tab after the drawer adds: close the drawer, go to Reyestr.
      await p.locator('div[style*="position: fixed"] button').filter({ hasText: /^Ləğv et$/ }).last().click(); await wait(p, 300);
      if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
      await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await wait(p, 700);
      if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption('categories');
      else await p.locator('aside div').filter({ hasText: /^Maliyyə kateqoriyaları$/ }).last().click();
      await wait(p, 500);
      show(`${code}8 registry after`, { chips: (await view(p)).chips.map((c) => c.split('|')[0]), rows: (await rowNames(p)).filter((r) => /QA-T|Kommunal|Tikili|QA-Ləğv/.test(r)) });
      await p.context().close();
      // «Bütün bağlar»: quick add and full form, then which orchard holds the row.
      const b = await openFin(browser, width, { tab, farm: 'Bütün bağlar' });
      const nb = b.getByRole('button', { name: btnName, exact: true });
      if (!(await nb.count())) { show(`${code}9 Bütün bağlar`, 'no create button'); await b.context().close(); continue; }
      await nb.last().click(); await wait(b, 400);
      show(`${code}9 Bütün bağlar drawer farm`, await b.locator('div[style*="position: fixed"] select').first().inputValue());
      const ib = b.locator(`input[placeholder="${ph}"]`).first();
      await ib.click(); await ib.fill('QA-Hamı kat'); await wait(b, 250);
      show(`${code}9 Bütün bağlar quick add`, { toast: await fresh(b, () => addRow(b).click()), value: await ib.inputValue() });
      await ib.click(); await ib.fill(''); await wait(b, 200);
      await addRow(b).click(); await wait(b, 400);
      const top = await card(b);
      show(`${code}9 Bütün bağlar full form`, top?.title);
      if (top && /kateqoriya/.test(top.title ?? '')) { await cardInput(b).fill('QA-Hamı tam'); show(`${code}9 Bütün bağlar full save`, { toast: await fresh(b, () => cardBtn(b, /^Əlavə et$/).click()), top: (await card(b))?.title, value: await ib.inputValue() }); }
      if ((await card(b))?.title && /kateqoriya/.test((await card(b)).title)) { await cardBtn(b, /^Ləğv et$/).click(); await wait(b, 200); }
      await b.locator('div[style*="position: fixed"] button').filter({ hasText: /^Ləğv et$/ }).last().click(); await wait(b, 300);
      for (const f of ['Test']) {
        await finFarm(b, f);
        if (width < 820) { await b.locator('button:visible').first().click(); await wait(b, 500); }
        await b.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await wait(b, 700);
        if (width < 960) await b.locator('select').filter({ has: b.locator('option[value="customers"]') }).selectOption('categories');
        else await b.locator('aside div').filter({ hasText: /^Maliyyə kateqoriyaları$/ }).last().click();
        await wait(b, 500);
        show(`${code}9 registry in ${f}`, (await rowNames(b)).filter((r) => /QA-Hamı/.test(r)));
      }
      await b.context().close();
    }
  }

  if (on('gi')) {
    const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
    await p.getByRole('button', { name: /Yeni gəlir/ }).first().click(); await wait(p, 600);
    const body = p.locator('.agri-drawer-body');
    show('G0 sale mode selects', await body.locator('select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => o.text).join('/'))));
    show('G0 sale texts (channel / Satış növü)', (await body.innerText()).split('\n').map((t) => t.trim()).filter((t) => /Satış növü|Yerli|İxrac|kanal/i.test(t)));
    await body.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click(); await wait(p);
    const sel = body.locator('select').filter({ has: p.locator('option', { hasText: '+ Yeni gəlir kateqoriyası…' }) }).first();
    show('G1 category options', await sel.locator('option').allInnerTexts());
    show('G1 category select', await st(sel, ['width', 'height', 'fontSize', 'borderRadius', 'padding']));
    await sel.selectOption({ label: '+ Yeni gəlir kateqoriyası…' }); await wait(p, 400);
    show('G2 fincat from drawer', await card(p));
    show('G2 select value under the modal', await sel.inputValue());
    await cardInput(p).fill('xidmət');
    show('G3 dup «xidmət»', { toast: await fresh(p, () => cardBtn(p, /^Əlavə et$/).click()), top: (await card(p))?.title });
    await p.locator(`${TOP} select`).first().selectOption('Xərc'); await wait(p, 120);
    await cardInput(p).fill('QA-Gəlirdən Xərc');
    show('G4 tip changed to Xərc, save', { toast: await fresh(p, () => cardBtn(p, /^Əlavə et$/).click()), top: (await card(p))?.title, value: await sel.inputValue(), options: await sel.locator('option').allInnerTexts() });
    await sel.selectOption({ label: '+ Yeni gəlir kateqoriyası…' }); await wait(p, 300);
    await cardInput(p).fill('QA-Subsidiya');
    show('G5 new Gəlir category', { toast: await fresh(p, () => cardBtn(p, /^Əlavə et$/).click()), top: (await card(p))?.title, value: await sel.inputValue(), options: await sel.locator('option').allInnerTexts() });
    await sel.selectOption({ label: '+ Yeni gəlir kateqoriyası…' }); await wait(p, 300);
    await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200);
    show('G6 cancel: select value', await sel.inputValue());
    await p.context().close();
  }

  if (on('phone') && width < 960) {
    const p = await openCats();
    const cards = p.locator('main div').filter({ hasText: /^Əmək/ }).filter({ has: p.locator('span') });
    const c0 = p.locator('main div[style*="cursor: pointer"][style*="border-radius: 12px"]');
    show('P0 cards', await c0.count());
    show('P0 card style', await st(c0.first(), ['width', 'height', 'padding', 'borderRadius', 'borderTopColor']));
    await clk(c0.filter({ hasText: /^Əmək/ }).first()); await wait(p, 400);
    show('P1 detail Əmək 390', await card(p));
    const x = p.locator(`${TOP} button`).filter({ has: p.locator('svg, i') }).first();
    await x.click().catch(() => {}); await wait(p, 300);
    const yan = c0.filter({ hasText: /^Yanacaq/ }).first();
    show('P2 Yanacaq card', await yan.innerText());
    const ed = yan.locator('button');
    show('P2 Yanacaq card buttons', await ed.evaluateAll((bs) => bs.map((b) => `${b.innerText.trim() || b.title}|${b.offsetWidth}x${b.offsetHeight}`)));
    if (await ed.count()) { await clk(ed.last()); await wait(p, 400); show('P3 edit Yanacaq 390', await card(p)); await cardBtn(p, /^Ləğv et$/).click(); await wait(p, 200); }
    await clk(header(p)); await wait(p, 400);
    show('P4 add 390', await card(p));
    await p.context().close();
  }

  if (on('drawerroles')) {
    // Mühasib: Maliyyə write, Reyestr level 1 — may the drawer quick add still write a registry category?
    const p = await openFin(browser, width, { tab: 'Məsrəf', email: LOGINS.muhasib, farm: 'Quba Bağı' });
    const nb = p.getByRole('button', { name: 'Yeni məsrəf', exact: true });
    show('M0 Mühasib create button', await nb.count());
    if (await nb.count()) {
      await nb.last().click(); await wait(p, 400);
      const inp = p.locator('input[placeholder="kateqoriya axtar…"]').first();
      await inp.click(); await inp.fill('QA-Mühasib kat'); await wait(p, 250);
      show('M1 items', await ddItems(p));
      await addRow(p).click(); await wait(p, 150);
      show('M1 quick add', { toast: await toasts(p), value: await inp.inputValue() });
      await inp.click(); await inp.fill(''); await wait(p, 200);
      await addRow(p).click(); await wait(p, 400);
      if (await card(p)) { await cardInput(p).fill('QA-Mühasib tam'); show('M2 full form save', { toast: await fresh(p, () => cardBtn(p, /^Əlavə et$/).click()), top: (await card(p))?.title, value: await inp.inputValue() }); }
      await p.locator('div[style*="position: fixed"] button').filter({ hasText: /^Ləğv et$/ }).last().click(); await wait(p, 300);
      if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
      await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await wait(p, 700);
      if (width < 960) await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).selectOption('categories');
      else await p.locator('aside div').filter({ hasText: /^Maliyyə kateqoriyaları$/ }).last().click();
      await wait(p, 500);
      show('M3 Mühasib registry after', (await rowNames(p)).filter((r) => /QA-Mühasib/.test(r)));
    }
    await p.context().close();
    // Baxış (QA-SEZON): Maliyyə create buttons.
    const b = await openFin(browser, width, { tab: 'Məsrəf', email: LOGINS.baxis, farm: 'QA-SEZON' });
    show('M4 Baxış «Yeni məsrəf»', await b.getByRole('button', { name: 'Yeni məsrəf', exact: true }).count());
    await b.context().close();
  }
} finally {
  await browser.close();
}

/** The open search-select dropdown: item texts and the add row (last child). */
async function ddItems(p) {
  return p.evaluate(() => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && getComputedStyle(d).overflowY === 'auto' && d.getClientRects().length);
    if (!dd) return null;
    return [...dd.children].map((k) => k.innerText.trim()).filter(Boolean);
  });
}
function addRow(p) {
  return p.locator('div[data-selbox] div').filter({ hasText: /^\+ / }).last();
}
