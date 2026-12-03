// Group DS slice DS5: «Bu mövsüm yığım — fakt» and «Son əməliyyatlar» of the İdarə paneli, live, for the inventory
// `docs/inventory/drafts/ds5-harvest-recent.md` (map `wiki/prototype/Dashboard Logic.md` §7, §8; markup P:397-442,
// logic P:8792-8813). Per orchard: the yield head, total, rows (text, bar width, styles), the empty text; the recent
// table head, rows, the status badge styles, the card / table widths; the Tab order and cursors of both cards.
// Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds5-harvest-recent-proto.mjs [width]
//   width 1280 (default) or 390.
import { chromium, LOGINS, openAs, show, wait, step } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const FARMS = ['Quba Bağı', 'Bütün bağlar', 'QA-SEZON', 'Şamaxı Bağı', 'Test', 'qa-bağ', 'QA-SEZON-2'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickFarm = async (p, label) => {
  await p.locator('header button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|QA-SEZON|QA-Bağ|qa-bağ|Test/ }).first().click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${esc(label)}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
  if (width < 820) { await p.keyboard.press('Escape'); await wait(p, 300); }
};

const read = (p) =>
  p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    const cs = (el) => { if (!el) return null; const c = getComputedStyle(el); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const box = (el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
    const lines = (el) => el.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    const y = view.children[3].children[1];
    const yHead = y.children[0];
    const total = yHead.children[1];
    const rows = [...y.children].slice(2).map((r) => {
      const fill = r.querySelector('div[style*="height:9px"] > div, div[style*="height: 9px"] > div');
      return { text: lines(r), name: cs(r.querySelector('span, div')), fill: fill ? `${fill.style.width} ${getComputedStyle(fill).backgroundColor}` : null, mb: getComputedStyle(r).marginBottom, cursor: getComputedStyle(r).cursor };
    });
    const recent = view.children[4];
    const card = recent.firstElementChild;
    const ops = [...recent.querySelectorAll('tbody tr')].map((tr) => {
      const badge = tr.lastElementChild.querySelector('span') ?? tr.lastElementChild.firstElementChild;
      const b = badge ? getComputedStyle(badge) : null;
      return { cells: [...tr.children].map((td) => td.innerText.trim()), cellStyles: [...tr.children].slice(0, 3).map(cs), badge: b ? `${badge.innerText.trim()} bg ${b.backgroundColor} fg ${b.color} ${b.fontSize}/${b.fontWeight} r ${b.borderTopLeftRadius} pad ${b.padding} ${box(badge)}` : null, cursor: getComputedStyle(tr).cursor };
    });
    return {
      yield: { box: box(y), head: lines(yHead), title: cs(yHead.children[0]), total: total ? `${total.innerText.trim()} ${cs(total)}` : null, sub: `${lines(y.children[1]).join(' / ')} ${cs(y.children[1])}`, rows, empty: rows.length ? null : lines(y.children[2] ?? y).join(' / ') },
      recent: { card: box(card), table: box(recent.querySelector('table')), head: lines(card.firstElementChild), ths: [...recent.querySelectorAll('th')].map((t) => `${t.innerText.trim()} ${cs(t)} pad ${getComputedStyle(t).padding}`), ops, emptyText: ops.length ? null : lines(card).slice(1).join(' / ') },
      overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`,
    };
  });

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  for (const f of FARMS) {
    await step(`F ${f}`, async () => {
      await pickFarm(p, f);
      const d = await read(p);
      if (!d) { show(`F ${f}`, 'NOT dashboard'); return; }
      show(`F ${f} yield`, d.yield);
      show(`F ${f} recent`, d.recent);
      show(`F ${f} overflow`, d.overflow);
    });
  }
  await step('T Tab order', async () => {
    await pickFarm(p, 'Quba Bağı');
    const hits = [];
    for (let i = 0; i < 80; i++) {
      await p.keyboard.press('Tab');
      const hit = await p.evaluate(() => { const v = document.querySelector('main div.agri-view'); const a = document.activeElement; if (!v || !a) return null; const y = v.children[3].children[1], r = v.children[4]; return y.contains(a) ? `yield ${a.tagName}` : r.contains(a) ? `recent ${a.tagName}` : null; });
      if (hit) hits.push(hit);
    }
    show('T focusables inside yield / recent', hits);
  });
  await p.context().close();
  for (const [who, email] of [['Mühasib test', LOGINS.muhasib], ['qa-baxis', LOGINS.qaBaxis]]) {
    await step(`R ${who}`, async () => {
      const q = await openAs(browser, width, email);
      const d = await read(q);
      show(`R ${who}`, d ? { farm: await q.locator('header button').filter({ hasText: /Bağı|bağlar|QA|qa-|Test/ }).first().innerText().catch(() => ''), yieldRows: d.yield.rows.length, total: d.yield.total, recent: d.recent.ops.map((o) => o.cells.join(' | ')) } : 'NOT dashboard');
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
