// Gate BG3 round 1, checker A: LF2 tree figures on the prototype (owner data), Quba Bağı only: KPI, ledger rows /
// phone cards, summaries, the tree header and cell style, the «Ölçü» of the first four Alma kvartals.
// P:759-851, P:10680, P:10854-10900. Based on scripts/parity/s3-lf/lf2-proto.mjs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg3/A/A-lf2-proto.mjs [width]
import { openAs, nav, farm, mainLines, styleOf, show, wait } from '../../../s3-lf/lf-lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const kpis = (p) => p.evaluate(() => {
  const g = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).display === 'grid' && /Ümumi ağac/.test(d.innerText));
  return g ? [...g.children].map((c) => c.innerText.replace(/\n+/g, ' | ')) : null;
});
// Ledger rows (desktop) or cards (phone): clickable divs whose text starts with an ordinal kvartal label.
const ROW_RE = '^\\d+-(ci|cı|cu|cü) kvartal';
const rows = (p) => p.evaluate((re) => [...document.querySelectorAll('main div')]
  .filter((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && new RegExp(re).test(d.innerText.trim()) && d.innerText.trim().includes('\n'))
  .map((d) => `${d.innerText.replace(/\n+/g, ' | ')} | ${Math.round(d.getBoundingClientRect().width)}x${Math.round(d.getBoundingClientRect().height)}`), ROW_RE);

const browser = await launch();
try {
  const p = await openAs(browser, width);
  await nav(p, width, 'Bağlar & Torpaq');
  await farm(p, width, 'Quba Bağı');
  await step('L', async () => {
    show('L KPIs', await kpis(p));
    show('L summaries', (await mainLines(p, 400)).filter((t) => /kvartal · .* ha · .* ağac$/.test(t)));
    show('L rows', (await rows(p)).slice(0, 8));
    show('L tree head', await styleOf(p, /^AĞAC$/, ['fontSize', 'fontWeight', 'color', 'textAlign', 'justifyContent']));
    show('L tree cells', await styleOf(p, /^(5 925|580|220)$/, ['fontSize', 'fontWeight', 'color', 'textAlign']));
    show('L chip «ağac»', await styleOf(p, /ağac$/, ['fontSize', 'fontWeight', 'color']));
    show('L scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  });
  for (let i = 0; i < 4; i += 1) {
    await step(`D ${i}`, async () => {
      const h = await p.evaluateHandle(({ re, i }) => [...document.querySelectorAll('main div')]
        .filter((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && new RegExp(re).test(d.innerText.trim()) && d.innerText.trim().includes('\n'))[i], { re: ROW_RE, i });
      const label = (await h.asElement().innerText()).split('\n').slice(0, 2).join(' ');
      await h.asElement().click(); await wait(p, 700);
      const l = await mainLines(p, 60);
      const k = l.findIndex((t) => /^Ölçü$/i.test(t));
      show(`D ${label} Ölçü`, k >= 0 ? l[k + 1] : null);
      await p.locator('main').getByText('Quba Bağı', { exact: true }).first().click(); await wait(p, 600);
    });
  }
  await p.context().close();
} finally {
  await browser.close();
}
