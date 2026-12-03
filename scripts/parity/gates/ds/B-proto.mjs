// DS group gate round 1, checker B: the prototype side of DS4 / DS5 (repo prototype = the 30.10 chart, so only the
// chart head and month tooltips; the yield card and the recent table in full). Read only (throw-away context).
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/ds/B-proto.mjs [width]
import { LOGINS, openAs, show, wait, step } from '../../s3-au/au-lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const FARMS = ['Quba Bağı', 'Bütün bağlar', 'QA-SEZON'];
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
    const chart = view.children[3].children[0];
    const y = view.children[3].children[1];
    const rows = [...y.children].slice(2).map((r) => {
      const fill = r.querySelector('div[style*="height:9px"] > div, div[style*="height: 9px"] > div');
      return `${lines(r).join(' ')} | ${fill ? fill.style.width : '-'}`;
    });
    const recent = view.children[4];
    const card = recent.firstElementChild;
    return {
      chart: { box: box(chart), head: lines(chart).slice(0, 7), tips: [...chart.querySelectorAll('[title]')].map((e) => e.getAttribute('title')) },
      yield: { box: box(y), head: lines(y.children[0]), sub: `${cs(y.children[1])} mb ${getComputedStyle(y.children[1]).marginBottom}`, rows },
      recent: {
        card: box(card), table: box(recent.querySelector('table')),
        ths: [...recent.querySelectorAll('th')].map((t) => `${t.innerText.trim()} ${cs(t)} ls ${getComputedStyle(t).letterSpacing} pad ${getComputedStyle(t).padding} bg ${getComputedStyle(t.parentElement).backgroundColor}`),
        rows: [...recent.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => td.innerText.trim()).join(' | ')),
      },
      overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`,
    };
  });
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  for (const f of FARMS) {
    await step(`P ${f}`, async () => {
      await pickFarm(p, f);
      const d = await read(p);
      if (!d) { show(`P ${f}`, 'NOT dashboard'); return; }
      for (const [k, v] of Object.entries(d)) show(`P ${f} ${k}`, v);
    });
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
