// BG6 round 2, G-34 (J6-17), G-27 (Q614 b) and lead 1 (PHI without the preview). Seeds a purchase lot LT-009 (Fuji
// 400 kq, 20.10.2026) into the page's own mock db as the fix-r1 script did, then in «Yeni gəlir» (sahib@, Quba):
//  A preview 404 (injected through the page's MSW worker): Fuji 10 kq × 2 ₼, the lots reads and their query, the
//    own-or-lot choice, «Lotdan», options, save state, a sale day before the lot (01.10.2026: the read again and the
//    choice), «Öz yığımı», the saved body (`lotTakes`, no `shipReminderDays`).
//  B preview on (regression): Fuji 10 kq, the lot block from the preview, no varietyId read, the body.
//  C G-27: untouched reminder → no key; «12» → 12; «12» then «30» → 30; export sale untouched → no key.
//  D lead 1: Golden 50 kq with the preview 404: the save, its answer, toasts, any reason box.
// Usage: node scripts/parity/gates/bg6/r2/sale.mjs <width> > <scratch>/sale-<w>.txt
import { launch } from '../lock.mjs';
import { btnState, clean, err, inject, open, pickFarm, reset, setPage, show, step, toasts, wait, watch } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  setPage(page);
  const list = watch(page);
  const answers = [];
  page.on('response', async (r) => {
    if (r.request().method() === 'POST' && new URL(r.url()).pathname === '/v1/finance/sales')
      answers.push(`${r.status()} ${clean(await r.text().catch(() => '')).slice(0, 300)}`);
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
  const dialog = () => page.getByRole('dialog').last();
  const pick = async (label, query, option) => {
    const box = dialog().getByRole('combobox', { name: label }).first();
    await box.click();
    await box.fill(query);
    await wait(page, 400);
    await page.getByRole('option', { name: option }).first().click();
    await wait(page, 300);
  };
  const fill = async (sort, sortOption, qty) => {
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await pick(/^Məhsul & sort/, sort, sortOption);
    await dialog().getByRole('textbox', { name: /^Miqdar/ }).fill(qty);
    await dialog().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(page, 1500);
  };
  const save = () => dialog().getByRole('button', { name: 'Gəliri qeyd et' });
  const lotReads = () => list.filter((c) => /GET \/v1\/finance\/lots \?/.test(c)).map((c) => c.slice(0, 140));
  const lotText = () =>
    dialog().evaluate((d) => [...d.querySelectorAll('p, button')].filter((x) => /LT-0|lot|Lot/.test(x.innerText) && x.offsetParent).map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 140)).slice(0, 6));
  const body = () => list.filter((c) => /^POST \/v1\/finance\/sales /.test(c)).map((c) => clean(c).replace(/"clientUuid":"[^"]+",/, '').slice(0, 420));
  const close = async () => {
    for (let i = 0; i < 3 && (await page.getByRole('dialog').count()); i += 1) {
      await page.keyboard.press('Escape');
      await wait(page, 400);
    }
  };

  await step('A Fuji, preview 404', async () => {
    await inject(page, 'post', '/v1/finance/sales/preview', err(404, 'NOT_FOUND'));
    list.length = 0;
    await fill('Fuji', /^Fuji — Alma/, '10');
    show('A lot reads', lotReads());
    show('A choice / own / save', [await dialog().getByRole('button', { name: 'Lotdan' }).count(), await dialog().getByRole('button', { name: 'Öz yığımı' }).count(), await btnState(save())]);
    show('A lot texts', await lotText());
    // Sale day before the lot was bought.
    list.length = 0;
    const date = dialog().locator('input[type=date]').first();
    await date.fill('2026-10-01');
    await wait(page, 1500);
    show('A day 01.10.2026: lot reads / choice', [lotReads(), await dialog().getByRole('button', { name: 'Lotdan' }).count()]);
    await date.fill('2026-12-02');
    await wait(page, 1500);
    show('A back to today: choice', await dialog().getByRole('button', { name: 'Lotdan' }).count());
    await dialog().getByRole('button', { name: 'Öz yığımı' }).click();
    await wait(page, 600);
    show('A «Öz yığımı»: save / lot texts', [await btnState(save()), await lotText()]);
    await dialog().getByRole('button', { name: 'Lotdan' }).click();
    await wait(page, 600);
    const select = dialog().getByRole('combobox', { name: 'Lot — sətir 1' });
    show('A «Lotdan»: line lot / options / qty / save', [await select.inputValue(), await select.evaluate((s) => [...s.options].map((o) => o.text)), await dialog().getByRole('textbox', { name: 'Lotdan kq — sətir 1' }).inputValue().catch(() => 'no qty box'), await btnState(save())]);
    await dialog().getByRole('textbox', { name: 'Lotdan kq — sətir 1' }).fill('500').catch(() => {});
    await wait(page, 500);
    show('A qty 500 of 10 kq (over the sale, over the rest): save / texts', [await btnState(save()), await lotText()]);
    await dialog().getByRole('textbox', { name: 'Lotdan kq — sətir 1' }).fill('10').catch(() => {});
    await wait(page, 500);
    list.length = 0;
    answers.length = 0;
    await save().click();
    await wait(page, 1800);
    show('A body', body());
    show('A answer / toasts', [answers, await toasts(page)]);
    await close();
    await reset(page);
  });

  await step('B Fuji, preview on', async () => {
    list.length = 0;
    await fill('Fuji', /^Fuji — Alma/, '10');
    show('B lot reads with varietyId', lotReads().filter((c) => /varietyId/.test(c)));
    show('B choice / save / texts', [await dialog().getByRole('button', { name: 'Lotdan' }).count(), await btnState(save()), await lotText()]);
    await close();
  });

  const reminder = () => dialog().getByRole('textbox', { name: /^Göndərmə xatırlatması/ });
  for (const [tag, values] of [
    ['C untouched', []],
    ['C 12', ['12']],
    ['C 12 then 30', ['12', '30']],
  ]) {
    await step(tag, async () => {
      await fill('Fuji', /^Fuji — Alma/, '5');
      if (await dialog().getByRole('button', { name: 'Öz yığımı' }).count()) await dialog().getByRole('button', { name: 'Öz yığımı' }).click();
      for (const v of values) {
        await reminder().fill(v);
        await wait(page, 300);
      }
      show(`${tag} reminder value`, await reminder().inputValue().catch(() => 'no field'));
      list.length = 0;
      await save().click();
      await wait(page, 1800);
      show(`${tag} body`, body());
      show(`${tag} toasts`, await toasts(page));
      await close();
    });
  }

  await step('D Golden, preview 404 (lead 1)', async () => {
    await inject(page, 'post', '/v1/finance/sales/preview', err(404, 'NOT_FOUND'));
    await fill('Golden', /^Golden — Alma/, '50');
    if (await dialog().getByRole('button', { name: 'Öz yığımı' }).count()) await dialog().getByRole('button', { name: 'Öz yığımı' }).click();
    await wait(page, 500);
    show('D save before', await btnState(save()));
    list.length = 0;
    answers.length = 0;
    await save().click();
    await wait(page, 1800);
    show('D body', body());
    show('D answer', answers);
    show('D toasts / dialog / PHI box', [await toasts(page), await page.getByRole('dialog').count(), await dialog().evaluate((d) => [...d.querySelectorAll('p, textarea, input')].filter((x) => /PHI|phi|təhlükəsiz/i.test(x.innerText ?? x.getAttribute('aria-label') ?? '')).map((x) => (x.innerText || x.getAttribute('aria-label')).slice(0, 120))).catch(() => null)]);
    await close();
    await reset(page);
  });

  await step('D2 Golden, preview on (reference)', async () => {
    await fill('Golden', /^Golden — Alma/, '50');
    if (await dialog().getByRole('button', { name: 'Öz yığımı' }).count()) await dialog().getByRole('button', { name: 'Öz yığımı' }).click();
    await wait(page, 800);
    show('D2 PHI box / save', [await dialog().evaluate((d) => [...d.querySelectorAll('p')].filter((x) => /PHI|təhlükəsiz/i.test(x.innerText)).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))), await btnState(save())]);
    await close();
  });
  show('overflow', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
} finally {
  await browser.close();
}
