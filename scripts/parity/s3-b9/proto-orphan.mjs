// S3 B9b (audit M-06): orphan field rows on the prototype. Quba «Şaftalı · 2-ci kvartal» (u1783072692380) is cut to 40
// rows in this browser session, so its «cərgə 1–50» field rows become orphans (`_rowRefOrphan`, P:7972).
// Map: wiki/prototype/Materials Stock Logic.md §10, Materials Stock Dialogs Logic.md §4.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b9/proto-orphan.mjs [width] [view|return|loss]
import { chromium, openFin, modal, toasts, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'view';
const browser = await chromium.launch();
const cut = (u) => {
  const kv = u.userKvartals.u1783072692380;
  kv.rows = 40;
  kv.rowGroups = [{ ...kv.rowGroups[0], count: 40 }];
};
const fieldCard = (p) =>
  p.evaluate(() => {
    const cards = [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Sahədə işlək\s*Sahəyə qoyulub/.test(e.innerText.trim()));
    const c = cards.at(-1)?.closest('div[style*="border-radius: 14px"]') ?? cards.at(-1);
    return c;
  });
try {
  const p = await openFin(browser, width, { farm: 'Quba Bağı', noNav: true, mutate: cut });
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
  await p.waitForTimeout(900);
  const chips = await p.evaluate(() => [...document.querySelectorAll('span, div')].filter((e) => e.offsetParent && /^diqqət$/.test(e.innerText.trim())).map((e) => {
    const c = getComputedStyle(e); const row = e.closest('.agri-row');
    return { row: row?.innerText.replace(/\s+/g, ' ').slice(0, 80), title: e.title || e.parentElement?.title, style: `${c.fontSize}/${c.fontWeight} ${c.color} ${c.backgroundColor} ${c.borderTopColor} r${c.borderRadius} p${c.padding}` };
  }));
  show('V0 diqqət chips', chips);
  const parsinka = p.locator('.agri-row').filter({ hasText: 'Parsinka (stolba)' }).filter({ hasText: 'yer' }).first();
  await parsinka.click(); await p.waitForTimeout(400);
  show('V1 Parsinka places', await p.evaluate(() => {
    const row = [...document.querySelectorAll('.agri-row')].find((e) => /Parsinka \(stolba\)/.test(e.innerText) && /yer/.test(e.innerText) && e.offsetParent);
    const box = row?.parentElement;
    return box ? box.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30) : null;
  }));
  show('V2 pills', await p.evaluate(() => [...document.querySelectorAll('span, button, div')].filter((e) => e.offsetParent && /^(anbara qaytar|ziyan yaz|silinmiş cərgəyə istinad)$/.test(e.innerText.trim())).map((e) => { const c = getComputedStyle(e); return `${e.innerText.trim()} | ${c.fontSize}/${c.fontWeight} ${c.color} ${c.backgroundColor} ${c.borderTopColor} p${c.padding} | title=${e.title}`; })));
  if (part === 'return' || part === 'loss') {
    await p.getByText(part === 'return' ? 'anbara qaytar' : 'ziyan yaz', { exact: true }).first().click();
    await p.waitForTimeout(500);
    show('D0 dialog', await modal(p));
    const qty = p.locator('input[type="number"]').last();
    for (const v of ['', '0', '99999999', '-5', '50']) {
      await qty.fill(v.replace('-', '')); await p.waitForTimeout(250);
      show(`D1 qty «${v}»`, (await modal(p))?.text.filter((x) => /Maks|ÇOX|Az yazsan|Maksimumdan/.test(x)));
    }
    await qty.fill('50'); await p.waitForTimeout(250);
    await p.getByRole('button', { name: part === 'return' ? 'Anbara qaytar' : 'Ziyan yaz', exact: true }).last().click();
    await p.waitForTimeout(600);
    show('D2 toasts', await toasts(p));
    show('D3 after', await p.evaluate(() => {
      const row = [...document.querySelectorAll('.agri-row')].find((e) => /Parsinka \(stolba\)/.test(e.innerText) && /yer/.test(e.innerText) && e.offsetParent);
      const box = row?.parentElement;
      return box ? box.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30) : null;
    }));
  }
} finally {
  await browser.close();
}
