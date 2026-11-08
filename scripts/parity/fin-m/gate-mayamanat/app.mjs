// Gate finance-maya-whole-manat on the app: Maliyyə › Maya dəyəri, every kvartal row (cells, raw text with separators)
// and, opened, every sort-table row with the money cells' computed style; fruit card, unallocated note and forecast
// money cells as context. CostPriceView.tsx ParcelRow.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayamanat/app.mjs
//          [width] [variant] [farm] [fc]
//   variant: base
//          | edge  (overview answer rewritten in the page: Alma Kvartal 1 gets sort rows GateA..GateE with direct
//                   40 / 50 / 250 / 123449 / 99950 qəpik, share 0, total = direct, 0 kq; plus one row with share 49,
//                   direct 0 and one with direct 149 / share 1 / total 150; the parcel cost 99 / 150 / 1234567 on
//                   three other rows)
//   farm: quba | all ; fc: fc to turn «Proqnoz» on.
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
    if (variant !== 'edge') return;
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const res = await real(input, init);
      const url = typeof input === 'string' ? input : input.url;
      if (!/\/finance\/maya\/overview/.test(url) || !res.ok) return res;
      const body = await res.clone().json();
      const parcels = body.data.parcels;
      const a = parcels.find((x) => /Alma bağı · Kvartal 1$/.test(x.name));
      const v = (id, direct, share, total) => ({ id, name: id, harvestGram: 0, direct, share, total, costPerKgE4: null });
      if (a) a.varieties.push(v('GateA', 40, 0, 40), v('GateB', 50, 0, 50), v('GateC', 250, 0, 250), v('GateD', 123449, 0, 123449), v('GateE', 99950, 0, 99950), v('GateF', 0, 49, 49), v('GateG', 149, 1, 150));
      const others = parcels.filter((x) => x !== a);
      [99, 150, 123456750].forEach((c, i) => { if (others[i]) others[i].cost = c; });
      return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
    };
  }, variant);
  const p = await context.newPage();
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  if (farm === 'all') {
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(1500);
  }
  if (fc) {
    await p.getByRole('button', { name: /^Proqnoz/ }).first().click();
    await p.waitForTimeout(600);
  }
  show('fruit text', await p.evaluate(() => [...document.querySelectorAll('section, div')].filter((e) => e.offsetParent && /Bağ üzrə meyvə mayası/.test(e.textContent) && e.textContent.length < 2000).map((e) => e.textContent.replace(/ /g, '·').replace(/−/g, 'MINUS')).slice(-1)));
  show('notes ümumi bağ xərci', await p.evaluate(() => [...document.querySelectorAll('p, div')].filter((e) => e.offsetParent && /ümumi bağ xərci/.test(e.textContent) && e.children.length === 0).map((e) => e.textContent.replace(/ /g, '·'))));
  const names = await p.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')].filter((b) => /kvartal/i.test(b.getAttribute('aria-label') ?? '')).map((b) => b.getAttribute('aria-label')));
  show('kvartal rows', names.length);
  for (const [i, name] of names.entries()) {
    const btn = p.getByRole('button', { name, exact: true }).first();
    const info = await btn.evaluate((b) => {
      const r = b.parentElement;
      const cells = [...r.children].filter((c) => c !== b);
      const cost = cells[3];
      const c = getComputedStyle(cost);
      return { cells: cells.map((x) => x.textContent.trim().replace(/\s+/g, ' ')), costRaw: cost.textContent.replace(/ /g, '·').replace(/−/g, 'MINUS'), costStyle: `${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} ${c.textAlign}` };
    });
    show(`row ${i}`, info);
    if (fc) {
      show(`row ${i} fc cells`, await btn.evaluate((b) => [...b.parentElement.children].filter((c) => c !== b).slice(5, 8).map((c) => c.textContent.trim().replace(/ /g, '·').replace(/−/g, 'MINUS').replace(/\s+/g, ' '))));
      continue;
    }
    await btn.click();
    await p.waitForTimeout(350);
    show(`row ${i} detail`, await btn.evaluate((b) => {
      const d = b.parentElement.nextElementSibling;
      if (!d) return null;
      return [...d.querySelectorAll('tbody tr')].map((tr) => {
        const tds = [...tr.children];
        const sty = (td) => { const c = getComputedStyle(td); const bx = td.getBoundingClientRect(); return `${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} ${c.textAlign} w${Math.round(bx.width)}`; };
        return { t: tds.map((td) => td.textContent.replace(/ /g, '·').replace(/−/g, 'MINUS')).join(' | '), direct: sty(tds[2]), share: sty(tds[3]), total: sty(tds[4]), maya: sty(tds[5]) };
      });
    }));
    await btn.click();
    await p.waitForTimeout(200);
  }
} finally {
  await browser.close();
}
