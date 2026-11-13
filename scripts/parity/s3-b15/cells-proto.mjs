// S3 B15 draft: the prototype's kvartal detail cells and timeline (LND-05, LND-06, LND-16, LND-17): every field cell
// with its style, «Bu sezon su», «Sahədəki materiallar» with the return / loss dialogs and their edge inputs, the
// contract-area warning, the «Tarixçə» timeline (chips, paging, empty filter), «Bütün bağlar», a view role.
// Throwaway browser contexts seeded with the owner export; every write lands only in that context's localStorage.
// Usage: SHOOMLA_OWNER_DATA=<file> node cells-proto.mjs [width] [part]   (part: all | cells | mats | tl | roles)
import { readFileSync } from 'node:fs';
import { chromium, protoNav, protoFarm } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function login(p, email) {
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Bağlar & Torpaq');
}
async function protoAs(email = '') {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  p.__email = email;
  await login(p, email);
  return p;
}
const lines = async (p, root = 'main') => (await p.evaluate((root) => document.querySelector(root).innerText, root)).split('\n').map((t) => t.trim()).filter(Boolean);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
const scrollW = (p) => p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`);

/** Open a kvartal: desktop header search; phone: reload, orchard picker, the card. */
async function openKv(p, name, farm) {
  if (!phone) {
    await p.locator('header input').first().fill(name);
    await p.waitForTimeout(500);
    await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: farm + ' · kvartal' }).first().click();
    await p.waitForTimeout(1000);
    return;
  }
  await login(p, p.__email);
  await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
  await p.locator('header .agri-row').getByText(farm, { exact: true }).first().click(); await p.waitForTimeout(900);
  const [prod, label] = name.split(' bağı · ');
  const card = await p.evaluateHandle(({ prod, label }) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer' && d.innerText.split('\n')[0].trim() === label && d.innerText.includes(prod + ' ·')), { prod, label });
  await card.asElement().click();
  await p.waitForTimeout(1000);
}

/** The field grid: per cell label / value text and style, the grid box. */
const cells = (p) => p.evaluate(() => {
  const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).gridTemplateColumns.split(' ').length === 2 && /^Sortlar/.test(d.innerText.trim()));
  if (!g) return null;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const sty = (e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color} lh ${c.lineHeight} mt ${c.marginTop} ws ${c.whiteSpace}`; };
  const gc = getComputedStyle(g);
  return { grid: `${box(g)} cols ${gc.gridTemplateColumns} gap ${gc.rowGap}/${gc.columnGap}`,
    cells: [...g.children].map((c) => {
      const [lab, val] = c.children;
      const btn = c.querySelector('button');
      const out = { label: lab?.innerText, labelStyle: lab ? sty(lab) : null, value: val?.innerText.replace(/\n/g, ' | '), valueStyle: val ? sty(val) : null, cell: box(c) };
      if (btn) { const bc = getComputedStyle(btn); out.button = `title=${btn.title} ${box(btn)} bg ${bc.backgroundColor} bd ${bc.borderTopStyle} cur ${bc.cursor} pad ${bc.padding} align ${bc.textAlign}`; out.spans = [...btn.querySelectorAll('span')].map((s) => `${s.innerText} :: ${sty(s)} ${box(s)}`); }
      const warn = c.children[2]; if (warn) { const wc = getComputedStyle(warn); out.extra = `${warn.innerText} :: ${sty(warn)} bg ${wc.backgroundColor} bd ${wc.borderTopColor} r ${wc.borderTopLeftRadius} pad ${wc.padding} ${box(warn)}`; }
      return out;
    }) };
});
const head = (p) => p.evaluate(() => { const h = [...document.querySelectorAll('main span')].filter((s) => s.offsetParent && s.innerText.trim() === 'Tarixçə').at(-1); if (!h) return null; const row = h.closest('div'); const c = getComputedStyle(row); const svg = row.querySelector('svg'); const r = row.getBoundingClientRect();
  return { text: row.innerText.replace(/\n/g, ' | '), row: `${Math.round(r.width)}x${Math.round(r.height)} gap ${c.gap} cur ${c.cursor}`, block: (() => { const b = row.parentElement; const bc = getComputedStyle(b); return `mt ${bc.marginTop} pt ${bc.paddingTop} bt ${bc.borderTopWidth} ${bc.borderTopColor}`; })(),
    spans: [...row.querySelectorAll('span')].map((s) => { const sc = getComputedStyle(s); return `${s.innerText} ${sc.fontSize}/${sc.fontWeight} ${sc.color}`; }), caret: svg ? `${getComputedStyle(svg).transform} ${getComputedStyle(svg).color} ${getComputedStyle(svg).transition}` : null }; });
