// S3 LF5 (group LF, audit M-10) re-measure: the state-group heads «{label} … {n} qeyd» of Materiallar & Anbar › Anbar
// while searching, on the prototype with the owner's data (lf5-proto.mjs read the category cards instead, step 1).
// A group head is the 13px / 600 #64748b «{n} qeyd» span of a group card (P:2974-2978); its label the 14.5px title.
// Also the material rows per group (name, «{n} yer», total) so the N of the chip can be compared with the rows shown.
// Read only. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-lf/lf5-proto-groups.mjs [width]
import { chromium, openAs, nav, farm, show, wait } from './lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const search = (p) => p.locator('.agri-view input').first();
const typeQuery = async (p, q) => { await search(p).fill(q); await search(p).dispatchEvent('change'); await search(p).blur(); await wait(p, 500); };
const groups = (p) =>
  p.evaluate(() => {
    const heads = [...document.querySelectorAll('.agri-view span')].filter((s) => {
      const c = getComputedStyle(s);
      return s.offsetParent && /^\d+ qeyd$/.test(s.innerText.trim()) && c.fontSize === '13px' && c.fontWeight === '600';
    });
    return heads.map((s) => {
      const head = s.parentElement;
      const card = head.parentElement;
      const label = head.querySelector('div > div')?.innerText.trim();
      const rows = [...card.querySelectorAll(':scope > div > .agri-row')].map((r) => r.innerText.replace(/\n+/g, ' | ').slice(0, 110));
      return { label, count: s.innerText.trim(), rows };
    });
  });
const chip = (p) =>
  p.evaluate(() => {
    const inp = [...document.querySelectorAll('.agri-view input')].find((i) => i.offsetParent);
    return [...(inp?.parentElement?.querySelectorAll('span.tnum') ?? [])].map((s) => s.innerText.trim());
  });

const p = await openAs(browser, width);
try {
  await nav(p, width, 'Materiallar & Anbar');
  await step('G0', async () => show('G0 Quba no query', await groups(p)));
  for (const q of ['parsinka', 'anbarı', '7', 'zzz']) {
    await step(`G «${q}»`, async () => {
      await typeQuery(p, q);
      show(`G Quba «${q}» chip`, await chip(p));
      show(`G Quba «${q}» groups`, await groups(p));
    });
  }
  await step('G all farms', async () => {
    await typeQuery(p, '');
    await farm(p, width, 'Bütün bağlar');
    await typeQuery(p, 'parsinka');
    show('G «Bütün bağlar» «parsinka» chip', await chip(p));
    show('G «Bütün bağlar» «parsinka» groups', await groups(p));
  });
} finally {
  await p.context().close();
  await browser.close();
}
