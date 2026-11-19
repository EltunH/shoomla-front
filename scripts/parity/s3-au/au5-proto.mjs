// S3 group AU step 1, slice AU5 (audit AR-17, optional): the header global search in the prototype. Minimum length,
// hit sources and order, the 8-hit cap, case, «Bütün bağlar», a hit click, Escape / outside click, roles, phone width.
// Map: wiki/prototype/Shell Logic.md §4 (P:205-219, P:14323-14344). Nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-au/au5-proto.mjs [width]
import { chromium, openAs, LOGINS, show, wait, step, mainLines } from './au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const box = (p) => p.locator('header input[placeholder^="Axtarış"]');
const hits = (p) => p.evaluate(() => {
  const input = document.querySelector('header input[placeholder^="Axtarış"]');
  const dd = input?.parentElement?.querySelector('div[style*="max-height"]');
  if (!dd) return null;
  const r = dd.getBoundingClientRect();
  return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows: dd.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
});
const query = async (p, q) => { await box(p).fill(q); await wait(p, 300); return hits(p); };

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  show('S box', await p.evaluate(() => { const i = document.querySelector('header input[placeholder^="Axtarış"]'); if (!i || !i.offsetParent) return 'hidden or absent'; const r = i.parentElement.getBoundingClientRect(); return `${i.placeholder} | ${Math.round(r.width)}x${Math.round(r.height)}`; }));
  if (width >= 820) {
    await step('Q queries (Quba Bağı)', async () => {
      for (const q of ['G', '  ', ' g ', 'Go', 'bakı', 'BAKI', 'Bakı Marketləri', 'aaf meyve', 'GS-01', 'Sİ-0', '1-ci kvartal', 'Ting', 'zzzz']) show(`Q «${q}»`, await query(p, q));
    });
    await step('A Bütün bağlar', async () => {
      await box(p).fill('');
      await p.locator('header button').filter({ hasText: 'Quba Bağı' }).first().click(); await wait(p, 300);
      await p.locator('div.agri-row', { hasText: 'Bütün bağlar' }).first().click(); await wait(p, 600);
      for (const q of ['Ting', 'bakı']) show(`A «${q}»`, await query(p, q));
    });
    await step('K keys and dismiss', async () => {
      await query(p, 'bakı');
      await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await wait(p, 300);
      show('K ArrowDown + Enter', { open: Boolean(await hits(p)), head: (await mainLines(p, 1)).join('') });
      await p.keyboard.press('Escape'); await wait(p, 200);
      show('K Escape', { open: Boolean(await hits(p)), value: await box(p).inputValue() });
      await p.mouse.click(width - 30, 850); await wait(p, 300);
      show('K outside click', { open: Boolean(await hits(p)), value: await box(p).inputValue() });
    });
    await step('C hit click', async () => {
      for (const [q, label] of [['bakı marketl', 'Bakı Marketləri ASC'], ['1-ci kvartal', null], ['GS-01', null]]) {
        await query(p, q);
        const dd = p.locator('header div[style*="max-height"] div.agri-row');
        const target = label ? dd.filter({ hasText: label }).last() : dd.first();
        const text = (await target.innerText()).replace(/\n/g, ' | ');
        await target.click(); await wait(p, 900);
        show(`C click «${text}»`, { head: (await mainLines(p, 2)).join(' / '), value: await box(p).inputValue(), farm: await p.locator('header button').nth(1).innerText().catch(() => '') });
      }
    });
    await p.context().close();
    for (const [who, email] of [['Operator kamran', LOGINS.operator], ['qa-aqronom', LOGINS.qaAqronom], ['Mühasib test', LOGINS.muhasib], ['qa-baxis', LOGINS.qaBaxis]]) {
      await step(`R ${who}`, async () => {
        const q = await openAs(browser, width, email);
        for (const s of ['bakı', 'Ting', 'GS-01']) show(`R ${who} «${s}»`, await query(q, s));
        await q.context().close();
      });
    }
  } else {
    await p.context().close();
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
