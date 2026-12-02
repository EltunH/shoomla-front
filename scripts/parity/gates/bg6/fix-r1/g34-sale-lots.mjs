// BG6 fix round 1, G-34 (J6-17): the sale drawer's lot block without the sale preview. Seeds a purchase lot LT-009
// (Fuji 400 kq; Golden has a PHI batch today, whose reason only the preview asks) into the page's own mock db, answers
// `POST /v1/finance/sales/preview` 404 through the page's MSW worker (`E/h.mjs inject`), then: Fuji 10 kq × 2 ₼, the
// own-or-lot choice, «Lotdan», the line's lot options, the save body and answer; the `GET /v1/finance/lots` reads with
// their query. sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/fix-r1/g34-sale-lots.mjs <width> > <scratch>/g34-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, err, inject, open, pickFarm, setPage, show, step, toasts, wait, watch } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  setPage(page);
  const list = watch(page);
  const answers = [];
  page.on('response', async (r) => {
    if (r.request().method() === 'POST' && new URL(r.url()).pathname === '/v1/finance/sales')
      answers.push(`${r.status()} ${clean(await r.text().catch(() => '')).slice(0, 220)}`);
  });
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);
  await page.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const { db } = await import(names.find((n) => n.includes('/src/mocks/db.ts')));
    db.storageLots.push({
      ...structuredClone(db.storageLots[0]),
      id: 'lot-buy',
      docNo: 'LT-009',
      businessDate: '2026-10-20',
      isPurchase: true,
      location: { kind: 'OWN' },
      lines: [{ varietyName: 'Fuji', quantityGram: 400000, unitPrice: 50 }],
    });
  });
  await inject(page, 'post', '/v1/finance/sales/preview', err(404, 'NOT_FOUND'));
  const dialog = () => page.getByRole('dialog').last();
  const pick = async (label, query, option) => {
    const box = dialog().getByRole('combobox', { name: label }).first();
    await box.click();
    await box.fill(query);
    await wait(page, 400);
    await page.getByRole('option', { name: option }).first().click();
    await wait(page, 300);
  };
  await step('Fuji, preview 404', async () => {
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await dialog().getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await dialog().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(page, 1500);
    const save = dialog().getByRole('button', { name: 'Gəliri qeyd et' });
    const choice = dialog().getByRole('button', { name: 'Lotdan' });
    show('lot reads', list.filter((c) => /GET \/v1\/finance\/lots \?/.test(c)).map((c) => c.slice(0, 140)));
    show('choice buttons / save before the choice', [await choice.count(), await dialog().getByRole('button', { name: 'Öz yığımı' }).count(), await btnState(save)]);
    const box = await dialog().evaluate((d) => {
      const c = [...d.querySelectorAll('p')].find((x) => /LT-009/.test(x.innerText));
      const r = c?.closest('div')?.getBoundingClientRect();
      return c ? `${c.innerText.replace(/\s+/g, ' ').trim()} | ${Math.round(r.width)}x${Math.round(r.height)}` : null;
    });
    show('choice text', box);
    await choice.click();
    await wait(page, 800);
    const select = dialog().getByRole('combobox', { name: 'Lot — sətir 1' });
    show('line lot / options / qty', [
      await select.inputValue(),
      await select.evaluate((s) => [...s.options].map((o) => o.text)),
      await dialog().getByRole('textbox', { name: 'Lotdan kq — sətir 1' }).inputValue().catch(() => 'no qty box'),
    ]);
    show('save after «Lotdan»', await btnState(save));
    list.length = 0;
    await save.click();
    await wait(page, 1800);
    show('writes', list.filter((c) => /^POST \/v1\/finance\/sales /.test(c)).map((c) => clean(c).replace(/"clientUuid":"[^"]+",/, '').slice(0, 400)));
    show('toasts', await toasts(page));
    show('sale answers', answers);
  });
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
