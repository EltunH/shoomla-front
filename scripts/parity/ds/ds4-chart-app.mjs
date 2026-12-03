// Group DS slice DS4: the builder's own live run on the app of the inventory docs/inventory/drafts/ds4-income-expense-chart.md
// (DS4-1 .. DS4-38), measured as ds4-chart-proto.mjs measures the prototype so the lines compare. The 05.11 lower panel
// is checked against the same «05.11 oracle» the prototype script prints, applied to the app's own month tooltips: a
// line «oracle diff» lists every month whose bar heights / figures differ from C:193-215 (empty = none).
// Read only. Records every `/dashboard/monthly-chart` answer (status, values) and any contract (Zod) console error.
// Usage: node scripts/parity/ds/ds4-chart-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend)
//   part: all (default: farms, roles, tab) | farms | roles | tab | backend
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const mobile = width < 820;
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { bad: [], contract: [], reads: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('contract')) log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/dashboard/monthly-chart') {
      const j = await r.json().catch(() => null);
      log.reads.push(`${r.status()} ${u.pathname}${u.search} ${JSON.stringify(j?.data ?? j?.error ?? null).slice(0, 900)}`);
    }
    if (r.status() >= 400) {
      const j = await r.json().catch(() => null);
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname} ${j?.error?.code ?? ''}`.trim());
    }
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { context, page, log };
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}

/** The chart card as the prototype script reads it, plus the bars and figures of the lower panel. */
const readChart = (p) =>
  p.evaluate(() => {
    const chart = document.querySelector('[data-testid="dashboard-chart"]');
    if (!chart) return null;
    if (chart.querySelector('[role="alert"]')) return { error: chart.innerText.split('\n').filter(Boolean) };
    const cs = (el) => { const c = getComputedStyle(el); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const c = getComputedStyle(chart);
    const head = chart.children[0];
    const net = chart.querySelector('[data-net]');
    const legend = [...chart.querySelectorAll('[data-legend] b')].map((b) => `${b.innerText.trim()} ${getComputedStyle(b).color}`);
    const swatches = [...chart.querySelectorAll('[data-legend] > span[aria-hidden]')].map((s) => `${getComputedStyle(s).backgroundColor} ${Math.round(s.getBoundingClientRect().width)}x${Math.round(s.getBoundingClientRect().height)}`);
    const ticks = [...chart.querySelectorAll('[data-tick]')].map((t) => `${t.innerText.trim()}@${t.style.bottom} ${cs(t)}`);
    const tickLines = [...chart.querySelectorAll('[data-tick-line]')].map((d) => `${d.style.bottom} ${getComputedStyle(d).backgroundColor}`);
    const polys = [...chart.querySelectorAll('polyline')].map((pl) => `${pl.getAttribute('stroke')} n=${(pl.getAttribute('points') || '').trim().split(/\s+/).filter(Boolean).length}`);
    const crossLine = chart.querySelector('[data-cross-line]');
    const crossLbl = chart.querySelector('[data-cross-label]');
    const side = chart.querySelector('[data-side]');
    const panel = chart.querySelector('[data-panel]');
    const labels = [...chart.querySelectorAll('[data-month-label]')].map((l) => `${l.innerText.trim()} ${cs(l)}`);
    const months = [...chart.querySelectorAll('[data-month]')];
    const plot = chart.querySelector('svg').parentElement;
    const r = chart.getBoundingClientRect();
    // A figure hidden on the phone (display none) is read through its row: innerText of a not rendered element is its
    // textContent, the row's leaves it out, as the prototype's '' figure.
    const fig = (el) => el.parentElement.innerText.trim();
    return {
      card: `${Math.round(r.width)}x${Math.round(r.height)} scroll ${chart.scrollWidth}/${chart.clientWidth} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding}`,
      head: head.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      title: cs(chart.querySelector('h2')),
      net: net ? `${net.innerText.trim()} ${getComputedStyle(net).color} ${getComputedStyle(net).fontWeight}` : null,
      legend, swatches, ticks, tickLines, polys,
      plot: `h ${Math.round(plot.getBoundingClientRect().height)}`,
      cross: crossLine ? `${crossLine.style.insetInlineStart} ${getComputedStyle(crossLine).borderLeftWidth} ${getComputedStyle(crossLine).borderLeftStyle} ${getComputedStyle(crossLine).borderLeftColor}` : null,
      crossLbl: crossLbl ? `${crossLbl.innerText.trim()} | ${getComputedStyle(crossLbl).transform} ml ${getComputedStyle(crossLbl).marginLeft} ${cs(crossLbl)}` : null,
      side: `${side.innerText.trim()} ${cs(side)} pt ${getComputedStyle(side).paddingTop} lh ${getComputedStyle(side).lineHeight}`,
      panel: `h ${Math.round(panel.getBoundingClientRect().height)} gap ${getComputedStyle(panel).columnGap} bt ${getComputedStyle(panel).borderTopStyle} ${getComputedStyle(panel).borderTopColor} pt ${getComputedStyle(panel).paddingTop}`,
      labels,
      tips: months.map((m) => m.getAttribute('title')),
      bars: months.map((m) => ({
        gK: fig(m.querySelector('[data-g]')), xK: fig(m.querySelector('[data-x]')),
        gH: Math.round(m.querySelector('[data-bar="income"]').getBoundingClientRect().height),
        xH: Math.round(m.querySelector('[data-bar="expense"]').getBoundingClientRect().height),
        gW: Math.round(m.querySelector('[data-bar="income"]').getBoundingClientRect().width * 10) / 10,
        gBg: getComputedStyle(m.querySelector('[data-bar="income"]')).backgroundColor,
        xBg: getComputedStyle(m.querySelector('[data-bar="expense"]')).backgroundColor,
      })),
      focusables: chart.querySelectorAll('a, button, input, select, textarea, [tabindex]').length,
      pointer: [...chart.querySelectorAll('*')].filter((e) => getComputedStyle(e).cursor === 'pointer').length,
      pageOverflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`,
      dom: document.querySelectorAll('*').length,
    };
  });

