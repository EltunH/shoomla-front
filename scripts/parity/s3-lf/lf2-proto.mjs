// S3 LF2 (group LF, audit LND-11, owner N4 a): tree figures on the land screens of the prototype with the owner's data:
// KPI «Ümumi ağac», ledger column «Ağac», orchard and fruit-group summaries, phone card chips, the kvartal detail
// «Ölçü» (live trees + «tutum ≈» only when planted < 98 % of the capacity), per orchard and «Bütün bağlar».
// Maps: wiki/prototype/Land Orchards Logic.md §5, §6 (P:10594, P:10854-10864), Land Kvartal Detail Logic.md «Ölçü»
// (P:547, P:10680-10681). Read only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-lf/lf2-proto.mjs [width] [part]
//   part: list | detail | all (default)
import { chromium, openAs, nav, farm, mainLines, styleOf, show, wait } from './lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const LAND = 'Bağlar & Torpaq';
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** KPI cards: label + value of each card of the first grid in the view. */
const kpis = (p) =>
  p.evaluate(() => {
    const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).display === 'grid' && /Ümumi ağac/.test(d.innerText));
    return g ? [...g.children].map((c) => c.innerText.replace(/\n+/g, ' | ')) : null;
  });
/** Ledger rows (desktop) or cards (phone): clickable divs whose text starts with an ordinal kvartal label. */
const ledger = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main div')]
      .filter((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^\d+-(ci|cı|cu|cü) kvartal/.test(d.innerText.trim()))
      .slice(0, 60)
      .map((d) => d.innerText.replace(/\n+/g, ' | ')));
const summaries = async (p) => (await mainLines(p, 400)).filter((t) => /kvartal · .* ha · .* ağac$/.test(t));
/** The «Ölçü» value of the open detail. */
const size = async (p) => {
  const l = await mainLines(p, 60);
  const i = l.findIndex((t) => /^Ölçü$/i.test(t));
  return i >= 0 ? l[i + 1] : l.filter((t) => / ha · .*ağac/.test(t)).slice(0, 2);
};

try {
  if (on('list')) {
    const p = await openAs(browser, width);
    await nav(p, width, LAND);
    for (const f of ['Quba Bağı', 'QA-SEZON', 'Test', 'Bütün bağlar']) {
      await step(`L ${f}`, async () => {
        await farm(p, width, f);
        show(`L ${f} KPIs`, await kpis(p));
        show(`L ${f} summaries`, (await summaries(p)).slice(0, 10));
        const rows = await ledger(p);
        show(`L ${f} rows (${rows.length})`, rows.slice(0, f === 'Quba Bağı' ? 20 : 6));
      });
    }
    await step('L header', async () => {
      await farm(p, width, 'Quba Bağı');
      show('L ledger header AĞAC', await styleOf(p, /^(AĞAC|Ağac)$/, ['fontSize', 'fontWeight', 'color', 'textAlign']));
      show('L KPI label style', await styleOf(p, /^Ümumi ağac$/));
    });
    await p.context().close();
  }

  if (on('detail')) {
    const p = await openAs(browser, width);
    await nav(p, width, LAND);
    for (const f of ['Quba Bağı', 'QA-SEZON']) {
      await step(`D ${f}`, async () => {
        await farm(p, width, f);
        const n = (await ledger(p)).length;
        for (let i = 0; i < Math.min(n, 26); i += 1) {
          const rows = p.locator('main div').filter({ hasText: /^\d+-(ci|cı|cu|cü) kvartal/ });
          const handle = await p.evaluateHandle((i) => [...document.querySelectorAll('main div')].filter((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^\d+-(ci|cı|cu|cü) kvartal/.test(d.innerText.trim()) && d.innerText.trim().includes('\n'))[i], i);
          if (!handle.asElement()) break;
          const label = (await handle.asElement().innerText()).split('\n')[0];
          await handle.asElement().click(); await wait(p, 700);
          show(`D ${f} ${label} Ölçü`, await size(p));
          void rows;
          // Breadcrumb «{orchard}» → the list of the same orchard (P:10628-10633).
          await p.locator('main').getByText(f, { exact: true }).first().click(); await wait(p, 600);
        }
      });
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
