// Gate S3 B11d1 (round 1) «Tara qəbzi» on the prototype: styles measured with computed styles / rects, the point 5
// edge set (empty, 0, invalid, half-filled, hover, disabled, double click, Escape / outside click) and the picker
// behaviour. Quba Bağı, Sahib, owner data. Never resizes a page: one page per width.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-receipt-proto.mjs [width] [write]
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();

const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const vis = (e) => e.offsetParent !== null;
    const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz');
    const err = [...c.querySelectorAll('div')].find((e) => getComputedStyle(e).backgroundColor === 'rgb(254, 242, 242)' && getComputedStyle(e).borderRadius === '9px');
    const bal = [...c.querySelectorAll('div.tnum')].find((e) => /— (anbarda|tərəfdə|hazırda)|Balansı görmək/.test(e.innerText));
    return {
      h: Math.round(c.getBoundingClientRect().height),
      labels: [...c.querySelectorAll('label')].filter(vis).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}`),
      types: [...c.querySelectorAll('select')][1] ? [...[...c.querySelectorAll('select')][1].options].map((o) => o.text) : null,
      typeSel: [...c.querySelectorAll('select')][1] ? `${[...c.querySelectorAll('select')][1].value} idx ${[...c.querySelectorAll('select')][1].selectedIndex}` : null,
      balance: bal ? bal.innerText : null,
      error: err ? err.innerText.trim() : null,
      save: save ? getComputedStyle(save).backgroundColor : null,
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
async function mark(p, label) {
  return p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    const l = [...c.querySelectorAll('label')].find((x) => { const t = x.innerText.trim().replace(/\s+/g, ' '); return t === label || t.startsWith(label + ' '); });
    if (!l) return null;
    let el = l.nextElementSibling;
    if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) el = l.parentElement.querySelector('input, select');
    el.setAttribute('data-pw', '1');
    l.parentElement.setAttribute('data-pwbox', '1');
    return el.tagName;
  }, label);
}
async function field(p, label, value) {
  const tag = await mark(p, label);
  if (!tag) return show(`(no field «${label}»)`, null);
  const el = p.locator('[data-pw="1"]');
  if (tag === 'SELECT') await el.selectOption(value);
  else { await el.fill(value); await el.dispatchEvent('change'); }
  await wait(p, 250);
}
async function pick(p, label, item) {
  if (!(await mark(p, label))) return `(no picker «${label}»)`;
  const input = p.locator('[data-pw="1"]');
  await input.click();
  await wait(p, 250);
  const box = p.locator('[data-pwbox="1"] [data-selbox]');
  const items = await box.locator(':scope > div div').allInnerTexts();
  const hit = box.locator(':scope > div div').filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await card(p).locator('div').first().click({ position: { x: 5, y: 5 } });
  await wait(p, 250);
  return items;
}
const kind = (p, k) => card(p).locator('select').first().selectOption(k).then(() => wait(p));
const type = (p, label) => card(p).locator('select').nth(1).selectOption({ label }).then(() => wait(p));
const open = async (p) => { await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click(); await wait(p); };
const cancel = async (p) => { await card(p).getByRole('button', { name: /^İmtina$/ }).click(); await wait(p); };
const css = (sel) => (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} c ${s.color} bg ${s.backgroundColor} bd ${s.borderTopWidth} ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} cur ${s.cursor} filter ${s.filter}`; };

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  await open(p);

  // M: the shell, header, labels, controls, footer buttons
  show('M overlay', await p.evaluate(() => { const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1); const o = c.parentElement; const s = getComputedStyle(o); const cs = getComputedStyle(c); const r = c.getBoundingClientRect(); return { overlay: `${s.backgroundColor} z ${s.zIndex} pad ${s.padding}`, card: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} rad ${cs.borderRadius} maxH ${cs.maxHeight} pad ${cs.padding} bdT ${cs.borderTopWidth} shadow ${cs.boxShadow}` }; }));
  show('M head', await p.evaluate(() => { const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1); const h = c.firstElementChild; const s = (e) => { const x = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${x.fontSize}/${x.fontWeight} c ${x.color} bg ${x.backgroundColor} rad ${x.borderRadius}`; }; const icon = h.querySelector('span'); return { icon: s(icon), svg: s(icon.querySelector('svg') ?? icon.firstElementChild), title: s(h.querySelector('div > div')), sub: s(h.querySelector('div > div + div')), headBorder: getComputedStyle(h).borderBottom }; }));
  show('M labels', await p.evaluate(() => { const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1); return [...c.querySelectorAll('label')].filter((l) => l.offsetParent).map((l) => { const s = getComputedStyle(l); const star = l.querySelector('span'); const r = l.getBoundingClientRect(); return `${l.innerText.trim()} @${Math.round(r.x)},${Math.round(r.y)} ${s.fontSize}/${s.fontWeight} ${s.color} mb ${s.marginBottom}${star ? ` star ${getComputedStyle(star).color}` : ''}`; }); }));
  show('M controls', await p.evaluate(() => { const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1); return [...c.querySelectorAll('input, select')].filter((e) => e.offsetParent).map((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName}/${e.type} @${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize} c ${s.color} pad ${s.padding} bd ${s.borderTopColor} rad ${s.borderRadius} ph «${e.placeholder ?? ''}»`; }); }));
  const btnCss = (name) => card(p).getByRole('button', { name }).evaluate(css());
  show('M İmtina', await btnCss(/^İmtina$/));
  show('M save off', await btnCss('Qəbzi yaz'));
  await card(p).getByRole('button', { name: /^İmtina$/ }).hover();
  await wait(p, 250);
  show('M İmtina hover', await btnCss(/^İmtina$/));
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).hover();
  await wait(p, 250);
  show('M save off hover', await btnCss('Qəbzi yaz'));
  // a disabled click writes nothing and keeps the form
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p);
  show('E disabled click', { open: !!(await state(p)), toasts: await toasts(p) });

  // E1 Say edge set
  for (const v of ['', '0', '-3', '0.0001', '1e2', '2.5']) {
    await field(p, 'Say', v);
    const s = await state(p);
    show(`E1 Say «${v}»`, { balance: s.balance, error: s.error, value: await p.evaluate(() => [...[...document.querySelectorAll('div.agri-modal-card')].at(-1).querySelectorAll('div.tnum')].find((e) => /^Dəyər/.test(e.innerText))?.innerText ?? null) });
  }
  await field(p, 'Say', '1');
  await pick(p, 'Hara', 'Fermer dostu');
  show('E1 ok', await state(p));
  await card(p).getByRole('button', { name: 'Qəbzi yaz' }).hover();
  await wait(p, 250);
  show('M save on hover', await btnCss('Qəbzi yaz'));
  await p.mouse.move(2, 2);
  await wait(p, 250);
  show('M save on', await btnCss('Qəbzi yaz'));

  // E5 the «Hara» picker: focus, query, no match, fold, current item, Escape, clear
  await mark(p, 'Hara');
  const hara = p.locator('[data-pw="1"]');
  await hara.click();
  await wait(p, 250);
  show('E5 focus list', await p.evaluate(() => { const b = document.querySelector('[data-pwbox="1"] [data-selbox] > div:last-child'); if (!b) return null; const s = getComputedStyle(b); const r = b.getBoundingClientRect(); const it = [...b.querySelectorAll('div')]; const cur = it.find((d) => d.innerText.trim() === 'Fermer dostu'); const other = it.find((d) => d.innerText.trim() && d !== cur && !d.querySelector('div')); return { box: `${Math.round(r.width)}x${Math.round(r.height)} top ${Math.round(r.y)} bd ${s.borderTopColor} rad ${s.borderRadius} shadow ${s.boxShadow} maxH ${s.maxHeight}`, n: it.filter((d) => !d.querySelector('div')).length, cur: cur ? `${getComputedStyle(cur).backgroundColor} ${getComputedStyle(cur).color} ${getComputedStyle(cur).fontWeight} pad ${getComputedStyle(cur).padding} ${getComputedStyle(cur).fontSize}` : null, other: other ? `${other.innerText} ${getComputedStyle(other).color} ${getComputedStyle(other).fontWeight} pad ${getComputedStyle(other).padding} ${getComputedStyle(other).fontSize} bdT ${getComputedStyle(other).borderTopColor}` : null, inputValue: document.querySelector('[data-pw="1"]').value }; }));
  await hara.fill('xyz');
  await hara.dispatchEvent('change');
  await wait(p, 250);
  show('E5 no match', await p.evaluate(() => { const b = document.querySelector('[data-pwbox="1"] [data-selbox] > div:last-child'); if (!b) return null; const e = [...b.querySelectorAll('div')].filter((d) => !d.querySelector('div')).at(-1) ?? b; const s = getComputedStyle(e); return `${b.innerText.trim()} | ${s.fontSize} ${s.color} pad ${s.padding}`; }));
  await mark(p, 'Hara');
  await p.locator('[data-pw="1"]').fill('baki');
  await p.locator('[data-pw="1"]').dispatchEvent('change');
  await wait(p, 250);
  show('E5 fold «baki»', await p.evaluate(() => document.querySelector('[data-pwbox="1"] [data-selbox] > div:last-child')?.innerText.split('\n') ?? null));
  await p.keyboard.press('Escape');
  await wait(p, 250);
  show('E5 after Escape in list', { modal: !!(await state(p)), listOpen: await p.evaluate(() => !!document.querySelector('[data-pwbox="1"] [data-selbox] > div:last-child div')), haraValue: await p.evaluate(() => document.querySelector('[data-pw="1"]')?.value) });
  await card(p).locator('label').first().click();
  await wait(p, 250);
  show('E5 after click elsewhere in card', { listOpen: await p.evaluate(() => !!document.querySelector('[data-pwbox="1"] [data-selbox] > div:last-child div')), state: await state(p) });
  // clear «×»
  await mark(p, 'Hara');
  show('E5 clear button', await p.evaluate(() => { const b = document.querySelector('[data-pwbox="1"] [data-selbox] button[title="Təmizlə"]'); if (!b) return null; const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} c ${s.color} rad ${s.borderRadius} ${s.fontSize}`; }));
  await p.locator('[data-pwbox="1"] [data-selbox] button[title="Təmizlə"]').click();
  await wait(p, 250);
  show('E5 after clear', await state(p));
  // focus + Tab without typing
  await mark(p, 'Haradan');
  await p.locator('[data-pw="1"]').focus();
  await wait(p, 200);
  await p.keyboard.press('Tab');
  await wait(p, 250);
  show('E12 Haradan focus+Tab', { state: await state(p), openLists: await p.evaluate(() => [...document.querySelectorAll('[data-selbox] > div:last-child')].filter((d) => d.querySelector('div')).length) });
  await card(p).locator('label').first().click();
  await wait(p, 200);

  // E8 gonder: «Haradan» = another farm → the type list of that farm
  await pick(p, 'Haradan', 'Şamaxı Bağı');
  show('E8 gonder from Şamaxı', await state(p));
  await pick(p, 'Haradan', 'Test');
  show('E8 gonder from Test', await state(p));
  await pick(p, 'Haradan', 'Quba Bağı');

  // E4 deposit typed on gonder, kept on qayit, hidden at a party without an open deposit
  await field(p, 'Depozit', '5');
  await kind(p, 'qayit');
  show('E4 qayit holders', await pick(p, 'Haradan', ''));
  for (const party of ['Bakı Marketləri ASC', 'Fermer dostu']) {
    await pick(p, 'Haradan', party);
    show(`E4 qayit from ${party} (deposit 5 typed on gonder)`, await state(p));
  }
  await field(p, 'Depozit', '-5');
  show('E4 deposit -5', await state(p));
  await field(p, 'Depozit', '0');
  show('E4 deposit 0', await state(p));
  await field(p, 'Depozit', '40.004');
  show('E4 deposit 40.004', await state(p));
  await field(p, 'Depozit', '40.01');
  show('E4 deposit 40.01', await state(p));
  await field(p, 'Depozit', '');

  // E3 itki note
  await kind(p, 'itki');
  await pick(p, 'Haradan', 'Quba Bağı');
  for (const v of ['ab', '  ab  ', 'abc']) { await field(p, 'İtki səbəbi', v); show(`E3 note «${v}»`, (await state(p)).error); }
  show('E3 itki label', await p.evaluate(() => { const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1); const l = [...c.querySelectorAll('label')].find((x) => /İtki/.test(x.innerText)); return l ? `${l.innerHTML}` : null; }));

  // E6 kocur from = to; E7 alis Hara cleared
  await kind(p, 'kocur');
  await pick(p, 'Hara', 'Quba Bağı');
  show('E6 kocur Quba → Quba', await state(p));
  await kind(p, 'alis');
  show('E7 alis default', await state(p));
  await mark(p, 'Hara');
  await p.locator('[data-pwbox="1"] [data-selbox] button[title="Təmizlə"]').click();
  await wait(p, 250);
  show('E7 alis Hara cleared', await state(p));
  await pick(p, 'Hara', 'Şamaxı Bağı');
  show('E7 alis Hara Şamaxı', await state(p));
  // Escape / outside click on the modal
  await p.keyboard.press('Escape');
  await wait(p);
  await p.mouse.click(4, 450);
  await wait(p);
  show('E Escape + outside', !!(await state(p)));
  await cancel(p);

  if (write) {
    // double click on an enabled save: how many receipts
    await wait(p, 1500);
    const count = () => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('agriUser') || '{}').userTaraMoves?.length ?? null; } catch { return null; } });
    const keys = await p.evaluate(() => Object.keys(localStorage).filter((k) => /agri/i.test(k)));
    show('W keys', keys);
    await open(p);
    await field(p, 'Say', '1');
    await pick(p, 'Hara', 'Fermer dostu');
    await field(p, 'Depozit', '-5');
    const before = await p.evaluate(() => document.querySelectorAll('tr.agri-row').length);
    await card(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    await wait(p, 700);
    show('W dblclick toasts', await toasts(p));
    show('W rows before / after', [before, await p.evaluate(() => document.querySelectorAll('tr.agri-row').length)]);
    show('W top rows', await p.evaluate(() => [...document.querySelectorAll('tr.agri-row')].slice(0, 2).map((e) => [...e.children].map((t) => t.innerText).join(' | '))));
    show('W modal open', !!(await state(p)));
  }

  // no active type in a farm: the toast
  for (const farm of ['QA-Bağ', 'QA-SEZON-2']) {
    await protoFarm(p, farm);
    await wait(p, 500);
    show(`N ${farm} farm button`, await p.evaluate(() => [...document.querySelectorAll('header button')].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 4)));
    await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
    await wait(p, 300);
    show(`N ${farm} no type`, { toasts: await toasts(p), form: await p.evaluate(() => [...document.querySelectorAll('div.agri-modal-card')].map((c) => c.innerText.slice(0, 60))) });
    if (await state(p)) await cancel(p);
  }
} finally {
  await browser.close();
}