// The 05.11 oracle of ds4-chart-proto.mjs, on the app's own tooltips (a future month has none: Q666 c).
const money = (s) => Number(s.replace(/[^\d,−-]/g, '').replace(',', '.').replace('−', '-'));
const ck = (v) => { const a = Math.abs(v), s0 = v < 0 ? '−' : ''; return a >= 1000 ? s0 + String(Math.round(a / 100) / 10).replace('.', ',') + 'k' : s0 + String(Math.round(a)); };
const oracle0511 = (tips) => {
  const curM = tips.filter((t) => t !== null).length;
  const agg = tips.map((t, i) => { const m = /xərc (.+) · gəlir (.+)$/.exec(t ?? ''); return { m: i + 1, x: m ? money(m[1]) : 0, g: m ? money(m[2]) : 0 }; });
  const xmx = Math.max(1, ...agg.map((o) => o.x)), gmx = Math.max(1, ...agg.map((o) => o.g)), bmx = Math.max(xmx, gmx);
  return agg.map((o) => {
    const fut = o.m > curM;
    return {
      gK: fut || o.g <= 0.004 || (mobile && o.g < gmx) ? '' : ck(o.g),
      xK: fut || o.x <= 0.004 || (mobile && o.x < xmx) ? '' : ck(o.x),
      gH: fut ? 2 : o.g > 0.004 ? Math.max(2, Math.round((o.g / bmx) * 58)) : 0,
      xH: fut ? 2 : Math.max(2, Math.round((o.x / bmx) * 58)),
    };
  });
};
const showChart = (tag, d) => {
  if (!d || d.error) { show(tag, d ?? 'NO chart'); return; }
  const { tips, bars, ...rest } = d;
  show(`${tag} chart`, rest);
  show(`${tag} tips`, tips);
  show(`${tag} bars`, bars.map((b, i) => `${i + 1}: gK '${b.gK}' xK '${b.xK}' gH ${b.gH} xH ${b.xH} w ${b.gW} ${b.gBg} / ${b.xBg}`));
  const want = oracle0511(tips);
  const diff = bars.map((b, i) => ({ i: i + 1, b, w: want[i] })).filter(({ b, w }) => b.gK !== w.gK || b.xK !== w.xK || b.gH !== w.gH || b.xH !== w.xH).map(({ i, b, w }) => `${i}: app ${b.gK}/${b.xK}/${b.gH}/${b.xH} want ${w.gK}/${w.xK}/${w.gH}/${w.xH}`);
  show(`${tag} oracle diff`, diff);
};

try {
  if (part === 'all' || part === 'farms') {
    for (const [email, farms] of [
      ['sahib@shoomla.az', ['Quba Bağı', 'Şamaxı Bağı']],
      ['teskilat@shoomla.az', ['Bütün bağlar']],
      ['sezon@shoomla.az', [null]],
      ['yeni@shoomla.az', [null]],
    ]) {
      const { context, page: p, log } = await openAs(email);
      for (const farm of farms) {
        if (farm) await pickFarm(p, farm);
        await go(p, '/');
        showChart(`F ${email} ${farm ?? 'own'}`, await readChart(p));
      }
      show(`F ${email} reads`, log.reads);
      show(`F ${email} bad`, log.bad);
      show(`F ${email} contract`, log.contract);
      await context.close();
    }
  }

  if (part === 'all' || part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      const d = await readChart(p);
      show(`R ${email}`, d && { head: d.head, legend: d.legend, polys: d.polys, error: d.error });
      show(`R ${email} bad`, log.bad);
      show(`R ${email} contract`, log.contract);
      await context.close();
    }
  }

  if (part === 'all' || part === 'tab') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await go(p, '/');
    const inChart = [];
    for (let i = 0; i < 60; i += 1) {
      await p.keyboard.press('Tab');
      const hit = await p.evaluate(() => { const a = document.activeElement; const c = document.querySelector('[data-testid="dashboard-chart"]'); return c && a && c.contains(a) ? a.outerHTML.slice(0, 80) : null; });
      if (hit) inChart.push(hit);
    }
    show('T focusables inside the chart card', inChart);
    await context.close();
  }

  if (part === 'backend') {
    // The real backend: the seeded Owner and the Viewer on «Demo Bağı» (docs/process/REAL_BACKEND.md).
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      showChart(`B ${email}`, await readChart(p));
      show(`B ${email} reads`, log.reads);
      show(`B ${email} bad`, log.bad);
      show(`B ${email} contract`, log.contract);
      await context.close();
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