const tlChips = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Hamısı|Sahə işləri|Əkmə & itki|Struktur) · \d+$/.test(b.innerText.trim())).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText} ${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} col ${c.color} bd ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} fs ${c.fontSize}/${c.fontWeight}`; }));
const tlRows = (p, n = 30) => p.evaluate((n) => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && d.firstElementChild && d.firstElementChild.tagName === 'SPAN' && getComputedStyle(d.firstElementChild).borderRadius === '50%' && getComputedStyle(d.firstElementChild).width === '9px').slice(0, n).map((d) => `${getComputedStyle(d.firstElementChild).backgroundColor} | ${d.innerText.replace(/\n/g, ' | ')}`), n);
const tlRowStyle = (p) => p.evaluate(() => { const d = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && d.firstElementChild && d.firstElementChild.tagName === 'SPAN' && getComputedStyle(d.firstElementChild).borderRadius === '50%' && getComputedStyle(d.firstElementChild).width === '9px'); if (!d) return null; const c = getComputedStyle(d); const r = d.getBoundingClientRect(); const kids = [...d.querySelectorAll('div, span')].map((e) => { const s = getComputedStyle(e); return `${(e.innerText || '').slice(0, 30)} ${s.fontSize}/${s.fontWeight} ${s.color} lh ${s.lineHeight} ws ${s.whiteSpace}`; }); return { row: `${Math.round(r.width)}x${Math.round(r.height)} gap ${c.gap} pad ${c.padding} bt ${c.borderTopColor}`, kids }; });
const more = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('main button')].find((b) => b.offsetParent && /^Daha çox göstər/.test(b.innerText.trim())); if (!b) return null; const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText} ${Math.round(r.width)}x${Math.round(r.height)} bd ${c.borderTopStyle} ${c.borderTopColor} r ${c.borderTopLeftRadius} ${c.fontSize}/${c.fontWeight} ${c.color} mt ${c.marginTop}`; });
const tlEmpty = (p) => p.evaluate(() => { const e = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && d.innerText.trim() === 'Bu süzgəcdə hadisə yoxdur.' && !d.children.length); if (!e) return null; const c = getComputedStyle(e); return `${e.innerText} ${c.fontSize} ${c.color} pad ${c.padding}`; });
const clickHead = (p) => p.locator('main span', { hasText: /^Tarixçə$/ }).last().click();
const chip = (p, name) => p.locator('main button', { hasText: new RegExp('^' + name + ' · ') }).first();

