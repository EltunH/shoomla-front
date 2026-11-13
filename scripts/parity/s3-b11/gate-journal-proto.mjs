// Gate S3 B11c (round 1), prototype: «Qəbz jurnalı» (P:3103-3158, P:11575-11589, P:11756-11766) and «Tara qəbzi — {id}»
// (P:6427-6447, P:11590-11609) with the owner data: styles, filter edges, farm switch / tab change with filters set,
// the limit after «Daha çox göstər», each receipt kind's detail, Escape / outside click / double click.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-proto.mjs [width]
// Read-only: it types into filters, switches farms and opens / closes the detail; nothing is saved.
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const card = (p) =>
  p.evaluateHandle(() => [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText)).parentElement.parentElement);
const sty = (e, props) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { box: `${Math.round(r.width)}x${Math.round(r.height)}` }; for (const k of props) o[k] = c[k]; return o; };
const state = (p) =>
  p.evaluate(() => {
    const rows = [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent);
    return {
      cnt: [...document.querySelectorAll('span')].find((s) => / qəbz$/.test(s.innerText))?.innerText,
      n: rows.length,
      ids: rows.map((e) => e.children[0].innerText).slice(0, 12),
      empty: [...document.querySelectorAll('div')].find((d) => /^(Filtrə uyğun qəbz tapılmadı\.|Qəbz yoxdur\.)$/.test(d.innerText.trim()))?.innerText ?? null,
      clear: !![...document.querySelectorAll('button')].find((b) => b.offsetParent && b.innerText.trim() === 'Filtri təmizlə'),
      more: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^Daha çox göstər/.test(b.innerText)).map((b) => b.innerText)[0] ?? null,
      sels: [...document.querySelectorAll('select')].filter((s) => s.offsetParent && [...s.options].some((o) => /^(Növ|Tara) — hamısı$/.test(o.text) && o.value === '') && (s.options[1]?.value === 'alis' || s.options[0].text === 'Tara — hamısı')).map((s) => `${s.value}|idx ${s.selectedIndex}|shown «${s.selectedIndex >= 0 ? s.options[s.selectedIndex].text : ''}»`),
    };
  });
const q = (p) => p.locator('input[placeholder="axtar: №, növ, tərəf, qeyd…"]');
const setQ = async (p, v) => { await q(p).fill(v); await q(p).dispatchEvent('change'); await p.waitForTimeout(350); };
const jSel = (p, first) => (first === 'Tara — hamısı' ? p.locator('select').filter({ hasText: 'Tara — hamısı' }) : p.locator('select').filter({ has: p.locator('option[value="sayim"]') })).first();
const clear = async (p) => { const b = p.getByRole('button', { name: 'Filtri təmizlə' }); if (await b.count()) { await b.click(); await p.waitForTimeout(300); } };
async function setFarm(p, name) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(400); }
  await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı|Şamaxı Bağı|Test|QA-Bağ|qa-bağ|QA-SEZON|QA-SEZON-2|Bütün bağlar)$/ }) }).first().click();
  await p.waitForTimeout(300);
  await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: new RegExp(`^${name}$`) }) }).first().click();
  await p.waitForTimeout(700);
  if (width < 960) await p.keyboard.press('Escape');
}
const detail = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')].filter((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && e.offsetParent !== undefined && /Tara qəbzi — /.test(e.innerText) && e.getBoundingClientRect().width >= innerWidth - 2; }).at(-1);
    if (!ov) return null;
    const cardEl = ov.firstElementChild;
    const r = cardEl.getBoundingClientRect();
    const rowEls = [...cardEl.querySelectorAll('div')].filter((d) => d.children.length === 2 && d.children[0].tagName === 'SPAN' && d.children[1].tagName === 'SPAN' && getComputedStyle(d).justifyContent === 'space-between');
    const k = rowEls[0]?.children[0], v = rowEls[0]?.children[1];
    const kc = k && getComputedStyle(k), vc = v && getComputedStyle(v), rc = rowEls[0] && getComputedStyle(rowEls[0]);
    const btn = [...cardEl.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Bağla');
    const bc = btn && getComputedStyle(btn);
    const title = [...cardEl.querySelectorAll('div')].find((d) => /^Tara qəbzi — /.test(d.innerText.trim()) && d.children.length === 0);
    return {
      n: document.querySelectorAll('div').length && [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /Tara qəbzi — /.test(e.innerText) && e.getBoundingClientRect().width >= innerWidth - 2).length,
      overlay: getComputedStyle(ov).backgroundColor, z: getComputedStyle(ov).zIndex,
      box: `${Math.round(r.width)}x${Math.round(r.height)}`, x: Math.round(r.x),
      title: title && [title.innerText, getComputedStyle(title).fontSize, getComputedStyle(title).fontWeight],
      rows: rowEls.map((d) => `${d.children[0].innerText} = ${d.children[1].innerText}`),
      rowSty: rc && [rc.padding, rc.gap, rc.borderBottomColor, Math.round(rowEls[0].getBoundingClientRect().height)],
      kSty: kc && [kc.fontSize, kc.fontWeight, kc.color, kc.flexShrink, Math.round(k.getBoundingClientRect().width)],
      vSty: vc && [vc.fontSize, vc.fontWeight, vc.color, vc.textAlign],
      longest: rowEls.map((d) => { const kr = d.children[0].getBoundingClientRect(); const vr = d.children[1].getBoundingClientRect(); return [d.children[0].innerText, Math.round(kr.width), Math.round(kr.height), Math.round(vr.width), Math.round(vr.height)]; }).filter((x) => x[2] > 20 || x[4] > 20),
      btn: bc && [Math.round(btn.getBoundingClientRect().width), Math.round(btn.getBoundingClientRect().height), bc.padding, bc.fontSize, bc.fontWeight, bc.color, bc.borderRadius],
    };
  });
