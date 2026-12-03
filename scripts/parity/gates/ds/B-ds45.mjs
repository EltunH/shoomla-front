// DS group gate round 1, checker B (DS4 chart, DS5 yield + recent): the checker's own live run, read only.
// Usage: timeout 280 node scripts/parity/gates/ds/B-ds45.mjs <part> [width] [appUrl]
//   part: farms | mutate | roles | clicks | backend
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'farms';
const width = Number(process.argv[3] ?? 1280);
const APP = process.argv[4] ?? 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { bad: [], contract: [], reads: [], toasts: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.contract.push(m.text().split('\n')[0].slice(0, 240));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (/\/v1\/dashboard\/(monthly-chart|season-yield|recent-operations)/.test(u.pathname)) {
      const j = await r.json().catch(() => null);
      log.reads.push(`${r.status()} ${u.pathname}${u.search} ${JSON.stringify(j?.data ?? j?.error ?? j ?? null).slice(0, 700)}`);
    }
    if (r.status() >= 400) {
      const j = await r.json().catch(() => null);
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search} ${j?.error?.code ?? ''}`.trim());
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

const readAll = (p) =>
  p.evaluate(() => {
    const cs = (el) => { const c = getComputedStyle(el); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const box = (el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left)},${Math.round(r.top)}`; };
    const out = { url: location.pathname, page: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`, dom: document.querySelectorAll('*').length };
    const chart = document.querySelector('[data-testid="dashboard-chart"]');
    if (chart) {
      const months = [...chart.querySelectorAll('[data-month]')];
      out.chart = chart.querySelector('[role="alert"]') ? { error: chart.innerText } : {
        box: box(chart), scroll: `${chart.scrollWidth}/${chart.clientWidth}`,
        title: chart.querySelector('h2')?.innerText, titleCs: chart.querySelector('h2') && cs(chart.querySelector('h2')),
        sub: chart.querySelector('h2')?.nextElementSibling && `${chart.querySelector('h2').nextElementSibling.innerText} ${cs(chart.querySelector('h2').nextElementSibling)}`,
        net: chart.querySelector('[data-net]') && `${chart.querySelector('[data-net]').innerText} ${cs(chart.querySelector('[data-net]'))}`,
        legend: [...chart.querySelectorAll('[data-legend]')].map((l) => `${l.innerText} ${cs(l)} b:${cs(l.querySelector('b'))}`),
        ticks: [...chart.querySelectorAll('[data-tick]')].map((t) => `${t.innerText}@${t.style.bottom}`),
        polys: [...chart.querySelectorAll('polyline')].map((pl) => `${pl.dataset.series} ${pl.getAttribute('points')}`),
        cross: chart.querySelector('[data-cross-label]')?.innerText ?? null,
        labels: [...chart.querySelectorAll('[data-month-label]')].map((l) => `${l.innerText} ${cs(l)}`).join(' | '),
        tips: months.map((m) => m.getAttribute('title')),
        bars: months.map((m) => `${m.querySelector('[data-g]').parentElement.innerText.trim()}/${m.querySelector('[data-x]').parentElement.innerText.trim()}/${Math.round(m.querySelector('[data-bar="income"]').getBoundingClientRect().height)}/${Math.round(m.querySelector('[data-bar="expense"]').getBoundingClientRect().height)}`).join(' '),
      };
    }
    const y = document.querySelector('[data-testid="dashboard-yield"]');
    if (y) {
      out.yield = y.querySelector('[role="alert"]') ? { error: y.innerText } : {
        box: box(y), scroll: `${y.scrollWidth}/${y.clientWidth}`,
        title: y.querySelector('h2') && `${y.querySelector('h2').innerText} ${cs(y.querySelector('h2'))}`,
        total: y.querySelector('[data-total]') ? `${y.querySelector('[data-total]').innerText} ${cs(y.querySelector('[data-total]'))}` : null,
        empty: y.querySelector('[data-empty]')?.innerText ?? null,
        rows: [...y.querySelectorAll('[data-yield-row]')].map((r) => `${r.querySelector('[data-name]').innerText} | ${r.querySelector('[data-figure]').innerText} | ${r.querySelector('[data-fill]').style.width}`),
      };
    }
    const rc = document.querySelector('[data-testid="dashboard-recent"]');
    out.recent = rc ? (rc.querySelector('[role="alert"]') ? { error: rc.innerText } : {
      box: box(rc), scroll: `${rc.scrollWidth}/${rc.clientWidth}`,
      th: [...rc.querySelectorAll('th')].map((t) => t.innerText),
      rows: [...rc.querySelectorAll('[data-recent-row]')].map((r) => [...r.querySelectorAll('td')].map((td) => td.innerText.trim()).join(' | ') + ` [${cs(r.querySelector('td:last-child span, td:last-child div') ?? r)} bg ${getComputedStyle(r.querySelector('td:last-child span, td:last-child div') ?? r).backgroundColor}] h${Math.round(r.getBoundingClientRect().height)}`),
    }) : 'NO recent card';
    return out;
  });

const dump = (tag, d) => {
  for (const [k, v] of Object.entries(d)) show(`${tag} ${k}`, v);
};

try {
  if (part === 'farms') {
    for (const [email, farms] of [
      ['sahib@shoomla.az', ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']],
      ['teskilat@shoomla.az', [null, 'Bütün bağlar']],
      ['bos@shoomla.az', [null, 'Bütün bağlar']],
      ['yeni@shoomla.az', [null]],
      ['sezon@shoomla.az', [null, 'Böyük Bağ']],
    ]) {
      const { context, page: p, log } = await openAs(email);
      for (const farm of farms) {
        if (farm) await pickFarm(p, farm);
        await go(p, '/');
        dump(`F ${email} ${farm ?? 'own'}`, await readAll(p));
      }
      show(`F ${email} reads`, log.reads);
      show(`F ${email} bad`, log.bad);
      show(`F ${email} console errors`, log.contract);
      await context.close();
    }
  }

  if (part === 'mutate') {
    // Change the mock's own source records in the live page and see the cards follow (mock derivation check).
    const { context, page: p, log } = await openAs('sahib@shoomla.az');
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/');
    const before = await readAll(p);
    show('M before chart legend', before.chart?.legend);
    show('M before chart tips', before.chart?.tips);
    show('M before yield', before.yield);
    show('M before recent', before.recent);
    const changed = await p.evaluate(async () => {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/db.ts'));
      const mod = await import(urls[0]);
      const db = mod.db;
      const ev = db.financeEvents.find((e) => e.farmId === 'f1' && e.kind === 'INCOME' && e.status !== 'VOID' && e.businessDate.startsWith('2026'));
      const res = { url: urls[0], ev: ev ? `${ev.docNo} ${ev.businessDate} ${ev.amount} ${ev.status}` : null };
      if (ev) ev.amount += 1_000_000;
      const harvest = db.workEntries.find((e) => e.farmId === 'f1' && e.harvest?.length && ['COMPLETED', 'PARTIAL'].includes(e.status) && e.businessDate >= '2026-01-01');
      res.harvest = harvest ? `${harvest.docNo} ${harvest.businessDate} ${JSON.stringify(harvest.harvest).slice(0, 200)}` : null;
      if (harvest) harvest.harvest[0].quantityGram += 900_000_000;
      const recent = [...db.workEntries].filter((e) => e.farmId === 'f1').sort((a, b) => (a.businessDate < b.businessDate ? 1 : -1))[0];
      res.recent = recent ? `${recent.docNo} ${recent.businessDate} ${recent.status}` : null;
      if (recent) recent.businessDate = '2026-12-02';
      return res;
    });
    show('M changed', changed);
    await go(p, '/torpaq');
    await go(p, '/');
    const after = await readAll(p);
    show('M after chart legend', after.chart?.legend);
    show('M after chart tips', after.chart?.tips);
    show('M after yield', after.yield);
    show('M after recent', after.recent);
    show('M bad', log.bad);
    await context.close();
  }

  if (part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      show(`R ${email} landed`, p.url());
      await p.goto(`${APP}/`);
      await p.waitForLoadState('networkidle');
      await wait(p, 300);
      const toast = await p.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [data-sonner-toast], li[data-type]')].map((e) => e.innerText.trim()).filter(Boolean).slice(0, 4));
      show(`R ${email} after goto / url`, p.url());
      show(`R ${email} toasts`, toast);
      await wait(p, 900);
      const d = await readAll(p);
      show(`R ${email} chart`, d.chart ? { legend: d.chart.legend, tips: d.chart.tips?.slice(6, 12), error: d.chart.error } : null);
      show(`R ${email} yield`, d.yield ?? null);
      show(`R ${email} recent`, d.recent);
      show(`R ${email} bad`, log.bad);
      await context.close();
    }
  }

  if (part === 'clicks') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await pickFarm(p, 'Quba Bağı');
    await go(p, '/');
    const row = p.locator('[data-recent-row]').first();
    const cursor = await row.evaluate((r) => [...r.querySelectorAll('*')].concat(r).map((e) => getComputedStyle(e).cursor).filter((c) => c !== 'auto'));
    show('K recent row non-auto cursors', cursor);
    await row.click();
    await wait(p, 600);
    show('K after recent row click url', new URL(p.url()).pathname);
    show('K dialogs', await p.locator('[role="dialog"]').count());
    await p.locator('[data-yield-row]').first().click();
    await wait(p, 400);
    show('K after yield click url', new URL(p.url()).pathname);
    await p.locator('[data-testid="dashboard-chart"] [data-month]').nth(7).click();
    await wait(p, 400);
    show('K after chart month click url', new URL(p.url()).pathname);
    const hover = await row.evaluate((r) => getComputedStyle(r).backgroundColor);
    await row.hover();
    await wait(p, 300);
    show('K recent row bg before/after hover', `${hover} / ${await row.evaluate((r) => getComputedStyle(r).backgroundColor)}`);
    const hits = [];
    for (let i = 0; i < 70; i += 1) {
      await p.keyboard.press('Tab');
      const hit = await p.evaluate(() => {
        const a = document.activeElement;
        for (const id of ['dashboard-chart', 'dashboard-yield', 'dashboard-recent']) {
          const c = document.querySelector(`[data-testid="${id}"]`);
          if (c && a && c.contains(a)) return `${id} ${a.tagName} ${a.className.toString().slice(0, 60)}`;
        }
        return null;
      });
      if (hit) {
        hits.push(hit);
        await p.keyboard.press('Enter');
        await wait(p, 200);
        hits.push(`after Enter ${new URL(p.url()).pathname}`);
      }
    }
    show(`K Tab stops inside the three cards (${width})`, hits);
    await context.close();
  }

  if (part === 'styles') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
      await pickFarm(p, farm);
      await go(p, '/');
      show(`S ${farm}`, await p.evaluate(() => {
        const cs = (el) => { if (!el) return null; const c = getComputedStyle(el); return `${c.fontSize}/${c.fontWeight} ${c.color} lh ${c.lineHeight} pad ${c.padding} mb ${c.marginBottom}`; };
        const y = document.querySelector('[data-testid="dashboard-yield"]');
        const rc = document.querySelector('[data-testid="dashboard-recent"]');
        const row = y.querySelector('[data-yield-row]');
        const track = row?.querySelector('[data-fill]')?.parentElement;
        const tr = rc.querySelector('[data-recent-row]');
        const pill = tr?.lastElementChild.firstElementChild;
        const wrap = rc.querySelector('table')?.parentElement;
        return {
          ySub: cs(y.querySelector('h2').parentElement.nextElementSibling),
          yRow: row && `${cs(row)} | name ${cs(row.querySelector('[data-name]'))} | figure ${cs(row.querySelector('[data-figure]'))} | share ${cs(row.querySelector('[data-figure] span'))}`,
          track: track && `h ${getComputedStyle(track).height} bg ${getComputedStyle(track).backgroundColor} r ${getComputedStyle(track).borderTopLeftRadius} fill ${getComputedStyle(track.firstElementChild).backgroundColor}`,
          empty: cs(y.querySelector('[data-empty]')),
          rHead: cs(rc.querySelector('h2')) + ` bb ${getComputedStyle(rc.querySelector('h2')).borderBottomColor}`,
          ths: [...rc.querySelectorAll('th')].map((t) => `${t.innerText} ${cs(t)} ls ${getComputedStyle(t).letterSpacing} tt ${getComputedStyle(t).textTransform} bg ${getComputedStyle(t.closest('tr')).backgroundColor} ${getComputedStyle(t.closest('thead')).backgroundColor}`),
          tds: tr && [...tr.children].map((td) => cs(td)),
          pill: pill && `${pill.innerText} ${cs(pill)} r ${getComputedStyle(pill).borderTopLeftRadius} ${Math.round(pill.getBoundingClientRect().width)}x${Math.round(pill.getBoundingClientRect().height)}`,
          table: rc.querySelector('table') && `${Math.round(rc.querySelector('table').getBoundingClientRect().width)} wrap ${wrap.scrollWidth}/${wrap.clientWidth} ${getComputedStyle(wrap).overflowX}`,
          cardMt: getComputedStyle(rc).marginTop,
        };
      }));
    }
    await context.close();
  }

  if (part === 'backend') {
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      dump(`B ${email}`, await readAll(p));
      show(`B ${email} reads`, log.reads);
      show(`B ${email} bad`, log.bad);
      show(`B ${email} console errors`, log.contract);
      await context.close();
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
