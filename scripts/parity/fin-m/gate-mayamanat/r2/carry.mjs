// Gate finance-maya-whole-manat round 2: the sort-table «Cəmi» cell with the R-07g carried part on both sides
// (P:12173-12179, markup P:1660; app CostPriceView.tsx ParcelRow). Prints, per kvartal row, the row cells and, opened,
// every sort row with its cells as code-point-marked text ([nb] U+00A0, [mid] U+00B7, [minus] U+2212), the «Cəmi»
// cell's computed style, white-space, height and line count, and the table wrapper's scroll / client width.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-mayamanat/r2/carry.mjs <proto|app> [width] [variant]
//   proto variants: base | defer (+100,50 ₼ Golden f1k1 2026-10-01, after sortDone 2026-09-25)
//                   | edge (+0,40 ₼ Gala f1k2 and +0,50 ₼ Rozblov f1k1, both 2026-10-01: def 0,40 -> «−0 ₼»,
//                     415,50 -> «−416 ₼»)
//   app variants:   base | carry (overview answer swapped in the page, Alma Kvartal 1: Golden direct 10050 share 84600
//                   deferred 51550 total 43100; Rozblov direct 150 share 84600 deferred 41550 total 43200; GateS direct
//                   10040 deferred 40 total 10000; GateK direct 199950 deferred 99950 total 100000; GateN without a
//                   `deferred` key; GateZ deferred 0)
import { chromium, show, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const variant = process.argv[4] ?? 'base';

const line = (id, kvId, amount, sort, date) => ({ id, tapsiran: 'Elçin Şəfa', odeyen: null, machineId: null, kind: 'xerc', docNo: `MS-G${id.slice(-2)}`, farm: 'f1', kassa: 'f1', cat: 'Əməliyyat', party: 'Gate', amount, lines: [{ kvId, amount, sort, rows: null }], paid: false, date, note: 'gate', who: 'Elçin Şəfa', when: '08.11.2026 10:00' });
const mutate = (u) => {
  if (variant === 'defer') u.userFin.push(line('gate-gf', 'f1k1', 100.5, 'Golden', '2026-10-01'));
  if (variant === 'edge') u.userFin.push(line('gate-gs', 'f1k2', 0.4, 'Gala', '2026-10-01'), line('gate-gr', 'f1k1', 0.5, 'Rozblov', '2026-10-01'));
};

const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width, { mutate, noNav: true });
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
  } else {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((variant) => {
      if (variant !== 'carry') return;
      const real = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const res = await real(input, init);
        const url = typeof input === 'string' ? input : input.url;
        if (!/\/finance\/maya\/overview/.test(url) || !res.ok) return res;
        const body = await res.clone().json();
        const a = body.data.parcels.find((x) => /Alma bağı · Kvartal 1$/.test(x.name));
        if (a) {
          const g = a.varieties.find((x) => x.name === 'Golden');
          Object.assign(g, { direct: 10050, share: 84600, deferred: 51550, total: 43100 });
          const v = (name, direct, share, deferred, total) => {
            const o = { id: name, name, harvestGram: 0, direct, share, total, costPerKgE4: null };
            if (deferred !== undefined) o.deferred = deferred;
            return o;
          };
          a.varieties.push(v('Rozblov', 150, 84600, 41550, 43200), v('GateS', 10040, 0, 40, 10000), v('GateK', 199950, 0, 99950, 100000), v('GateN', 500, 0, undefined, 500), v('GateZ', 700, 0, 0, 700));
        }
        return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
      };
    }, variant);
    p = await context.newPage();
    await p.goto('http://localhost:5173/finance?tab=cost-price');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
  }
  await p.waitForTimeout(1500);
  const rows = side === 'proto'
    ? p.locator('.agri-row').filter({ hasText: /kvartal/ }).filter({ hasText: /[▼▲]/ })
    : p.locator('button[aria-expanded][aria-label*="vartal"]');
  const n = Math.min(await rows.count(), 3);
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    await r.click();
    await p.waitForTimeout(400);
    show(`row ${i}`, await r.evaluate((e, side) => {
      const mark = (s) => s.replace(/ /g, '[nb]').replace(/·/g, '[mid]').replace(/−/g, '[minus]');
      const row = side === 'proto' ? e : e.parentElement;
      const cells = [...row.children].filter((c) => c !== e).map((c) => mark(c.textContent.trim().replace(/\s+/g, ' ')));
      const d = row.nextElementSibling;
      const wrap = d && d.querySelector('table')?.parentElement;
      const detail = d ? [...d.querySelectorAll('tbody tr')].map((tr) => {
        const td = tr.children[4];
        const c = getComputedStyle(td);
        const b = td.getBoundingClientRect();
        return { t: [...tr.children].map((x) => mark(x.textContent)).join(' | '), total: `${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} ${c.textAlign} ws ${c.whiteSpace} w${Math.round(b.width)} h${Math.round(b.height)} lines ${Math.round((b.height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / (parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.2))}` };
      }) : null;
      return { cells, wrap: wrap ? `${getComputedStyle(wrap).overflowX} scroll ${wrap.scrollWidth} client ${wrap.clientWidth}` : null, detail };
    }, side));
    await r.click();
    await p.waitForTimeout(250);
  }
} finally {
  await browser.close();
}