const closeDet = async (p) => { await p.getByRole('button', { name: 'Bağla' }).last().click(); await p.waitForTimeout(300); };

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(700);
  const c = await card(p);
  show('S0 head', await c.evaluate((cd, sty) => {
    const f = new Function('return ' + sty)();
    const head = cd.children[0];
    const icon = head.querySelector('svg, i');
    const t = head.querySelector('div > div');
    const sub = t.nextElementSibling;
    const cnt = head.querySelector('span.tnum');
    return { card: f(cd, ['borderRadius', 'borderTopColor', 'marginBottom']), head: f(head, ['padding', 'gap', 'borderBottomColor']), icon: icon && f(icon, ['color']), title: f(t, ['fontSize', 'fontWeight', 'color']), sub: f(sub, ['fontSize', 'color']), cnt: [cnt.innerText, ...Object.values(f(cnt, ['fontSize', 'fontWeight', 'color']))] };
  }, sty.toString()));
  show('S1 filter bar', await c.evaluate((cd, sty) => {
    const f = new Function('return ' + sty)();
    const bar = cd.children[1];
    return { bar: f(bar, ['padding', 'gap', 'backgroundColor', 'borderBottomColor']), ctrls: [...bar.children].filter((e) => e.offsetParent).map((e) => [e.tagName, e.type || '', ...Object.values(f(e, ['padding', 'fontSize', 'color', 'borderRadius', 'borderTopColor', 'backgroundColor']))]) };
  }, sty.toString()));
  show('S2 th', await p.evaluate((sty) => { const f = new Function('return ' + sty)(); const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText)); return [...t.querySelectorAll('th')].map((th) => [th.innerText, ...Object.values(f(th, ['padding', 'fontSize', 'fontWeight', 'color', 'letterSpacing', 'textAlign', 'backgroundColor']))]); }, sty.toString()));
  show('S3 first row td', await p.evaluate((sty) => { const f = new Function('return ' + sty)(); const tr = [...document.querySelectorAll('tr.agri-row')].find((e) => e.offsetParent); return { tr: f(tr, ['borderTopColor', 'cursor']), title: tr.title, td: [...tr.children].map((td) => [td.innerText, ...Object.values(f(td, ['padding', 'fontSize', 'fontWeight', 'color', 'textAlign']))]), chip: f(tr.children[2].querySelector('span'), ['padding', 'fontSize', 'fontWeight', 'borderRadius', 'backgroundColor', 'borderTopColor', 'color', 'display']) }; }, sty.toString()));
  const tr0 = p.locator('tr.agri-row').first();
  await tr0.hover();
  await p.waitForTimeout(200);
  show('S4 row hover bg', await tr0.evaluate((e) => getComputedStyle(e).backgroundColor));
  await p.mouse.move(5, 5);
  show('E0 Quba default', await state(p));
  // Search edges: spaces, case, Azerbaijani letters.
  for (const v of ['   ', '  TA-01  ', 'BIM', 'bim', 'PLASTIK', 'plastik', 'İtki', 'itki', 'İTKİ', 'QUBA', 'zzz']) {
    await setQ(p, v);
    show(`E1 search «${v}»`, await state(p));
  }
  await setQ(p, '');
  show('E1b search back to empty', await state(p));
  // Clear button style (with a search set).
  await setQ(p, 'zzz');
  show('S5 clear + empty msg', await p.evaluate((sty) => { const f = new Function('return ' + sty)(); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.innerText.trim() === 'Filtri təmizlə'); const e = [...document.querySelectorAll('div')].find((d) => d.innerText.trim() === 'Filtrə uyğun qəbz tapılmadı.'); const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText)); return { btn: f(b, ['padding', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'gap', 'cursor']), empty: f(e, ['padding', 'fontSize', 'color', 'textAlign']), emptyAboveTable: e.getBoundingClientRect().bottom <= t.getBoundingClientRect().top + 1, theadShown: !!t.querySelector('thead').offsetParent }; }, sty.toString()));
  await clear(p);
  show('F0 selects Quba', await p.evaluate(() => [...document.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => [...s.options].map((o) => `${o.value}=${o.text}`))));
  // Type of Quba set, then switch to Şamaxı Bağı (a type of another farm), then «Filtri təmizlə».
  const tSel = jSel(p, 'Tara — hamısı');
  const tOpts = await tSel.evaluate((s) => [...s.options].map((o) => [o.value, o.text]));
  const quba = tOpts.find((o) => o[1] === 'Plastik yeşik') ?? tOpts[1];
  await tSel.selectOption(quba[0]);
  await p.waitForTimeout(350);
  show(`F1 Quba type ${quba[1]}`, await state(p));
  await setQ(p, 'TA');
  if (width >= 960) {
    await setFarm(p, 'Şamaxı Bağı');
    show('F2 Şamaxı with Quba type + «TA» kept', await state(p));
    show('F2b search value kept', await q(p).inputValue());
    await clear(p);
    show('F3 Şamaxı after clear', await state(p));
    await setFarm(p, 'Quba Bağı');
  }
  // Tab change with filters set: Anbar and back.
  await setQ(p, 'bim');
  await jSel(p, 'Növ — hamısı').selectOption('kocur');
  await p.waitForTimeout(300);
  show('F4 set q bim + kocur', await state(p));
  await p.getByRole('button', { name: /^Anbar$/ }).first().click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(600);
  show('F5 after Anbar → Tara', { ...(await state(p)), q: await q(p).inputValue() });
  await clear(p);
  // Dates.
  const dates = p.locator('input[type="date"]');
  await dates.nth(0).fill('2026-09-24'); await dates.nth(0).dispatchEvent('change');
  await dates.nth(1).fill('2026-09-24'); await dates.nth(1).dispatchEvent('change');
  await p.waitForTimeout(300);
  show('F6 same day 24.09 both ends', await state(p));
  await clear(p);
  show('F6b dates after clear', await dates.evaluateAll((ds) => ds.map((d) => d.value)));
  // Row click, keyboard, double click, detail per kind.
  await p.locator('tr.agri-row').first().dblclick();
  await p.waitForTimeout(400);
  show('K1 dblclick first row', await detail(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('K2 Escape kept', !!(await detail(p)));
  await p.mouse.click(5, 5);
  await p.waitForTimeout(300);
  show('K3 outside click kept', !!(await detail(p)));
  await closeDet(p);
  show('K4 after Bağla', !!(await detail(p)));
  await p.locator('tr.agri-row').first().focus().catch(() => {});
  show('K5 row tabIndex / focusable', await p.locator('tr.agri-row').first().evaluate((e) => [e.tabIndex, document.activeElement === e]));
  if (width >= 960) {
    await setFarm(p, 'Bütün bağlar');
    show('A0 all', await state(p));
    show('A0b all type options', await jSel(p, 'Tara — hamısı').evaluate((s) => [...s.options].map((o) => o.text)));
    show('S6 more button', await p.evaluate((sty) => { const f = new Function('return ' + sty)(); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^Daha çox göstər/.test(x.innerText)); return b && { btn: f(b, ['padding', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius']), wrap: f(b.parentElement, ['padding', 'borderTopColor', 'textAlign']) }; }, sty.toString()));
    await p.getByRole('button', { name: /^Daha çox göstər/ }).click();
    await p.waitForTimeout(400);
    show('A1 after more', await state(p));
    const all = await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].filter((e) => e.offsetParent).map((e) => [...e.children].map((td) => td.innerText.trim()).join(' · ')));
    show('A2 all rows', all);
    // Limit kept on a filter change after «Daha çox göstər» (P:11765 resets only on clear).
    await setQ(p, 'TA');
    show('A3 search «TA» after more (limit 60 kept?)', await state(p));
    await clear(p);
    show('A4 after clear (limit 30)', await state(p));
    // Detail per kind: first row of each kind label, plus a «Qaytarma» row.
    const seen = new Set();
    const want = all.map((r) => r.split(' · ')).filter((r) => { const k = r[2]; if (seen.has(k)) return false; seen.add(k); return true; });
    await p.getByRole('button', { name: /^Daha çox göstər/ }).click().catch(() => {});
    await p.waitForTimeout(300);
    for (const r of want) {
      await p.locator('tr.agri-row', { hasText: r[0] }).first().click();
      await p.waitForTimeout(350);
      show(`D ${r[0]} ${r[2]}`, await detail(p));
      await closeDet(p);
    }
  } else {
    await p.locator('tr.agri-row').first().click();
    await p.waitForTimeout(350);
    show('D390 first', await detail(p));
    await closeDet(p);
    show('M390 filter bar', await p.evaluate(() => { const bar = document.querySelector('input[placeholder="axtar: №, növ, tərəf, qeyd…"]').parentElement; return { h: Math.round(bar.getBoundingClientRect().height), kids: [...bar.children].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }) }; }));
    show('M390 scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
  }
} finally {
  await browser.close();
}
