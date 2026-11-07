// M5 land: row detail card («Cərgə N»: trees, length, sections, sort split, loss history, materials) on the prototype.
// Map: wiki/prototype/Land Row Detail Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/land/row.mjs proto [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const openKv = async (p, name, farm) => {
  await p.locator('header input').first().fill(name);
  await p.waitForTimeout(500);
  await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: farm + ' · kvartal' }).first().click();
  await p.waitForTimeout(900);
};
/** Click «Cərgə n» in the rows card. */
const openRow = async (p, n) => {
  const h = await p.evaluateHandle((n) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && ((d.children[1] || {}).innerText || '') === 'Cərgə ' + n), n);
  await h.asElement().click();
  await p.waitForTimeout(500);
};
/** The row card: every text line, card box, and the styles of its key parts. */
const rowCard = (p) => p.evaluate(() => {
  const head = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /^Sort hər seksiya üzrə · material bütöv cərgəyə$/.test(d.innerText.trim()));
  if (!head) return null;
  const card = head.parentElement, r = card.getBoundingClientRect();
  const st = (re, props) => [...card.querySelectorAll('*')].filter((e) => re.test((e.innerText || '').trim()) && ![...e.children].some((c) => re.test((c.innerText || '').trim()))).slice(0, 2).map((e) => { const c = getComputedStyle(e); return [(e.innerText || '').trim().slice(0, 60), ...props.map((k) => c[k])]; });
  const seksGrid = [...card.querySelectorAll('div')].find((d) => getComputedStyle(d).display === 'grid');
  return {
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    lines: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    seksGrid: seksGrid ? `${getComputedStyle(seksGrid).gridTemplateColumns} | ${[...seksGrid.children].map((c) => `${getComputedStyle(c).backgroundColor} ${getComputedStyle(c).borderTopColor} ${getComputedStyle(c).padding}`).slice(0, 1)}` : null,
    trees: st(/^(≈ )?\d[\d ]*$/, ['fontSize', 'fontWeight', 'color']),
    capNote: st(/^tutum ≈\d+ ağac$/, ['fontSize', 'color']),
    loss: st(/^−\d/, ['fontSize', 'color', 'lineHeight']),
    lossBtns: [...card.querySelectorAll('button')].filter((b) => /Yenidən əkin/.test(b.innerText) || b.title.startsWith('Yanlış')).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim() || 'trash'}|${b.title}|${c.color}|${c.backgroundColor}|${c.borderTopColor}|${c.padding}`; }),
    chips: [...card.querySelectorAll('span')].filter((s) => /^× \d+$/.test(s.innerText.trim())).slice(0, 3).map((s) => { const c = getComputedStyle(s.parentElement); return `${s.parentElement.innerText.replace(/\n/g, ' ')}|${c.backgroundColor}|${c.borderTopColor}|${c.borderRadius}|${c.padding}`; }),
    emptyBtn: st(/^boş — əkmə qeyd et$/, ['fontSize', 'fontWeight', 'color', 'boxShadow']),
    seksiyasiz: st(/^Seksiyasız — /, ['fontSize', 'color']),
    mats: [...card.querySelectorAll('div')].filter((d) => getComputedStyle(d).borderBottomColor === 'rgb(248, 250, 252)' && d.querySelector('span')).slice(0, 4).map((d) => d.innerText.replace(/\n/g, ' | ')),
  };
});
const crumb = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /›/.test(d.innerText) && d.children.length >= 5 && d.innerText.length < 140); return c ? c.innerText.replace(/\n/g, ' ') : null; });
const modalText = (p) => p.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4) : null; });

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await openKv(p, 'Alma bağı · 1-ci kvartal', 'Quba Bağı');
  for (const n of [1, 10, 50, 60, 64]) {
    await openRow(p, n);
    show(`R f1k1 row ${n}`, await rowCard(p));
  }
  show('R crumb', await crumb(p));
  show('R selected row style', await p.evaluate(() => { const d = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && ((d.children[1] || {}).innerText || '') === 'Cərgə 64'); return getComputedStyle(d).backgroundColor; }));
  show('R layout', await p.evaluate(() => { const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).display === 'grid' && d.children.length === 3 && /Cərgələr → sort/.test(d.innerText)); return g ? [...g.children].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }) : null; }));
  await p.locator('main span', { hasText: /^1-ci kvartal$/ }).last().click(); await p.waitForTimeout(400);
  show('R crumb kvartal click closes row', await crumb(p));

  await openKv(p, 'Alma bağı · 2-ci kvartal', 'Quba Bağı');
  for (const n of [3, 10]) { await openRow(p, n); show(`R f1k2 row ${n}`, await rowCard(p)); }
  await openRow(p, 3);
  const repl = p.locator('main button', { hasText: 'Yenidən əkin' });
  if (await repl.count()) { await repl.first().click(); await p.waitForTimeout(400); show('R replant dialog (other map)', await modalText(p)); await p.locator('.agri-modal-card button', { hasText: /Ləğv|İmtina|Bağla/ }).first().click().catch(() => {}); await p.waitForTimeout(300); }
  const del = p.locator('main button[title^="Yanlış yazılmış"]');
  if (await del.count()) { await del.first().click(); await p.waitForTimeout(400); show('R loss delete dialog (other map)', await modalText(p)); await p.locator('.agri-modal-card button', { hasText: /Ləğv|İmtina|Bağla/ }).first().click().catch(() => {}); await p.waitForTimeout(300); }

  await openKv(p, 'Şaftalı bağı · 2-ci kvartal', 'Quba Bağı');
  for (const n of [1, 51, 55, 62]) { await openRow(p, n); show(`R saft2 row ${n}`, await rowCard(p)); }
  await openKv(p, 'Armud bağı · 1-ci kvartal', 'QA-SEZON');
  await openRow(p, 5); show('R QA armud1 row 5', await rowCard(p));
  await openKv(p, 'Alma bağı · 4-cü kvartal', 'Quba Bağı');
  for (const n of [1, 4]) { await openRow(p, n); show(`R alma4 row ${n}`, await rowCard(p)); }
  const goW = p.locator('main button', { hasText: 'Sahə işləri jurnalındadır' });
  if (await goW.count()) { await goW.click(); await p.waitForTimeout(600); show('R goWork view', await p.evaluate(() => document.querySelector('main').innerText.split('\n')[0])); }
} finally {
  await browser.close();
}
