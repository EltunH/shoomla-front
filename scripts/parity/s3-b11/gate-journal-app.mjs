// Gate S3 B11c (round 1), app (MSW mock): «Qəbz jurnalı» and «Tara qəbzi — {id}», the same measurements and edges as
// gate-journal-proto.mjs: styles, filter edges, farm switch / tab change with filters set, the limit after «Daha çox
// göstər», each receipt kind's detail, Escape / outside click / double click / keyboard, 390 layout.
// Usage: node scripts/parity/s3-b11/gate-journal-app.mjs [width] [email]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const sty = (e, props) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: `${Math.round(r.width)}x${Math.round(r.height)}` }; for (const k of props) o[k] = c[k]; return o; };
const SECTION = 'section:has(h2:text-is("Qəbz jurnalı"))';
const state = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı');
    const rows = [...s.querySelectorAll('tbody tr')];
    return {
      cnt: [...s.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText))?.innerText ?? null,
      n: rows.length,
      ids: rows.map((e) => e.children[0].innerText).slice(0, 12),
      empty: [...s.querySelectorAll('p')].map((x) => x.innerText).find((x) => /^(Filtrə uyğun qəbz tapılmadı\.|Qəbz yoxdur\.)$/.test(x)) ?? null,
      clear: !![...s.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Filtri təmizlə'),
      more: [...s.querySelectorAll('button')].map((b) => b.innerText).find((x) => /^Daha çox göstər/.test(x)) ?? null,
      sels: [...s.querySelectorAll('select')].map((x) => `${x.value}|idx ${x.selectedIndex}|shown «${x.selectedIndex >= 0 ? x.options[x.selectedIndex].text : ''}»`),
      alert: [...s.querySelectorAll('[role="alert"]')].map((a) => a.innerText),
    };
  });
