// S3 B20c inventory draft (LND-01): is the page-head «İxrac» shown on the land list, the kvartal detail and the row
// detail, and what scope does the export take from the detail? Prototype with the owner data, Sahib, Quba Bağı.
// Map: wiki/prototype/Land Orchards Logic.md §3, §9; the header binding P:17127 (`s.view==='fermalar'`).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/land-header-proto.mjs [width]
import { chromium, openFin, show, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openFin(browser, width, { noNav: true });
await finFarm(p, 'Quba Bağı');
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
await p.waitForTimeout(900);
const head = () =>
  p.evaluate(() => {
    const title = [...document.querySelectorAll('div')].find((d) => d.offsetParent && d.innerText.trim() === 'Bağlar & Torpaq' && getComputedStyle(d).fontSize === '22px');
    const row = title?.parentElement?.parentElement;
    const view = document.querySelector('.agri-view');
    const screens = view ? view.innerText.split(/\n/).map((t) => t.trim()).filter(Boolean).slice(3, 9) : [];
    return { buttons: row ? [...row.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()) : 'no page head', screens };
  });
show('list head', await head());
// Kvartal detail: click the first ledger row (desktop) or card (phone).
const firstKv = p.getByText('1-ci kvartal', { exact: true }).first();
await firstKv.click();
await p.waitForTimeout(900);
show('kvartal detail head', await head());
const x = p.locator('button', { hasText: /^İxrac$/ });
if (await x.count()) {
  await x.first().click();
  await p.waitForTimeout(500);
  show('detail export hint', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(d.innerText.trim())).at(-1)?.innerText.trim()));
  await p.getByRole('button', { name: /^(Ləğv et|İmtina|Bağla)$/ }).last().click().catch(() => {});
  await p.waitForTimeout(400);
}
// Row detail: a row chip / row line of the detail, if any.
const rowLink = p.getByText(/^Cərgə 1$|^1-ci cərgə$|^cərgə 1$/).first();
if (await rowLink.count()) {
  await rowLink.click().catch(() => {});
  await p.waitForTimeout(800);
  show('row detail head', await head());
} else show('row detail', 'no row link found by the script');
await browser.close();