/** «Sahədəki materiallar»: head button, hint, items with their buttons. */
const mats = (p) => p.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /^Sahədəki materiallar/.test(e.innerText.trim()));
  if (!b) return null;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const sty = (e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color} lh ${c.lineHeight}`; };
  const wrap = b.parentElement; const wc = getComputedStyle(wrap); const bc = getComputedStyle(b);
  const caret = b.children[2]; const head = b.children[1];
  const hint = [...wrap.children].find((e) => /^Salamat material/.test(e.innerText || ''));
  const rows = [...wrap.querySelectorAll('div')].filter((d) => getComputedStyle(d).borderBottomColor === 'rgb(248, 250, 252)' && getComputedStyle(d).borderBottomStyle === 'solid' && d.querySelector('button'));
  return { block: `mt ${wc.marginTop} pt ${wc.paddingTop} bt ${wc.borderTopWidth} ${wc.borderTopColor}`, head: `${b.innerText.trim()} ${box(b)} minH ${bc.minHeight} bg ${bc.backgroundColor} cur ${bc.cursor} gap ${bc.gap}`, headText: head ? sty(head) : null,
    icon: b.querySelector('svg') ? `${getComputedStyle(b.querySelector('svg')).width} ${getComputedStyle(b.querySelector('svg')).color}` : null, caret: caret ? `${getComputedStyle(caret).transform} ${getComputedStyle(caret).transition}` : null,
    hint: hint ? `${hint.innerText} :: ${sty(hint)} margin ${getComputedStyle(hint).margin}` : null,
    rows: rows.map((r) => { const rc = getComputedStyle(r); const [info, btns] = r.children; return { text: r.innerText.replace(/\n/g, ' | '), box: `${box(r)} pad ${rc.padding} gap ${rc.gap} wrap ${rc.flexWrap}`, name: info?.children[0] ? sty(info.children[0]) : null, sub: info?.children[1] ? sty(info.children[1]) : null,
      buttons: [...r.querySelectorAll('button')].map((x) => { const xc = getComputedStyle(x); return `${x.innerText} ${box(x)} bg ${xc.backgroundColor} col ${xc.color} bd ${xc.borderTopColor} r ${xc.borderTopLeftRadius} pad ${xc.padding} ${xc.fontSize}/${xc.fontWeight} minH ${xc.minHeight}`; }) }; }) };
});
const modal = (p) => p.evaluate(() => {
  const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
  if (!card) return null; const r = card.getBoundingClientRect(), o = getComputedStyle(card.parentElement);
  return { z: o.zIndex, card: `${Math.round(r.width)}x${Math.round(r.height)}`, text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...card.querySelectorAll('input')].map((i) => `${i.type}=${i.value}`),
    buttons: [...card.querySelectorAll('button')].map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim().replace(/\n/g, ' / ')} ${s.backgroundColor} ${s.color} bd ${s.borderTopColor} ${s.cursor} mh ${s.minHeight}`; }) };
});
const typeQty = async (p, v) => { const i = p.locator('.agri-modal-card input').last(); await i.fill(v); await i.press('Tab'); await p.waitForTimeout(250); };
const mbtn = (p, re) => p.locator('.agri-modal-card button', { hasText: re }).last();
const matBtn = (p, label, nth = 0) => p.locator('main button', { hasText: new RegExp('^' + label + '$') }).nth(nth);
const matHead = (p) => p.locator('main button', { hasText: /^Sahədəki materiallar/ }).first();