const q = (p) => p.locator(SECTION).getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' });
const setQ = async (p, v) => { await q(p).fill(v); await p.waitForTimeout(450); };
const kindSel = (p) => p.locator(SECTION).getByRole('combobox', { name: 'Növ — hamısı' });
const typeSel = (p) => p.locator(SECTION).getByRole('combobox', { name: 'Tara — hamısı' });
const clear = async (p) => { const b = p.locator(SECTION).getByRole('button', { name: 'Filtri təmizlə' }); if (await b.count()) { await b.click(); await p.waitForTimeout(400); } };
async function setFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(900);
}
const detail = (p) =>
  p.evaluate(() => {
    const ds = [...document.querySelectorAll('[role="dialog"]')];
    const d = ds.at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const lis = [...d.querySelectorAll('li')];
    const k = lis[0]?.children[0], v = lis[0]?.children[1];
    const kc = k && getComputedStyle(k), vc = v && getComputedStyle(v), rc = lis[0] && getComputedStyle(lis[0]);
    const btn = [...d.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Bağla');
    const bc = btn && getComputedStyle(btn);
    const title = d.querySelector('h2');
    const ov = d.parentElement;
    return {
      n: ds.length,
      overlay: [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().width >= innerWidth - 2).map((e) => getComputedStyle(e).backgroundColor + ' z' + getComputedStyle(e).zIndex).join(', '),
      box: `${Math.round(r.width)}x${Math.round(r.height)}`, x: Math.round(r.x),
      title: title && [title.innerText, getComputedStyle(title).fontSize, getComputedStyle(title).fontWeight],
      rows: lis.map((li) => `${li.children[0].innerText} = ${li.children[1].innerText}`),
      rowSty: rc && [rc.paddingTop + ' ' + rc.paddingRight, rc.gap, rc.borderBottomColor, Math.round(lis[0].getBoundingClientRect().height)],
      kSty: kc && [kc.fontSize, kc.fontWeight, kc.color, kc.flexShrink],
      vSty: vc && [vc.fontSize, vc.fontWeight, vc.color, vc.textAlign],
      tall: lis.map((li) => { const kr = li.children[0].getBoundingClientRect(); const vr = li.children[1].getBoundingClientRect(); return [li.children[0].innerText, Math.round(kr.width), Math.round(kr.height), Math.round(vr.width), Math.round(vr.height)]; }).filter((x) => x[2] > 20 || x[4] > 20),
      btn: bc && [Math.round(btn.getBoundingClientRect().width), Math.round(btn.getBoundingClientRect().height), bc.padding, bc.fontSize, bc.fontWeight, bc.color, bc.borderRadius],
      busy: d.querySelectorAll('[class*="animate-pulse"]').length,
      alert: [...d.querySelectorAll('[role="alert"]')].map((a) => a.innerText),
      focus: document.activeElement?.innerText?.slice(0, 30) ?? null,
    };
  });
const closeDet = async (p) => { await p.getByRole('dialog').last().getByRole('button', { name: 'Bağla' }).click(); await p.waitForTimeout(300); };

try {
  const p = await openApp(browser, '/materials', width, 900, email);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.locator(`${SECTION} tbody tr`).first().waitFor();
  show('S0 head', await p.locator(SECTION).evaluate((cd, s) => {
    const f = new Function('return ' + s)();
    const head = cd.children[0];
    const icon = head.querySelector('svg');
    const t = head.querySelector('h2');
    const sub = head.querySelector('p');
    const cnt = [...head.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText));
    return { card: f(cd, ['borderRadius', 'borderTopColor', 'marginBottom']), head: f(head, ['padding', 'gap', 'borderBottomColor']), icon: f(icon, ['color']), title: f(t, ['fontSize', 'fontWeight', 'color']), sub: f(sub, ['fontSize', 'color']), cnt: cnt && [cnt.innerText, ...Object.values(f(cnt, ['fontSize', 'fontWeight', 'color']))] };
  }, sty.toString()));
  show('S1 filter bar', await p.locator(SECTION).evaluate((cd, s) => {
    const f = new Function('return ' + s)();
    const bar = cd.children[1];
    return { bar: f(bar, ['padding', 'gap', 'backgroundColor', 'borderBottomColor']), ctrls: [...bar.children].map((e) => [e.tagName, e.type || '', ...Object.values(f(e, ['padding', 'fontSize', 'color', 'borderRadius', 'borderTopColor', 'backgroundColor']))]) };
  }, sty.toString()));
  show('S2 th', await p.locator(`${SECTION} table`).evaluate((t, s) => { const f = new Function('return ' + s)(); return [...t.querySelectorAll('th')].map((th) => [th.innerText, ...Object.values(f(th, ['padding', 'fontSize', 'fontWeight', 'color', 'letterSpacing', 'textAlign', 'backgroundColor']))]); }, sty.toString()));
  show('S3 first row td', await p.locator(`${SECTION} tbody tr`).first().evaluate((tr, s) => { const f = new Function('return ' + s)(); return { tr: f(tr, ['borderTopColor', 'cursor']), title: tr.title, td: [...tr.children].map((td) => [td.innerText, ...Object.values(f(td, ['padding', 'fontSize', 'fontWeight', 'color', 'textAlign']))]), chip: f(tr.children[2].querySelector('span'), ['padding', 'fontSize', 'fontWeight', 'borderRadius', 'backgroundColor', 'borderTopColor', 'color', 'display']) }; }, sty.toString()));
  const tr0 = p.locator(`${SECTION} tbody tr`).first();
  await tr0.hover();
  await p.waitForTimeout(200);
  show('S4 row hover bg', await tr0.evaluate((e) => getComputedStyle(e).backgroundColor));
  await p.mouse.move(5, 5);
  show('E0 Quba default', await state(p));
  for (const v of ['   ', '  TA-01  ', 'BIM', 'bim', 'PLASTIK', 'plastik', 'PLASTİK', 'İtki', 'itki', 'İTKİ', 'QUBA', 'bakı', 'BAKI', 'zzz']) {
    await setQ(p, v);
    show(`E1 search «${v}»`, await state(p));
  }
  await setQ(p, '');
  show('E1b search back to empty', await state(p));
  await setQ(p, 'zzz');
  show('S5 clear + empty msg', await p.locator(SECTION).evaluate((sec, s) => { const f = new Function('return ' + s)(); const b = [...sec.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Filtri təmizlə'); const e = [...sec.querySelectorAll('p')].find((d) => d.innerText.trim() === 'Filtrə uyğun qəbz tapılmadı.'); const t = sec.querySelector('table'); return { btn: f(b, ['padding', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'gap', 'cursor']), empty: f(e, ['padding', 'fontSize', 'color', 'textAlign']), emptyAboveTable: e.getBoundingClientRect().bottom <= t.getBoundingClientRect().top + 1, theadShown: !!t.querySelector('thead').offsetParent }; }, sty.toString()));
  await clear(p);
  show('F0 selects Quba', await p.locator(`${SECTION} select`).evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => `${o.value}=${o.text}`))));
  await typeSel(p).selectOption({ label: 'Plastik yeşik' });
  await p.waitForTimeout(450);
  show('F1 Quba type Plastik yeşik', await state(p));
  await setQ(p, 'TA');
  if (width >= 960) {
    await setFarm(p, 'Şamaxı Bağı');
    show('F2 Şamaxı with Quba type + «TA» kept', await state(p));
    show('F2b search value kept', await q(p).inputValue());
    await clear(p);
    show('F3 Şamaxı after clear', await state(p));
    await setFarm(p, 'Quba Bağı');
  }
  await clear(p);
  await setQ(p, 'bim');
  await kindSel(p).selectOption('kocur');
  await p.waitForTimeout(450);
  show('F4 set q bim + kocur', await state(p));
  await p.getByRole('button', { name: 'Anbar', exact: true }).click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(900);
  show('F5 after Anbar → Tara', { ...(await state(p)), q: await q(p).inputValue() });
  await clear(p);
  const dates = p.locator(`${SECTION} input[type="date"]`);
  await dates.nth(0).fill('2026-09-24');
  await dates.nth(1).fill('2026-09-24');
  await p.waitForTimeout(450);
  show('F6 same day 24.09 both ends', await state(p));
  await dates.nth(0).fill('2026-09-25');
  await dates.nth(1).fill('2026-09-01');
  await p.waitForTimeout(450);
  show('F6c reversed 25.09 .. 01.09', await state(p));
  await clear(p);
  show('F6b dates after clear', await dates.evaluateAll((ds) => ds.map((d) => d.value)));
  // Row click, double click, keyboard.
  await p.locator(`${SECTION} tbody tr`).first().dblclick();
  await p.waitForTimeout(600);
  show('K1 dblclick first row', await detail(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('K2 Escape kept', !!(await detail(p)));
  await p.mouse.click(5, 5);
  await p.waitForTimeout(300);
  show('K3 outside click kept', !!(await detail(p)));
  await closeDet(p);
  show('K4 after Bağla', { open: !!(await detail(p)), focus: await p.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.innerText ?? '').slice(0, 20)) });
  await p.keyboard.press('Space');
  await p.waitForTimeout(500);
  show('K5 Space on the focused row', (await detail(p))?.title ?? null);
  if (await detail(p)) await closeDet(p);
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
  show('K6 Tab then Enter', (await detail(p))?.title ?? null);
  if (await detail(p)) await closeDet(p);
  show('K7 focus ring', await p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return [e.tagName, c.outlineStyle, c.outlineColor, c.outlineWidth, c.outlineOffset]; }));
  if (width >= 960) {
    await setFarm(p, 'Bütün bağlar');
    await p.locator(`${SECTION} tbody tr`).first().waitFor();
    await p.waitForTimeout(500);
    show('A0 all', await state(p));
    show('A0b all type options', await typeSel(p).evaluate((s) => [...s.options].map((o) => o.text)));
    show('S6 more button', await p.locator(SECTION).evaluate((sec, s) => { const f = new Function('return ' + s)(); const b = [...sec.querySelectorAll('button')].find((x) => /^Daha çox göstər/.test(x.innerText)); return b && { btn: f(b, ['padding', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'cursor']), wrap: f(b.parentElement, ['padding', 'borderTopColor', 'textAlign']) }; }, sty.toString()));
    await p.locator(SECTION).getByRole('button', { name: /^Daha çox göstər/ }).click();
    await p.waitForTimeout(600);
    show('A1 after more', await state(p));
    const all = await p.locator(`${SECTION} tbody tr`).evaluateAll((trs) => trs.map((e) => [...e.children].map((td) => td.innerText.trim()).join(' · ')));
    show('A2 all rows', all);
    await setQ(p, 'TA');
    show('A3 search «TA» after more (limit kept?)', await state(p));
    await clear(p);
    show('A4 after clear (limit 30)', await state(p));
    await p.locator(SECTION).getByRole('button', { name: /^Daha çox göstər/ }).click();
    await p.waitForTimeout(600);
    const seen = new Set();
    const want = all.map((r) => r.split(' · ')).filter((r) => { if (seen.has(r[2])) return false; seen.add(r[2]); return true; });
    for (const id of ['TA-004', 'TA-007']) if (!want.some((r) => r[0] === id)) want.push([id, 'extra', '']);
    for (const r of want) {
      await p.locator(`${SECTION} tbody tr`, { hasText: r[0] }).first().click();
      await p.getByRole('dialog').getByText('Nə vaxt').waitFor();
      show(`D ${r[0]} ${r[2]}`, await detail(p));
      await closeDet(p);
    }
  } else {
    for (const id of ['TA-015', 'TA-011', 'TA-006', 'TA-014', 'TA-004']) {
      await p.locator(`${SECTION} tbody tr`, { hasText: id }).first().click();
      await p.getByRole('dialog').getByText('Nə vaxt').waitFor();
      show(`D390 ${id}`, await detail(p));
      await closeDet(p);
    }
    show('M390 filter bar', await p.locator(SECTION).evaluate((sec) => { const bar = sec.children[1]; return { h: Math.round(bar.getBoundingClientRect().height), kids: [...bar.children].map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }) }; }));
    show('M390 head', await p.locator(SECTION).evaluate((sec) => { const h = sec.children[0]; return [...h.children].map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }); }));
    show('M390 table', await p.locator(`${SECTION} table`).evaluate((t) => ({ table: Math.round(t.getBoundingClientRect().width), wrap: Math.round(t.parentElement.getBoundingClientRect().width), ox: getComputedStyle(t.parentElement).overflowX })));
    show('M390 scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
  }
} finally {
  await browser.close();
}
