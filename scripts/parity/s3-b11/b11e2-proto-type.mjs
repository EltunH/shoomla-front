// S3 B11e2 on the prototype: the type form «Yeni tara növü · {farm}» / «Tara növü — redaktə · {farm}» with its edge
// inputs (name, duplicate, similar material, unit, price, life, init), Escape / outside click, double click, the saves
// and «Bütün bağlar». Quba Bağı, Sahib, owner data. Map: wiki/prototype/Materials Tara Modals Logic.md §6, §0.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/b11e2-proto-type.mjs [width] [write]
// `write` saves types; the writes go to this page's localStorage only.
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();

/** The top modal card: box, text lines, labels, inputs and selects with their styles, buttons. */
const modal = (p, deep = false) =>
  p.evaluate((deep) => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    const sty = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return `${Math.round(q.width)}x${Math.round(q.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius}`; };
    const o = {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type}${i.min ? ' min=' + i.min : ''} «${i.value}» ph «${i.placeholder}»`),
      selects: [...c.querySelectorAll('select')].filter(vis).map((s) => `${s.value}: ${[...s.options].map((x) => x.text).join(' / ')}`),
      save: (() => { const b = [...c.querySelectorAll('button')].filter(vis).at(-1); const s = getComputedStyle(b); return `${b.innerText.trim()} ${s.backgroundColor} ${s.cursor}`; })(),
    };
    if (deep) {
      const icon = c.querySelector('span');
      o.cardStyle = `pad ${getComputedStyle(c).padding} bt ${getComputedStyle(c).borderTopWidth} rad ${getComputedStyle(c).borderRadius} anim ${getComputedStyle(c).animationName}`;
      o.icon = `${sty(icon)} svg ${icon.querySelector('svg') ? getComputedStyle(icon.querySelector('svg')).color : '-'}`;
      o.title = sty(c.querySelector('span').nextElementSibling);
      o.labels = [...c.querySelectorAll('label')].filter(vis).map((l) => `${l.innerText.trim()} ${sty(l)}`);
      o.fields = [...c.querySelectorAll('input, select')].filter(vis).map((i) => `${i.tagName}${i.className ? '.' + i.className : ''} ${sty(i)}`);
      o.small = [...c.querySelectorAll('div')].filter((d) => vis(d) && d.children.length === 0 && d.innerText.trim()).map((d) => `${d.innerText.trim().slice(0, 60)} | ${sty(d)} lh ${getComputedStyle(d).lineHeight} m ${getComputedStyle(d).margin}`);
      o.buttons = [...c.querySelectorAll('button')].filter(vis).map((b) => `${b.innerText.trim()} ${sty(b)} ${getComputedStyle(b).cursor}`);
      const grids = [...c.querySelectorAll('div')].filter((d) => getComputedStyle(d).display === 'grid');
      o.grids = grids.map((g) => getComputedStyle(g).gridTemplateColumns);
    }
    return o;
  }, deep);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => { const s = getComputedStyle(e.firstElementChild || e); return `${e.innerText.replace(/\n+/g, ' ').trim()} | ${s.backgroundColor} ${s.color} ${s.borderTopColor}`; }).filter((t) => !t.startsWith(' |')));
/** Fill a field of the top card by its label (or the similar-reason / new-unit input by placeholder), then fire change. */
async function field(p, label, value) {
  const tag = await p.evaluate((label) => {
    document.querySelectorAll('[data-pw]').forEach((e) => e.removeAttribute('data-pw'));
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    let el = [...c.querySelectorAll('input')].find((i) => i.placeholder === label);
    if (!el) {
      const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim().replace(/\s+/g, ' ') === label);
      if (!l) return null;
      el = l.nextElementSibling;
      if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) el = l.parentElement.querySelector('input, select');
    }
    el.setAttribute('data-pw', '1');
    return el.tagName;
  }, label);
  if (!tag) { show(`(no field «${label}»)`, null); return; }
  const el = p.locator('[data-pw="1"]');
  if (tag === 'SELECT') await el.selectOption(value);
  else {
    // type=number: type the keys, so the browser drops what it does not accept (as a user typing).
    const isNum = await el.evaluate((e) => e.type === 'number');
    await el.fill('');
    if (isNum && !/^-?\d*\.?\d*$/.test(value)) { await el.click(); await p.keyboard.type(value); } else await el.fill(value);
    await el.dispatchEvent('change');
  }
  await wait(p, 250);
}
const value = (p, label) => p.evaluate((label) => {
  const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
  const l = [...c.querySelectorAll('label')].find((x) => x.innerText.trim().replace(/\s+/g, ' ') === label);
  return l ? (l.nextElementSibling ?? l.parentElement.querySelector('input')).value : null;
}, label);
const typeRow = (p, name) => p.locator('[title="Harada nə qədər — klik"]').filter({ hasText: name }).first();
const types = (p) => p.evaluate(() => [...document.querySelectorAll('[title="Harada nə qədər — klik"]')].map((e) => e.innerText.replace(/\n+/g, ' · ')));
const journalTop = (p, n = 2) => p.evaluate((n) => [...document.querySelectorAll('tr.agri-row')].slice(0, n).map((e) => [...e.children].map((t) => t.innerText).join(' | ')), n);
const stored = (p, name) => p.evaluate((name) => { const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return { types: (u.userTaraTypes || []).filter((t) => t.name === name), units: (u.userRegUnits || []).map((x) => x.name), audit: (u.userAudit || []).slice(0, 2).map((a) => `${a.action}: ${a.diff}`) }; }, name);

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);

  // H. header button and the row buttons
  show('H0 header Tara növü', await p.getByRole('button', { name: /^Tara növü$/ }).evaluate((b) => { const s = getComputedStyle(b); const q = b.getBoundingClientRect(); return `${Math.round(q.width)}x${Math.round(q.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} gap ${s.gap} svg ${Math.round(b.querySelector("svg").getBoundingClientRect().width)}`; }));
  show('H1 pencil', await typeRow(p, 'Plastik yeşik').locator('button[title="Redaktə"]').evaluate((b) => { const s = getComputedStyle(b); const q = b.getBoundingClientRect(); return `${Math.round(q.width)}x${Math.round(q.height)} bd ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} svg ${Math.round(b.querySelector('svg').getBoundingClientRect().width)} ${getComputedStyle(b.querySelector('svg')).color}`; }));
  show('H2 types', await types(p));

  // N. new type
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p);
  show('N0 new open', await modal(p, true));
  await p.keyboard.press('Escape');
  await wait(p);
  show('N0 after Escape open', !!(await modal(p)));
  await p.mouse.click(4, 450);
  await wait(p);
  show('N0 after outside click open', !!(await modal(p)));
  for (const v of ['', ' ', 'a', ' a ', 'ab', 'Bim', 'bim', 'BİM', 'Bım', 'B-i-m', 'Bim 2', 'plastik yesik', 'Taxta  palet', 'QA-Bim', 'dwadsaw']) {
    await field(p, 'Ad *', v);
    const m = await modal(p);
    show(`N1 name «${v}»`, { warn: m.text.filter((t) => /artıq var/.test(t)), save: m.save, inputs: m.inputs.length });
  }
  await field(p, 'Ad *', 'Bim');
  show('N1 dup line', (await modal(p, true)).small.filter((t) => /artıq var/.test(t)));
  for (const v of ['Anker qutusu', 'Yeni test yeşiyi', 'Plastik qutu', 'Taxta yeşik', 'Kran', 'Gübrə qabı']) {
    await field(p, 'Ad *', v);
    const m = await modal(p, true);
    show(`N2 similar «${v}»`, { warn: m.text.filter((t) => /artıq var/.test(t)), save: m.save, fields: m.fields.length, simBox: v === 'Anker qutusu' ? await p.evaluate(() => { const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1); const b = [...c.querySelectorAll('div')].find((d) => getComputedStyle(d).backgroundColor === 'rgb(255, 251, 235)'); if (!b) return null; const s = getComputedStyle(b); const t = getComputedStyle(b.firstElementChild); const i = b.querySelector('input'); const si = getComputedStyle(i); return `box bd ${s.borderTopColor} rad ${s.borderRadius} pad ${s.padding} m ${s.margin} | text ${t.fontSize} ${t.color} lh ${t.lineHeight} mb ${t.marginBottom} | input ${Math.round(i.getBoundingClientRect().height)} bd ${si.borderTopColor} ${si.fontSize} pad ${si.padding}`; }) : undefined });
  }
  await field(p, 'Ad *', 'Anker qutusu');
  for (const v of ['', 'ab', '  ab ', 'abc']) {
    await field(p, 'səbəb (məs. dövriyyədəki yeşiklər — anbardakı satış üçündür)', v);
    show(`N3 similar reason «${v}»`, (await modal(p)).save);
  }
  await field(p, 'Ad *', 'Bim');
  show('N3b dup hides similar', (await modal(p)).inputs.length);
  await field(p, 'Ad *', 'Yeni B11e2 yeşik');
  show('N3c name without match', { text: (await modal(p)).text.filter((t) => /artıq var/.test(t)), save: (await modal(p)).save });
  // unit
  show('N4 units', (await modal(p)).selects);
  await field(p, 'Vahid', '__new');
  show('N4 new unit', await modal(p, true));
  for (const v of ['', '  ', 'qutu']) {
    await field(p, 'yeni vahid adı', v);
    show(`N4 new unit «${v}»`, (await modal(p)).save);
  }
  await field(p, 'Vahid', 'dəst');
  show('N4 back to dəst', { inputs: (await modal(p)).inputs, save: (await modal(p)).save });
  await field(p, 'Vahid', '__new');
  show('N4 new unit again (typed value kept?)', (await modal(p)).inputs);
  await field(p, 'Vahid', 'ədəd');
  // price, life, init
  for (const v of ['', '0', '-2', '1.5', '1,5', 'abc']) {
    await field(p, 'Qiymət (₼/vahid)', v);
    show(`N5 price «${v}»`, { value: await value(p, 'Qiymət (₼/vahid)'), save: (await modal(p)).save });
  }
  await field(p, 'Qiymət (₼/vahid)', '');
  for (const v of ['', '0', '-1', '1.5', 'abc']) {
    await field(p, 'Ömür (il)', v);
    show(`N6 life «${v}»`, { value: await value(p, 'Ömür (il)'), save: (await modal(p)).save });
  }
  await field(p, 'Ömür (il)', '5');
  for (const [init, price] of [['5', ''], ['5', '0'], ['5', '-2'], ['5', '2'], ['-3', ''], ['-3', '2'], ['0', ''], ['1.5', ''], ['1.5', '2'], ['', '']]) {
    await field(p, 'Qiymət (₼/vahid)', price);
    await field(p, 'İlkin qalıq (say)', init);
    const m = await modal(p, true);
    show(`N7 init «${init}» price «${price}»`, { need: m.small.filter((t) => /İlkin qalıq üçün/.test(t)), save: m.save });
  }
  // double click on a grey save does nothing; the note
  await field(p, 'Ad *', 'a');
  await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(p);
  show('N8 grey save click: open, toasts', { open: !!(await modal(p)), toasts: await toasts(p) });
  await card(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);
  show('N9 İmtina closed', !(await modal(p)));
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p);
  show('N9 reopen is empty', (await modal(p)).inputs);
  if (write) {
    // W1: new type with a new unit, price, life 0, init 5, similar reason; double click
    await field(p, 'Ad *', 'Yeni test yeşiyi');
    await field(p, 'səbəb (məs. dövriyyədəki yeşiklər — anbardakı satış üçündür)', 'dövriyyə');
    await field(p, 'Vahid', '__new');
    await field(p, 'yeni vahid adı', 'qutu');
    await field(p, 'Qiymət (₼/vahid)', '2');
    await field(p, 'Ömür (il)', '0');
    await field(p, 'İlkin qalıq (say)', '5');
    await field(p, 'Qeyd', ' test qeyd ');
    await card(p).getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(p, 600);
    show('W1 toasts', await toasts(p));
    show('W1 open', !!(await modal(p)));
    show('W1 stored', await stored(p, 'Yeni test yeşiyi'));
    show('W1 types', await types(p));
    show('W1 journal', await journalTop(p));
    await wait(p, 1700);
    // W2: new type without init, without price; unit «test» (registry)
    await p.getByRole('button', { name: /^Tara növü$/ }).click();
    await wait(p);
    show('W2 units now', (await modal(p)).selects);
    await field(p, 'Ad *', 'Kiçik səbət');
    show('W2 similar?', (await modal(p)).text.filter((t) => /artıq var/.test(t)));
    await field(p, 'Vahid', '__new');
    await field(p, 'yeni vahid adı', 'TEST');
    await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 600);
    show('W2 toasts', await toasts(p));
    show('W2 stored', await stored(p, 'Kiçik səbət'));
    show('W2 journal', await journalTop(p, 1));
    await wait(p, 1700);
  }
  else await card(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);

  // E. edit a type with receipts and one without
  await typeRow(p, 'Plastik yeşik').locator('button[title="Redaktə"]').click();
  await wait(p);
  show('E1 edit Plastik yeşik', await modal(p, true));
  await escOutside(p, 'E1');
  for (const v of ['Bim', 'plastik yeşik', 'Anker qutusu']) {
    await field(p, 'Ad *', v);
    const m = await modal(p);
    show(`E2 edit name «${v}»`, { warn: m.text.filter((t) => /artıq var/.test(t)), save: m.save });
  }
  await card(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);
  await typeRow(p, 'dwadsaw').locator('button[title="Redaktə"]').click();
  await wait(p);
  show('E3 edit dwadsaw', await modal(p));
  if (write) {
    await field(p, 'Qiymət (₼/vahid)', '');
    await field(p, 'İlkin qalıq (say)', '4');
    show('E4 dwadsaw init 4 no price', (await modal(p, true)).small.filter((t) => /İlkin/.test(t)).concat((await modal(p)).save));
    await field(p, 'Qiymət (₼/vahid)', '300');
    await field(p, 'Ömür (il)', '');
    await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 600);
    show('E4 toasts', await toasts(p));
    show('E4 stored', await stored(p, 'dwadsaw'));
    show('E4 types', await types(p));
    show('E4 journal', await journalTop(p, 1));
    await wait(p, 1700);
    await typeRow(p, 'dwadsaw').locator('button[title="Redaktə"]').click();
    await wait(p);
    show('E5 dwadsaw now has a receipt', await modal(p));
    await card(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 600);
    show('E5 save without change toasts', await toasts(p));
    show('E5 audit', (await stored(p, 'dwadsaw')).audit);
    await wait(p, 1700);
  } else await card(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);

  // A. «Bütün bağlar»
  await protoFarm(p, 'Bütün bağlar');
  await wait(p, 600);
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p, 400);
  show('A1 Bütün bağlar header: toasts', await toasts(p));
  show('A1 modal', !!(await modal(p)));
  await wait(p, 1700);
  await p.locator('button[title="Redaktə"]').first().click();
  await wait(p, 400);
  show('A2 Bütün bağlar pencil: toasts', await toasts(p));
  show('A2 modal', !!(await modal(p)));
  await wait(p, 1700);
  await protoFarm(p, 'Şamaxı Bağı');
  await p.getByRole('button', { name: /^Tara növü$/ }).click();
  await wait(p);
  show('A3 Şamaxı title', (await modal(p)).text[0]);
  await field(p, 'Ad *', 'Bim');
  show('A3 Şamaxı «Bim» (only other farms have it)', { warn: (await modal(p)).text.filter((t) => /artıq var/.test(t)), save: (await modal(p)).save });
  await field(p, 'Ad *', 'dwadsaw');
  show('A3 Şamaxı «dwadsaw»', (await modal(p)).text.filter((t) => /artıq var/.test(t)));
} finally {
  await browser.close();
}

async function escOutside(p, tag) {
  await p.keyboard.press('Escape');
  await wait(p);
  show(`${tag} after Escape open`, !!(await modal(p)));
  await p.mouse.click(4, 450);
  await wait(p);
  show(`${tag} after outside click open`, !!(await modal(p)));
}
