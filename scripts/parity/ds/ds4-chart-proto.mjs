// Group DS slice DS4: the «Gəlir və xərc · {il}» chart of the İdarə paneli, live, for the inventory
// `docs/inventory/drafts/ds4-income-expense-chart.md` (map `wiki/prototype/Dashboard Logic.md` §6). The repo prototype
// holds the 30.10 card (P:355-396, P:8763-8790); the owner's 05.11 lower panel is not in it, so the script also prints
// the 05.11 expectation (C:193-215 of `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`) from the live
// month tooltips: the test oracle for the app's bars and figures. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds4-chart-proto.mjs [width]
//   width 1280 (default) or 390; each orchard of FARMS is read, plus the Tab order through the card.
import { chromium, LOGINS, openAs, show, wait, step } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const FARMS = ['Quba Bağı', 'Bütün bağlar', 'QA-SEZON', 'Test', 'qa-bağ', 'Şamaxı Bağı'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickFarm = async (p, label) => {
  await p.locator('header button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|QA-SEZON|QA-Bağ|qa-bağ|Test/ }).first().click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${esc(label)}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
  if (width < 820) { await p.keyboard.press('Escape'); await wait(p, 300); }
};

const readChart = (p) =>
  p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    const chart = view.children[3].children[0];
    const cs = (el) => { const c = getComputedStyle(el); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const head = chart.children[0];
    const net = head.querySelector('span[style*="font-weight"]');
    const legend = [...head.querySelectorAll('b')].map((b) => `${b.innerText.trim()} ${getComputedStyle(b).color}`);
    const swatches = [...head.querySelectorAll('span[style*="height:3px"], span[style*="height: 3px"]')].map((s) => getComputedStyle(s).backgroundColor);
    const grid = chart.children[1];
    const plot = grid.children[1];
    const ticks = [...plot.querySelectorAll('.tnum')].map((t) => `${t.innerText.trim()}@${t.style.bottom}`);
    const tickLines = [...plot.children].filter((d) => d.tagName === 'DIV' && d.style.height === '1px').map((d) => `${d.style.bottom} ${d.style.background}`);
    const polys = [...chart.querySelectorAll('polyline')].map((pl) => `${pl.getAttribute('stroke')} n=${(pl.getAttribute('points') || '').trim().split(/\s+/).filter(Boolean).length}`);
    const cross = [...plot.children].filter((d) => d.tagName === 'DIV' && /dashed/.test(d.getAttribute('style') || '')).map((d) => d.getAttribute('style'));
    const crossLbl = [...plot.children].filter((d) => d.tagName === 'DIV' && /keçdi/.test(d.innerText)).map((d) => `${d.innerText.trim()} | ${d.getAttribute('style')}`);
    const side = grid.children[2];
    const panel = grid.children[3];
    const labels = [...grid.children[5].children].map((l) => `${l.innerText.trim()} ${cs(l)}`);
    const months = [...panel.children].map((m) => m.getAttribute('title'));
    const r = chart.getBoundingClientRect();
    return {
      card: `${Math.round(r.width)}x${Math.round(r.height)} scroll ${chart.scrollWidth}/${chart.clientWidth}`,
      head: head.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      net: net ? `${net.innerText.trim()} ${getComputedStyle(net).color}` : null,
      legend, swatches, ticks, tickLines, polys, cross, crossLbl,
      side: `${side.innerText.trim()} ${cs(side)} pt ${getComputedStyle(side).paddingTop}`,
      panel: `h ${Math.round(panel.getBoundingClientRect().height)} gap ${getComputedStyle(panel).columnGap}`,
      labels, months,
      pageOverflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`,
      dom: document.querySelectorAll('*').length,
    };
  });

// Money of a tooltip «… 7 158 ₼» / «1 215,50 ₼» as a number (display only, for the oracle below).
const money = (s) => Number(s.replace(/[^\d,−-]/g, '').replace(',', '.').replace('−', '-'));
const ck = (v) => { const a = Math.abs(v), s0 = v < 0 ? '−' : ''; return a >= 1000 ? s0 + String(Math.round(a / 100) / 10).replace('.', ',') + 'k' : s0 + String(Math.round(a)); };

// The 05.11 lower panel (C:193-215) from the live month sums: what the app must draw for the same figures.
const oracle0511 = (tips, curM, mobile) => {
  const agg = tips.map((t, i) => { const m = /xərc (.+) · gəlir (.+)$/.exec(t ?? ''); return { m: i + 1, x: m ? money(m[1]) : 0, g: m ? money(m[2]) : 0 }; });
  const xmx = Math.max(1, ...agg.map((o) => o.x)), gmx = Math.max(1, ...agg.map((o) => o.g)), bmx = Math.max(xmx, gmx);
  return agg.map((o) => {
    const fut = o.m > curM;
    const gK = fut || o.g <= 0.004 || (mobile && o.g < gmx) ? '' : ck(o.g);
    const xK = fut || o.x <= 0.004 || (mobile && o.x < xmx) ? '' : ck(o.x);
    const gH = fut ? 2 : o.g > 0.004 ? Math.max(2, Math.round((o.g / bmx) * 58)) : 0;
    const xH = fut ? 2 : Math.max(2, Math.round((o.x / bmx) * 58));
    return `${o.m}: gK '${gK}' xK '${xK}' gH ${gH} xH ${xH}`;
  });
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  const curM = new Date().getMonth() + 1;
  show('today month', curM);
  for (const f of FARMS) {
    await step(`F ${f}`, async () => {
      await pickFarm(p, f);
      const d = await readChart(p);
      if (!d) { show(`F ${f}`, 'NOT dashboard'); return; }
      const { months, ...rest } = d;
      show(`F ${f} chart`, rest);
      show(`F ${f} tips`, months);
      show(`F ${f} 05.11 oracle`, oracle0511(months, curM, width < 820));
    });
  }
  await step('T Tab order', async () => {
    await pickFarm(p, 'Quba Bağı');
    await p.locator('main').click({ position: { x: 5, y: 5 } }).catch(() => {});
    const inChart = [];
    for (let i = 0; i < 60; i++) {
      await p.keyboard.press('Tab');
      const hit = await p.evaluate(() => { const a = document.activeElement; const chart = document.querySelector('main div.agri-view')?.children[3]?.children[0]; return chart && a && chart.contains(a) ? a.outerHTML.slice(0, 80) : null; });
      if (hit) inChart.push(hit);
    }
    show('T focusables inside the chart card', inChart);
    const cur = await p.evaluate(() => { const chart = document.querySelector('main div.agri-view').children[3].children[0]; return [...chart.querySelectorAll('*')].filter((e) => getComputedStyle(e).cursor === 'pointer').length; });
    show('T pointer elements in the chart card', cur);
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
