// Gate Y-4 (finance-maya-pool-only) on the app: every Maya kvartal row with its chip (text + style) and, opened, its
// detail notes (text + style) and whether the sort table shows. CostPriceView.tsx ParcelRow.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-y4/app.mjs
//          [width] [variant] [farm] [fc]
//   variant: base
//          | zero    (MSW db: a 30 ₼ expense line on Şaftalı Kvartal 1 targeted at Cresthaven: a sort row with 0 kg)
//          | nosort  (the overview answer rewritten in the page: sortless harvest as the backend would send it, which
//                     the mock never does (`unassignedHarvestGram: 0`): Şaftalı Kvartal 1 (no sorts, cost) 25 kq,
//                     Alma Kvartal 1 (sorts) 20 kq, and an extra «Üzüm bağı · Kvartal 9» with no sorts, cost 0, 30 kq)
//          | tiny    (answer rewritten: Şaftalı Kvartal 1 cost 30 qəpik, no sorts: prototype shows «0 ₼» + chip)
//   farm: quba | all ; fc: fc to turn the forecast on. GATE_EMAIL=<demo login> for another role (default Sahib).
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const variant = process.argv[3] ?? 'base';
const farm = process.argv[4] ?? 'quba';
const fc = process.argv[5] === 'fc';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((variant) => {
    if (variant !== 'nosort' && variant !== 'tiny') return;
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const res = await real(input, init);
      const url = typeof input === 'string' ? input : input.url;
      if (!/\/finance\/maya\/overview/.test(url) || !res.ok) return res;
      const body = await res.clone().json();
      const parcels = body.data.parcels;
      const byName = (re) => parcels.find((p) => re.test(p.name));
      if (variant === 'nosort') {
        const s = byName(/Şaftalı bağı · Kvartal 1/);
        if (s) Object.assign(s, { unassignedHarvestGram: 25_000, harvestGram: s.harvestGram + 25_000 });
        const a = byName(/Alma bağı · Kvartal 1/);
        if (a) Object.assign(a, { unassignedHarvestGram: 20_000, harvestGram: a.harvestGram + 20_000 });
        parcels.push({ ...(s ?? parcels[0]), parcelId: 'gate-uzum', name: 'Üzüm bağı · Kvartal 9', productName: 'Üzüm', varietiesText: '', harvestGram: 30_000, cost: 0, costMinE4: null, costMaxE4: null, unassignedHarvestGram: 30_000, forecast: null, varieties: [] });
      }
      if (variant === 'tiny') {
        const s = byName(/Şaftalı bağı · Kvartal 1/);
        if (s) Object.assign(s, { cost: 30 });
      }
      return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
    };
  }, variant);
  const p = await context.newPage();
  // The overview stays fresh 30 s (queryClient STALE_MS): seed on another tab first, then go to Maya by SPA.
  await p.goto(`http://localhost:5173/finance?tab=${variant === 'zero' ? 'cash' : 'cost-price'}`);
  await p.getByLabel('E-poçt').fill(process.env.GATE_EMAIL ?? 'sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  if (variant === 'zero') {
    show('seed', await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts')) ?? '/src/mocks/db.ts';
      const { db } = await import(url);
      const parcel = db.parcels.find((x) => x.farmId === 'f1' && x.productId === 'prd-f1-saftali');
      const tmpl = db.financeEvents.find((e) => e.kind === 'EXPENSE' && e.status === 'CONFIRMED' && e.farmId === 'f1' && !e.shipmentIds?.length && !e.lotIds?.length && !e.purchaseLotId);
      db.financeEvents = [...db.financeEvents, { ...tmpl, id: 'gate-y4-ev', docNo: 'MS-994', amount: 3_000, lines: [{ parcelId: parcel.id, varietyId: 'var-f1-cresthaven', rowRanges: null, amount: 3_000 }] }];
      return { parcel: parcel.id, tmpl: tmpl.docNo };
    }));
    // SPA round trip so the overview is fetched again.
    const spa = (path) => p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
    await spa('/finance?tab=cost-price');
    await p.waitForTimeout(1500);
  }
  if (farm === 'all') {
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(1500);
    show('farm button', await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().innerText());
    show('farm names in rows', await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => /Bağı/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText).slice(0, 8)));
  }
  if (fc) {
    await p.getByRole('button', { name: /^Proqnoz/ }).first().click();
    await p.waitForTimeout(600);
  }
  show('count', await p.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.children.length <= 2 && /^Kvartallar üzrə/.test(e.innerText?.trim() ?? '')).map((e) => e.innerText.trim()).slice(-1)));
  const rows = () => p.locator('button[aria-expanded]').filter({ hasText: '' });
  const ids = await p.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')].filter((b) => /kvartal/i.test(b.getAttribute('aria-label') ?? '')).map((b) => b.getAttribute('aria-label')));
  show('rows', ids.length);
  for (const [i, name] of ids.entries()) {
    const btn = p.getByRole('button', { name, exact: true }).first();
    const info = await btn.evaluate((b) => {
      const r = b.parentElement;
      const cells = [...r.children].filter((c) => c !== b).map((c) => c.innerText.trim().replace(/\n/g, ' '));
      const last = r.lastElementChild;
      const chip = [...last.querySelectorAll('span')].find((e) => e.innerText.trim() && !/^[▼▲]$/.test(e.innerText.trim()));
      const c = chip && getComputedStyle(chip);
      const cr = chip?.getBoundingClientRect();
      return {
        cells,
        chip: chip ? { t: chip.innerText.trim(), fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, ws: c.whiteSpace, box: `${Math.round(cr.width)}x${Math.round(cr.height)}` } : null,
      };
    });
    await btn.click();
    await p.waitForTimeout(350);
    const detail = await btn.evaluate((b) => {
      const d = b.parentElement.nextElementSibling;
      if (!d) return null;
      const notes = [...d.querySelectorAll('p, div')].filter((e) => /^(Xərc yığılır|Diqqət: )/.test(e.innerText.trim()) && !e.querySelector('p, div')).map((e) => {
        const c = getComputedStyle(e); const bx = e.getBoundingClientRect();
        return { t: e.innerText.trim(), fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, mt: c.marginTop, lh: c.lineHeight, w: Math.round(bx.width), h: Math.round(bx.height) };
      });
      const box = getComputedStyle(d);
      return { table: Boolean(d.querySelector('table')), sortRows: [...d.querySelectorAll('tbody tr')].map((t) => t.innerText.replace(/\t/g, ' | ')), notes, pad: box.padding, bg: box.backgroundColor };
    });
    show(`row ${i}`, { ...info, detail });
    await btn.click();
    await p.waitForTimeout(250);
  }
  void rows;
} finally {
  await browser.close();
}
