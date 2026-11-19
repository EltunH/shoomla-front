// S3 LF5 (group LF, audit M-10, M-11, M-12, M-17 materials): Materiallar & Anbar › Anbar on the prototype with the
// owner's data: the search chip «N qeyd» and the group counts while searching (empty, spaces, a hit, no hit, a decimal,
// upper case), materials at 0 in «Anbarda» (Test, Ting), the read-only banner per role, the bulk-price meta line per
// orchard and in «Bütün bağlar». Read only: the bulk-price dialog is opened and closed, nothing is saved.
// Maps: wiki/prototype/Materials Stock Logic.md §10 (P:2964-3006, P:10281-10308), §1 roles (P:7864-7869, P:16791),
// Materials Stock Dialogs Logic.md §2 (P:4016-4040, P:11941-11956).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-lf/lf5-proto.mjs [width] [part]
//   part: search | zero | roles | bulk | all (default)
import { chromium, openAs, nav, farm, mainLines, modal, show, wait, LOGINS, navs } from './lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const MAT = 'Materiallar & Anbar';
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const search = (p) => p.locator('.agri-view input').first();
/** The chip next to the search and every group head «{label} … {n} qeyd». */
const searchState = (p) =>
  p.evaluate(() => {
    const inp = [...document.querySelectorAll('.agri-view input')].find((i) => i.offsetParent);
    const bar = inp?.parentElement;
    const chip = bar ? [...bar.querySelectorAll('span, div, button')].filter((e) => e.offsetParent && e !== inp).map((e) => { const c = getComputedStyle(e); return `${e.innerText.trim()}|${c.backgroundColor}|${c.color}|${c.fontSize}|${c.fontWeight}`; }).filter((t) => t.split('|')[0]) : [];
    const heads = [...document.querySelectorAll('.agri-view *')].filter((d) => d.offsetParent && /^\d+ qeyd$/.test(d.innerText.trim()) && d.children.length === 0 && !bar?.contains(d)).map((d) => d.parentElement.innerText.replace(/\n+/g, ' | ').slice(0, 90));
    return { chip, heads };
  });
const typeQuery = async (p, q) => { await search(p).fill(q); await search(p).dispatchEvent('change'); await search(p).blur(); await wait(p, 500); };

try {
  if (on('search')) {
    const p = await openAs(browser, width);
    await nav(p, width, MAT);
    await step('S0', async () => { show('S0 no query', await searchState(p)); show('S0 placeholder', await search(p).getAttribute('placeholder')); });
    for (const q of ['parsinka', 'PARSİNKA', 'anbarı', 'zzz', '0,5', '0.8', '7', '   ', 'parsinka']) {
      await step(`S «${q}»`, async () => { await typeQuery(p, q); show(`S «${q}»`, await searchState(p)); });
    }
    await step('S clear', async () => {
      await p.locator('button', { hasText: /Təmizlə/ }).first().click(); await wait(p, 400);
      show('S after «× Təmizlə»', { value: await search(p).inputValue(), ...(await searchState(p)) });
    });
    await step('S all farms', async () => {
      await farm(p, width, 'Bütün bağlar');
      await typeQuery(p, 'parsinka');
      show('S «Bütün bağlar» «parsinka»', await searchState(p));
    });
    await p.context().close();
  }

  if (on('zero')) {
    const p = await openAs(browser, width);
    await nav(p, width, MAT);
    for (const f of ['Test', 'Quba Bağı', 'Şamaxı Bağı']) {
      await step(`Z ${f}`, async () => {
        await farm(p, width, f);
        const l = await mainLines(p, 300);
        show(`Z ${f} zero rows`, l.filter((t, i) => /^0 (ədəd|metr|kq|litr|ton)$/.test(t) || /^0 (ədəd|metr|kq|litr)$/.test(l[i + 1] ?? '') ).slice(0, 20));
        show(`Z ${f} groups`, (await searchState(p)).heads);
      });
    }
    await step('Z Ting', async () => {
      await farm(p, width, 'Quba Bağı');
      await p.locator('.agri-view div', { hasText: /^Ting$/ }).first().click(); await wait(p, 600);
      const l = await mainLines(p, 200);
      const i = l.findIndex((t) => /^Anbarda$/.test(t));
      show('Z Quba Ting lines', l.slice(i, i + 30));
    });
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of [LOGINS.operator, LOGINS.qaOperator, LOGINS.qaBaxis, LOGINS.muhasib, LOGINS.qaAqronom]) {
      await step(`R ${email}`, async () => {
        const p = await openAs(browser, width, email);
        const has = (await navs(p)).some((n) => n.includes('Materiallar'));
        show(`R ${email} materials nav`, has);
        if (has) {
          await nav(p, width, MAT);
          const l = await mainLines(p, 60);
          show(`R ${email} banner`, l.filter((t) => /yalnız baxışdır/.test(t)));
          show(`R ${email} header buttons`, await p.locator('button').evaluateAll((a) => a.filter((b) => b.offsetParent && /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
        }
        await p.context().close();
      });
    }
  }

  if (on('bulk')) {
    const p = await openAs(browser, width);
    await nav(p, width, MAT);
    for (const f of ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']) {
      await step(`B ${f}`, async () => {
        await farm(p, width, f);
        const btn = p.getByRole('button', { name: 'Toplu qiymət ver' });
        if (!(await btn.count())) { show(`B ${f}`, 'no «Toplu qiymət ver»'); return; }
        await btn.first().click(); await wait(p, 600);
        const m = await modal(p);
        show(`B ${f} dialog`, { box: m?.box, text: m?.text });
        await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).first().click(); await wait(p, 300);
      });
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
