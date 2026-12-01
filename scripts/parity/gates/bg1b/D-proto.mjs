// Gate BG1b round 1, checker D: prototype side of the role matrix card and role modal (RS3b J-1 .. J-21, RE1 / RE3
// prototype rows). Owner data, Sahib on Quba Bağı; Mühasib (test@agroshefa.az) for the read-only card. Every write in a
// throw-away context. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/D-proto.mjs [width]
import { launchLocked } from './lock.mjs';
import { openAs, show, wait, toasts } from '../../s3-rc/rc1-h.mjs';
import { regTab, topModal, ovLoc, clickBtn, lastAudit } from '../../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();

const card = (p) => p.evaluate(() => {
  const h = [...document.querySelectorAll('main span, main div')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Rol – icazə matrisi');
  if (!h) return null;
  const head = h.parentElement; const box = head.parentElement;
  const st = (e, k = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding']) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ` + k.map((x) => c[x]).join('|'); };
  const table = box.querySelector('table');
  const ths = [...table.querySelectorAll('thead th')];
  const scroller = table.parentElement;
  const rows = [...table.querySelectorAll('tbody tr')];
  return {
    box: st(box), head: st(head), title: st(h), legend: head.children[1]?.innerText, legendStyle: st(head.children[1]),
    addBtn: [...head.querySelectorAll('button')].map((b) => `${b.innerText.trim()} ${st(b)}`),
    table: st(table), scroller: `${Math.round(scroller.getBoundingClientRect().width)} sw=${scroller.scrollWidth} ox=${getComputedStyle(scroller).overflowX}`,
    th: ths.map((t) => `${t.innerText.trim()}${t.querySelector('button') ? '[pencil ' + (t.querySelector('button').title) + ']' : ''}`),
    th0: st(ths[0], ['fontSize', 'fontWeight', 'color', 'textTransform', 'padding', 'backgroundColor']),
    th1: st(ths[1], ['fontSize', 'fontWeight', 'color', 'textTransform', 'padding', 'whiteSpace', 'textAlign']),
    pencil: ths[2]?.querySelector('button') ? st(ths[2].querySelector('button'), ['color', 'padding', 'cursor']) + ' svg ' + Math.round(ths[2].querySelector('svg')?.getBoundingClientRect().width ?? 0) : null,
    rowH: rows.slice(0, 2).map((r) => Math.round(r.getBoundingClientRect().height)),
    headRowH: Math.round(table.querySelector('thead tr').getBoundingClientRect().height),
    rowLabel: st(rows[0].children[0], ['fontSize', 'fontWeight', 'color', 'padding']),
    rowBorder: getComputedStyle(rows[1]).borderTopColor + ' ' + getComputedStyle(rows[1]).borderTopWidth,
    modules: rows.map((r) => r.children[0].innerText.trim()),
    cells: rows.slice(0, 12).map((r) => [...r.children].slice(1).map((c) => c.innerText.trim()).join('')),
    cellStyle: st(rows[0].children[1], ['fontSize', 'fontWeight', 'color', 'padding', 'textAlign']),
    tips: [...rows[0].children].slice(1).map((c) => c.title),
    tipTexnika: [...rows].find((r) => r.children[0].innerText.trim() === 'Texnika')?.children[2]?.title,
  };
});
const openRole = (p, role) => p.evaluate((rn) => {
  const th = [...document.querySelectorAll('main th')].find((h) => h.textContent.trim().toLowerCase() === rn.toLowerCase());
  th?.querySelector('button')?.click();
  return !!th?.querySelector('button');
}, role);
const modalDetail = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '80').at(-1);
  if (!ov) return null;
  const cardEl = ov.firstElementChild;
  const st = (e, k) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ` + k.map((x) => c[x]).join('|'); };
  const rows = [...cardEl.querySelectorAll('div')].filter((d) => d.children.length === 2 && d.lastElementChild.querySelectorAll('button').length === 3);
  const title = cardEl.firstElementChild.firstElementChild;
  const x = cardEl.firstElementChild.querySelector('button');
  const note = cardEl.children[1];
  return {
    ov: getComputedStyle(ov).backgroundColor, card: st(cardEl, ['borderRadius', 'padding', 'maxHeight', 'overflowY']),
    title: `${title.innerText} ` + st(title, ['fontSize', 'fontWeight', 'color']), x: st(x, ['color']),
    note: `${note.innerText} ` + st(note, ['fontSize', 'color', 'lineHeight', 'marginBottom']),
    rows: rows.map((r) => `${r.firstElementChild.innerText.trim()}=${[...r.querySelectorAll('button')].find((b) => getComputedStyle(b).color === 'rgb(255, 255, 255)')?.innerText.trim()} h${Math.round(r.getBoundingClientRect().height)}`),
    seg: rows[0] ? st(rows[0].lastElementChild, ['borderTopColor', 'borderRadius']) : null,
    segBtns: rows[0] ? [...rows[0].querySelectorAll('button')].map((b) => `${b.innerText} ` + st(b, ['backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding', 'cursor'])) : null,
    label: rows[0] ? st(rows[0].firstElementChild, ['fontSize', 'fontWeight', 'color']) : null,
    tail: [...cardEl.children].slice(-1).map((e) => `${e.innerText.trim()} ` + st(e, ['marginTop', 'fontSize', 'color'])),
    tailBtns: [...cardEl.children].slice(-1)[0].querySelectorAll('button').length ? [...[...cardEl.children].slice(-1)[0].querySelectorAll('button')].map((b) => `${b.innerText.trim()} ` + st(b, ['backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding', 'borderTopColor', 'borderRadius'])) : [],
    active: document.activeElement?.tagName,
  };
});

try {
  const p = await openAs(browser, width, 'sahib@agroshefa.az');
  await regTab(p, width, 'users');
  show('P1 card', await card(p));
  // Modal Operator
  show('P2 open Operator', await openRole(p, 'Operator (briqadir)'));
  await wait(p, 500);
  show('P2 modal Operator', await modalDetail(p));
  await p.keyboard.press('Escape'); await wait(p, 300);
  show('P2 after Escape open', !!(await modalDetail(p)));
  await p.mouse.click(5, 5); await wait(p, 300);
  show('P2 after outside click open', !!(await modalDetail(p)));
  // hover a segment button: background change?
  const segBtn = (await ovLoc(p, 'button')).filter({ hasText: /^Tam$/ }).first();
  await segBtn.hover(); await wait(p, 200);
  show('P2 hover Tam (İdarə paneli)', await segBtn.evaluate((b) => `${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).color} ${getComputedStyle(b).cursor}`));
  await (await ovLoc(p, 'button')).first().click(); await wait(p, 400);
  show('P2 after × open', !!(await modalDetail(p)));
  // Modal Mühasib (custom used) and Baxış (custom unused)
  await openRole(p, 'Mühasib'); await wait(p, 400);
  show('P3 modal Mühasib tail', (await modalDetail(p))?.tail);
  await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
  await openRole(p, 'QA-Rol'); await wait(p, 400);
  const qa = await modalDetail(p);
  show('P3 modal QA-Rol tail', qa?.tail); show('P3 QA-Rol tail buttons', qa?.tailBtns); show('P3 QA-Rol rows', qa?.rows);
  await clickBtn(p, 'Rolu sil'); await wait(p, 300);
  show('P3 ask row', (await modalDetail(p))?.tail); show('P3 ask buttons', (await modalDetail(p))?.tailBtns);
  await p.keyboard.press('Escape'); await wait(p, 300);
  show('P3 ask after Escape', (await modalDetail(p))?.tail);
  await clickBtn(p, 'İmtina'); await wait(p, 300);
  show('P3 after İmtina', (await modalDetail(p))?.tail);
  await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
  // Operator (briqadir): no tail; Aqronom: no tail
  await openRole(p, 'Aqronom'); await wait(p, 400);
  show('P3 Aqronom tail', (await modalDetail(p))?.tail);
  await (await ovLoc(p, 'button')).first().click(); await wait(p, 300);
  // Yeni rol form
  await clickBtn(p, 'Yeni rol'); await wait(p, 500);
  show('P4 form', await topModal(p));
  show('P4 focus', await p.evaluate(() => document.activeElement?.tagName));
  const inp = (await ovLoc(p, 'input')).first();
  for (const v of ['', 'a', ' a ', 'ab', ' ab ']) {
    await inp.fill(v); await wait(p, 150);
    show(`P4 «${v}» add`, await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.innerText.trim() === 'Əlavə et').at(-1); const c = getComputedStyle(b); return `${c.backgroundColor} ${c.cursor} disabled=${b.disabled}`; }));
  }
  await inp.fill('baxis'); await clickBtn(p, 'Əlavə et'); await wait(p, 700);
  show('P4 «baxis» toasts', await toasts(p)); show('P4 «baxis» form open', !!(await topModal(p)));
  await p.keyboard.press('Escape'); await wait(p, 300);
  show('P4 after Escape open', !!(await topModal(p)));
  await p.mouse.click(5, 5); await wait(p, 300);
  show('P4 after outside open', !!(await topModal(p)));
  await inp.fill('QA D Rol');
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.innerText.trim() === 'Əlavə et').at(-1); b.click(); b.click(); });
  await wait(p, 900);
  show('P4 create', { open: !!(await topModal(p)), audit: await lastAudit(p, 2), toasts: await toasts(p) });
  show('P4 card th after create', (await card(p))?.th);
  await clickBtn(p, 'Yeni rol'); await wait(p, 500);
  await (await ovLoc(p, 'input')).first().fill('Menecer'); await clickBtn(p, 'Əlavə et'); await wait(p, 700);
  show('P4 «Menecer» toasts', await toasts(p)); show('P4 «Menecer» form open', !!(await topModal(p)));
  await p.context().close();

  // Mühasib (read-only card)
  const m = await openAs(browser, width, 'test@agroshefa.az');
  await regTab(m, width, 'users');
  const mc = await card(m);
  show('P5 Mühasib card', mc ? { th: mc.th, addBtn: mc.addBtn, legend: mc.legend } : null);
  show('P5 Mühasib banner', await m.evaluate(() => document.body.innerText.split('\n').filter((t) => /yalnız bax|YALNIZ/i.test(t)).slice(0, 2)));
  await m.context().close();
  // Operator (no Reyestr)
  const o = await openAs(browser, width, 'kamran@agroshefa.az', false);
  show('P6 Operator nav', await o.evaluate(() => [...document.querySelectorAll('.agri-nav')].map((e) => e.innerText.trim().split('\n')[0]).filter(Boolean)));
  await o.context().close();
} finally {
  await browser.close();
}
