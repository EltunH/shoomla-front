// S3 B7 gate round 1, app side: the archive view's own figures (overview answer, kvartal rows, sort table, attention)
// and the Əkmələr › Sezonlar Golden row (its R-07g suffix) next to the Maya tab's carry-out.
// Usage: node scripts/parity/s3-b7/gate-app-arch.mjs [width]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const kvTable = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button[aria-expanded][aria-label]')]
      .filter((b) => b.offsetParent && /Kvartal \d/.test(b.getAttribute('aria-label')))
      .map((b) => b.parentElement.innerText.replace(/\s+/g, ' ')),
  );
const tap = (p) =>
  p.evaluate(() => {
    window.__b = [];
    const o = window.fetch;
    window.fetch = async (...a) => {
      const r = await o(...a);
      const u = typeof a[0] === 'string' ? a[0] : a[0].url;
      if (/maya\/overview/.test(u)) r.clone().json().then((b) => window.__b.push({ url: decodeURIComponent(u), body: b })).catch(() => {});
      return r;
    };
  });
const sortTables = (p) =>
  p.evaluate(() => [...document.querySelectorAll('table')].filter((t) => t.offsetParent && /HƏDƏFLİ|Hədəfli/i.test(t.innerText)).map((t) => [...t.querySelectorAll('tr')].map((r) => r.innerText.replace(/\s+/g, ' '))));
const seasonRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-season-sort-row]')]
      .filter((d) => d.offsetParent)
      .map((d) => [...d.children].map((c) => c.innerText.trim()).join(' | ')),
  );

try {
  const p = await login(browser, { width, path: '/finance?tab=cost-price' });
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await tap(p);
  show('K0 fetch tapped', await p.evaluate(() => String(window.fetch).slice(0, 40)));
  await p.waitForTimeout(800);
  show('K0 kvartal rows', await kvTable(p));
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await p.waitForTimeout(700);
  show('K1 Sezonlar sort rows', await seasonRows(p));
  await p.getByRole('button', { name: /Arxiv: 1 bağlı sezon/ }).first().click();
  await p.getByRole('link', { name: 'Mayaya bax' }).first().click();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(1200);
  const rows = await kvTable(p);
  show('K2 archive kvartal rows', rows);
  const kvButtons = p.locator('button[aria-expanded][aria-label*="Kvartal"]');
  for (let i = 0; i < (await kvButtons.count()); i++) {
    await kvButtons.nth(i).click();
    await p.waitForTimeout(300);
    show(`K2 sort table ${i}`, await sortTables(p));
  }
  show('K2 archive sort tables', await sortTables(p));
  const last = (await p.evaluate(() => window.__b)).filter((b) => /season=/.test(b.url)).at(-1);
  show('K3 archive overview parcels', last?.body?.parcels?.map((x) => ({ name: x.name, pool: x.pool, cost: x.cost, harvestGram: x.harvestGram, varieties: x.varieties?.map((v) => `${v.name} d${v.direct} s${v.share} t${v.total} def${v.deferred}`) })));
  show('K3 archive attention', last?.body?.attention);
  show('K3 archive fruits', last?.body?.fruits?.map((f) => `${f.productName} ${f.harvestGram} ${f.cost} ${f.costPerKgE4} sale ${f.salePrice} m ${f.marginE4}`));
  await p.context().close();
} finally {
  await browser.close();
}