try {
  const p = await protoAs('');
  if (part === 'all' || part === 'cells') {
    // C1 Quba «Alma bağı · 1-ci kvartal» (base, owned, lake QA-Göl lists it, irrigation moves this season).
    await openKv(p, 'Alma bağı · 1-ci kvartal', 'Quba Bağı');
    show('C1 cells', await cells(p));
    show('C1 tarixçə head', await head(p));
    show('C1 mats', await mats(p));
    show('C1 scroll', await scrollW(p));
    // «Bu sezon su» click: where it goes.
    const ws = p.locator('main button[title="Göllər bölməsinə keç"]');
    if (await ws.count()) { await ws.first().click(); await p.waitForTimeout(900); show('C1 water click → page', (await lines(p)).slice(0, 12)); show('C1 water click → header', (await lines(p, 'header')).slice(0, 6)); show('C1 water click → tab buttons', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Suvarma qrafiki|Jurnal|Göllər)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()} bg ${getComputedStyle(b).backgroundColor} col ${getComputedStyle(b).color}`))); }
    for (const [name, farm] of [['Alma bağı · 2-ci kvartal', 'Quba Bağı'], ['Alma bağı · 3-cü kvartal', 'Quba Bağı'], ['Alma bağı · 4-cü kvartal', 'Quba Bağı'], ['Şaftalı bağı · 2-ci kvartal', 'Quba Bağı'], ['Şaftalı bağı · 1-ci kvartal', 'Quba Bağı'], ['Nar bağı · 1-ci kvartal', 'Quba Bağı'], ['Alma bağı · 2-ci kvartal', 'QA-SEZON'], ['Alma bağı · 3-cü kvartal', 'QA-SEZON'], ['Albalı bağı · 4-cü kvartal', 'QA-SEZON'], ['Qoz-fındıq bağı · 1-ci kvartal', 'QA-SEZON'], ['Üzüm bağı · 1-ci kvartal', 'Şamaxı Bağı'], ['Üzüm bağı · 2-ci kvartal', 'Şamaxı Bağı']]) {
      try {
        await openKv(p, name, farm);
        const c = await cells(p);
        show(`C ${farm} ${name} cells`, c ? c.cells.map((x) => `${x.label} = ${x.value}${x.extra ? ' [+] ' + x.extra : ''}`) : null);
        show(`C ${farm} ${name} head`, (await head(p))?.text ?? 'no Tarixçə');
        show(`C ${farm} ${name} mats`, (await mats(p))?.head ?? 'no field materials');
      } catch (e) { show(`C ${farm} ${name} ERROR`, String(e).slice(0, 160)); }
    }
    // Contract-area warning style and the grid at this width.
    await openKv(p, 'Alma bağı · 2-ci kvartal', 'QA-SEZON');
    show('C-QA2 cells full', await cells(p));
  }
  if (part === 'all' || part === 'tl') {
    await openKv(p, 'Alma bağı · 1-ci kvartal', 'Quba Bağı');
    show('T0 closed rows', (await tlRows(p)).length);
    await clickHead(p); await p.waitForTimeout(500);
    show('T1 head open', await head(p));
    show('T1 chips', await tlChips(p));
    show('T1 rows (15)', await tlRows(p));
    show('T1 row style', await tlRowStyle(p));
    show('T1 more', await more(p));
    await p.locator('main button', { hasText: /^Daha çox göstər/ }).click(); await p.waitForTimeout(400);
    show('T2 after more: rows', (await tlRows(p, 60)).length); show('T2 more', await more(p));
    await chip(p, 'Sahə işləri').click(); await p.waitForTimeout(400);
    show('T3 Sahə işləri rows', (await tlRows(p, 60)).length); show('T3 more', await more(p)); show('T3 chips', await tlChips(p));
    await chip(p, 'Sahə işləri').click(); await p.waitForTimeout(400);
    show('T4 same chip again', (await tlChips(p)).map((c) => c.split(' bd ')[0]));
    await chip(p, 'Struktur').dblclick(); await p.waitForTimeout(400);
    show('T5 Struktur dblclick rows', await tlRows(p)); show('T5 chips', (await tlChips(p)).map((c) => c.split(' bd ')[0]));
    await chip(p, 'Əkmə & itki').click(); await p.waitForTimeout(400);
    show('T6 Əkmə & itki rows', await tlRows(p));
    // The flag is global: another kvartal opens with the timeline open and the filter kept?
    await openKv(p, 'Alma bağı · 4-cü kvartal', 'Quba Bağı');
    show('T7 next kvartal head', await head(p)); show('T7 chips', (await tlChips(p)).map((c) => c.split(' bd ')[0])); show('T7 rows', await tlRows(p)); show('T7 empty', await tlEmpty(p));
    await chip(p, 'Struktur').click(); await p.waitForTimeout(400);
    show('T8 Struktur rows', await tlRows(p));
    await chip(p, 'Sahə işləri').click(); await p.waitForTimeout(400);
    show('T9 Sahə işləri (none?) empty', await tlEmpty(p)); show('T9 rows', await tlRows(p));
    await clickHead(p); await p.waitForTimeout(400);
    show('T10 closed', { chips: (await tlChips(p)).length, rows: (await tlRows(p)).length });
    await p.locator('main span', { hasText: /^Tarixçə$/ }).last().dblclick(); await p.waitForTimeout(400);
    show('T11 head dblclick', { chips: (await tlChips(p)).length, rows: (await tlRows(p)).length });
    await openKv(p, 'Albalı bağı · 4-cü kvartal', 'QA-SEZON');
    show('T12 QA Albalı 4 head', await head(p)); show('T12 chips', (await tlChips(p)).map((c) => c.split(' bd ')[0])); show('T12 rows', await tlRows(p));
    await clickHead(p); await p.waitForTimeout(400);
    show('T12b opened chips', (await tlChips(p)).map((c) => c.split(' bd ')[0])); show('T12b rows', await tlRows(p));
    await chip(p, 'Sahə işləri').click(); await p.waitForTimeout(400);
    show('T12c Sahə işləri · 0', { empty: await tlEmpty(p), rows: await tlRows(p), more: await more(p) });
    await openKv(p, 'Alma bağı · 2-ci kvartal', 'QA-SEZON');
    await chip(p, 'Hamısı').click().catch(() => {}); await p.waitForTimeout(300);
    show('T13 QA Alma 2 (6 history rows) head', await head(p)); show('T13 rows', await tlRows(p)); show('T13 more', await more(p));
    show('T14 scroll', await scrollW(p));
  }
  if (part === 'all' || part === 'mats') {
    await openKv(p, 'Alma bağı · 4-cü kvartal', 'Quba Bağı');
    show('M0 closed', await mats(p));
    await matHead(p).click(); await p.waitForTimeout(400);
    show('M1 open', await mats(p));
    await matHead(p).dblclick(); await p.waitForTimeout(400);
    show('M1b head dblclick: rows', (await mats(p)).rows.length);
    // The open flag is global: another kvartal.
    await openKv(p, 'Şaftalı bağı · 2-ci kvartal', 'Quba Bağı');
    show('M2 next kvartal (open kept?)', { head: (await mats(p))?.head, rows: (await mats(p))?.rows.map((r) => r.text) });
    await openKv(p, 'Alma bağı · 4-cü kvartal', 'Quba Bağı');
    if (!(await mats(p)).rows.length) { await matHead(p).click(); await p.waitForTimeout(400); }
    // Return dialog on the first record (Parsinka 15 ədəd · cərgə 1–1).
    await matBtn(p, 'Anbara qaytar').click(); await p.waitForTimeout(400);
    show('M3 return dialog', await modal(p));
    for (const v of ['', '0', '-5', '99999', '15.004', '15.01', '2.5', 'abc']) { await typeQty(p, v).catch((e) => show(`M3 fill ${v} error`, String(e).slice(0, 80))); show(`M3 qty «${v}»`, (await modal(p))?.text.filter((t) => /Maksimum|maks/.test(t)).concat((await modal(p))?.inputs ?? [])); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); show('M4 Escape open', Boolean(await modal(p)));
    await p.mouse.click(5, 450); await p.waitForTimeout(200); show('M4 outside click open', Boolean(await modal(p)));
    await mbtn(p, /^İmtina$/).click(); await p.waitForTimeout(300); show('M4 İmtina open', Boolean(await modal(p)));
    // Partial return 5 of 15.
    await matBtn(p, 'Anbara qaytar').click(); await p.waitForTimeout(300);
    show('M5 reopened qty', (await modal(p)).inputs);
    await typeQty(p, '5'); await mbtn(p, /^Anbara qaytar$/).click(); await p.waitForTimeout(600);
    show('M5 toasts', await toasts(p)); show('M5 after', { head: (await mats(p)).head, rows: (await mats(p)).rows.map((r) => r.text) });
    // Over max then confirm: nothing happens?
    await matBtn(p, 'Anbara qaytar').click(); await p.waitForTimeout(300);
    await typeQty(p, '999'); await mbtn(p, /^Anbara qaytar$/).click(); await p.waitForTimeout(500);
    show('M6 over-max confirm: open', Boolean(await modal(p))); show('M6 toasts', await toasts(p));
    await mbtn(p, /^İmtina$/).click(); await p.waitForTimeout(300);
    // Double click the confirm with qty 1.
    await matBtn(p, 'Anbara qaytar').click(); await p.waitForTimeout(300);
    await typeQty(p, '1'); await mbtn(p, /^Anbara qaytar$/).dblclick(); await p.waitForTimeout(700);
    show('M7 dblclick confirm', { open: Boolean(await modal(p)), toasts: await toasts(p), rows: (await mats(p)).rows.map((r) => r.text).slice(0, 3) });
    // Loss dialog.
    await matBtn(p, 'Yararsız').click(); await p.waitForTimeout(400);
    show('M8 loss dialog', await modal(p));
    await mbtn(p, /^Seçin$/).click(); await p.waitForTimeout(400);
    show('M8 «Seçin» click', { toasts: await toasts(p), open: Boolean(await modal(p)) });
    await mbtn(p, /gözlənilməz itki/).click(); await p.waitForTimeout(300); show('M9 Ziyan picked', (await modal(p)).buttons);
    await mbtn(p, /gözlənilməz itki/).click(); await p.waitForTimeout(300); show('M9b Ziyan again', (await modal(p)).buttons);
    await mbtn(p, /normal köhnəlmə/).click(); await p.waitForTimeout(300); show('M10 Maya picked', (await modal(p)).buttons);
    await typeQty(p, '99999'); show('M10b over max', (await modal(p)).text.filter((t) => /Maksimum/.test(t)));
    await mbtn(p, /^İmtina$/).click(); await p.waitForTimeout(300);
    await matBtn(p, 'Yararsız').click(); await p.waitForTimeout(300);
    show('M11 reopened: choice reset?', (await modal(p)).buttons);
    await mbtn(p, /normal köhnəlmə/).click(); await p.waitForTimeout(200); await typeQty(p, '');
    await mbtn(p, /^Mayaya yaz$/).click(); await p.waitForTimeout(700);
    show('M11 Maya confirm', { toasts: await toasts(p), open: Boolean(await modal(p)), head: (await mats(p)).head });
    await matBtn(p, 'Yararsız').click(); await p.waitForTimeout(300);
    await mbtn(p, /gözlənilməz itki/).click(); await p.waitForTimeout(200); await typeQty(p, '2');
    await mbtn(p, /^Ziyan yaz$/).click(); await p.waitForTimeout(700);
    show('M12 Ziyan partial confirm', { toasts: await toasts(p), open: Boolean(await modal(p)), head: (await mats(p)).head, rows: (await mats(p)).rows.map((r) => r.text).slice(0, 3) });
    show('M13 timeline after (no material events?)', (await head(p))?.text);
    show('M14 scroll', await scrollW(p));
    // «Bütün bağlar»: the same kvartal (desktop only: phone reload resets the scope).
    if (!phone) {
      await protoFarm(p, 'Bütün bağlar');
      await openKv(p, 'Alma bağı · 4-cü kvartal', 'Quba Bağı');
      show('M15 Bütün bağlar: header', (await lines(p, 'header')).slice(0, 4));
      show('M15 Bütün bağlar: mats', await mats(p));
      show('M15 Bütün bağlar: cells', (await cells(p))?.cells.map((x) => `${x.label} = ${x.value}`));
      show('M15 Bütün bağlar: head', (await head(p))?.text);
    }
  }
  if (part === 'all' || part === 'roles') {
    for (const email of ['qa-baxis@qa.az', 'qa-aqronom@qa.az', 'qa-muhasib@qa.az']) {
      const q = await protoAs(email);
      try {
        show(`R ${email} page`, (await lines(q)).slice(0, 8));
        await openKv(q, 'Alma bağı · 1-ci kvartal', 'QA-SEZON');
        show(`R ${email} cells`, (await cells(q))?.cells.map((x) => `${x.label} = ${x.value}`));
        show(`R ${email} mats`, (await mats(q))?.head ?? 'no field materials');
        if (await matHead(q).count()) {
          if (!(await mats(q)).rows.length) { await matHead(q).click(); await q.waitForTimeout(400); }
          show(`R ${email} mat rows`, (await mats(q)).rows.map((r) => r.text + ' :: ' + r.buttons.join(' ;; ')).slice(0, 2));
          await matBtn(q, 'Anbara qaytar').click(); await q.waitForTimeout(300);
          await typeQty(q, '1'); await mbtn(q, /^Anbara qaytar$/).click(); await q.waitForTimeout(700);
          show(`R ${email} return try`, { toasts: await toasts(q), open: Boolean(await modal(q)), rows: (await mats(q)).rows.map((r) => r.text).slice(0, 1) });
        }
        show(`R ${email} tarixçə`, (await head(q))?.text);
      } catch (e) { show(`R ${email} ERROR`, String(e).slice(0, 200)); }
      await q.context().close();
    }
  }
} finally {
  await browser.close();
}
