// Gate BG6 round 1, checker E: BW8j4 rows J4-1 .. J4-20 on the app (sahib@, Quba Bağı): the Məsrəf drawer edge set
// (empty, 0, invalid, decimal, preview 404 «—», 500, 422 R-07f lateReason, double click one POST + spinner), the split
// rows («15-1», «a», «0-3», «1-15, 20» → rowRanges), the sale bodies (local, export on credit with a past due date
// and no preview = Q600 a, note 250 letters = Q572 a, no country), other income 404, the voids ({farmId, reason},
// 409 OVERDRAFT, 409 3.8.5-shipment) and the date fix PATCH (404, body).
// Usage: node scripts/parity/gates/bg6/E/E-j4.mjs [width] > <scratch>/E-j4-<width>.txt
import { launch } from '../lock.mjs';
import {
  btnState, calls, clean, err, flush, go, inject, open, pickFarm, reset, setPage, show, step, toasts, visibleErrors, wait,
  watch,
} from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const iso = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
try {
  console.log(`== width ${width} ==`);
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1500);
  const drawer = () => page.getByRole('dialog').last();
  const pick = async (label, query, option) => {
    const box = drawer().getByRole('combobox', { name: label }).first();
    await box.click();
    if (query) await box.fill(query);
    await wait(page, 400);
    await page.getByRole('option', { name: option }).first().click();
    await wait(page, 300);
  };
  const persons = async () => {
    await pick(/^Tapşırıq verən/, 'Elşən', /^Elşən Quliyev$/);
    await pick(/^Ödəyən/, 'Rauf', /^Rauf Hüseynov$/);
  };
  const save = (name) => drawer().getByRole('button', { name });
  const W = /^(POST|PATCH|PUT) \/v1\/(finance\/(events|sales|other-income)(?!\/preview)|purchases|payments(?!\/preview))/;

  await step('J4-1 / J4-6 / J4-20 expense edge set', async () => {
    await inject(page, 'post', '/v1/finance/events/preview', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
    await wait(page, 1500);
    await persons();
    const amt = drawer().getByRole('textbox', { name: /^Məbləğ/ }).first();
    for (const v of ['', '0', 'abc', '1,234', '0,5']) {
      await amt.fill(v);
      await wait(page, 600);
      show(`amount «${v}» save / errors`, [(await btnState(save('Məsrəfi qeyd et'))).disabled, await visibleErrors(drawer())]);
    }
    show('drawer text (preview 404)', clean(await drawer().innerText()).slice(0, 900));
    await inject(page, 'post', '/v1/finance/events', err(500, 'INTERNAL'));
    await save('Məsrəfi qeyd et').click();
    await wait(page, 1300);
    show('500 toasts / open / save', [await toasts(page), await drawer().count(), await btnState(save('Məsrəfi qeyd et'))]);
    await reset(page);
    await inject(page, 'post', '/v1/finance/events/preview', err(404, 'NOT_FOUND'));
    await inject(page, 'post', '/v1/finance/events', err(422, 'VALIDATION', { rule: 'R-07f', details: { field: 'lateReason' } }));
    await save('Məsrəfi qeyd et').click();
    await wait(page, 1300);
    show('422 R-07f errors / open / save', [await visibleErrors(drawer()), await drawer().count(), await btnState(save('Məsrəfi qeyd et'))]);
    await drawer().getByRole('textbox', { name: /^Qeyd/ }).last().fill('gecikmiş qəbz');
    await wait(page, 500);
    show('after the reason: save', await btnState(save('Məsrəfi qeyd et')));
    await reset(page);
    await inject(page, 'post', '/v1/finance/events/preview', err(404, 'NOT_FOUND'));
    await inject(page, 'post', '/v1/finance/events', { delay: 1500 });
    list.length = 0;
    await save('Məsrəfi qeyd et').dblclick({ timeout: 4000 });
    await wait(page, 250);
    show('in flight save', await btnState(save('Məsrəfi qeyd et')));
    await wait(page, 2400);
    calls('expense', list, W);
    show('toasts', await toasts(page));
    await reset(page);
    flush('expense', log);
  });
  await step('J4-2 / J4-3 split rows, preview 404', async () => {
    await inject(page, 'post', '/v1/finance/events/preview', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Yeni məsrəf' }).click();
    await wait(page, 1500);
    await drawer().getByRole('button', { name: /üzrə bölgü$/ }).click();
    await pick(/^Kvartal — sətir 1/, 'Alma', /^Alma bağı · 2-ci kvartal$/);
    await drawer().getByRole('textbox', { name: 'Məbləğ — sətir 1' }).fill('30');
    for (const v of ['15-1', 'a', '0-3', '1-15, 20']) {
      await drawer().getByRole('textbox', { name: 'Cərgə — sətir 1' }).fill(v);
      await wait(page, 700);
      show(`rows «${v}» error`, (await drawer().getByText(/Cərgə intervalı xətalıdır/).count()) > 0);
    }
    await drawer().getByRole('button', { name: /^\+ Kvartal əlavə et$/ }).click();
    await pick(/^Kvartal — sətir 2/, 'Alma', /^Alma bağı · 3-cü kvartal$/);
    await drawer().getByRole('textbox', { name: 'Məbləğ — sətir 2' }).fill('20');
    await persons();
    await wait(page, 900);
    show('CƏMİ (preview 404)', clean(await drawer().getByText('CƏMİ').locator('..').innerText()));
    show('save', await btnState(save('Məsrəfi qeyd et')));
    await save('Məsrəfi qeyd et').click();
    await wait(page, 1800);
    show('toasts', await toasts(page));
    calls('split', list, W);
    await reset(page);
    flush('split', log);
  });
  await go(page, '/finance?tab=income');
  const fillSale = async () => {
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await drawer().getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await drawer().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  };
  await step('J4-7 / J4-15 local cash sale, preview 404, note 250 (Q572)', async () => {
    await inject(page, 'post', '/v1/finance/sales/preview', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await fillSale();
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    const note = drawer().getByRole('textbox', { name: /^Qeyd/ }).last();
    await note.fill('n'.repeat(250));
    await wait(page, 900);
    show('note 250: length / save / errors', [(await note.inputValue()).length, (await btnState(save('Gəliri qeyd et'))).disabled, await visibleErrors(drawer())]);
    show('amount line', clean(await drawer().getByText('Məbləğ', { exact: true }).locator('..').innerText()));
    await save('Gəliri qeyd et').click();
    await wait(page, 1800);
    show('toasts / open', [await toasts(page), await drawer().count()]);
    calls('local sale', list, W);
    await reset(page);
    if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');
    await wait(page, 600);
    flush('local sale', log);
  });
  await step('J4-9 / J4-10 export on credit, past due, no preview (Q600 a)', async () => {
    await inject(page, 'post', '/v1/finance/sales/preview', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await drawer().getByLabel(/^Tarix/).first().fill(iso(-10));
    await fillSale();
    await drawer().getByRole('button', { name: 'İxrac' }).click();
    await drawer().getByRole('button', { name: 'Nisyə (borc)' }).click();
    await drawer().getByLabel(/^Gözlənilən ödəniş tarixi/).fill(iso(-3));
    await wait(page, 1000);
    show('due reason field visible', await drawer().getByRole('textbox', { name: /^Səbəb \(ən azı 5/ }).count());
    show('due text', (await drawer().getByText(/Ödəniş tarixi keçib/).allInnerTexts()).map(clean));
    show('save (no country)', await btnState(save('Gəliri qeyd et')));
    await save('Gəliri qeyd et').click({ timeout: 1500 }).catch(() => {});
    await wait(page, 900);
    show('no country errors', await visibleErrors(drawer()));
    await drawer().getByRole('textbox', { name: /^Təyinat/ }).fill('Rusiya');
    await drawer().getByRole('textbox', { name: /^Bazar/ }).fill('Moskva');
    const reason = drawer().getByRole('textbox', { name: /^Səbəb \(ən azı 5/ });
    if (await reason.count()) await reason.fill('dəftərdən köçürmə');
    await wait(page, 700);
    await save('Gəliri qeyd et').click();
    await wait(page, 1800);
    show('toasts / open / errors', [await toasts(page), await drawer().count(), await visibleErrors(drawer()).catch(() => [])]);
    calls('export credit', list, W);
    await reset(page);
    if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');
    await wait(page, 600);
    flush('export credit', log);
  });
  await step('J4-16 other income 404', async () => {
    await inject(page, 'post', '/v1/finance/other-income', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await drawer().getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await drawer().getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
    await drawer().getByRole('textbox', { name: /^Məbləğ/ }).fill('80');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await save('Gəliri qeyd et').click();
    await wait(page, 1500);
    show('toasts / open', [await toasts(page), await drawer().count()]);
    calls('other income', list, W);
    await reset(page);
    await page.keyboard.press('Escape');
    await wait(page, 600);
    flush('other income', log);
  });
  await step('J4-19 sale void 409 OVERDRAFT, 409 3.8.5-shipment', async () => {
    const x = page.getByRole('button', { name: /— ləğv et$/ }).first();
    show('sale × ', await x.getAttribute('aria-label'));
    for (const e of [err(409, 'OVERDRAFT'), err(409, 'STALE_UPDATE', { rule: '3.8.5-shipment' })]) {
      await x.click();
      await wait(page, 800);
      await page.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('canlı yoxlama');
      await inject(page, 'post', '/v1/finance/events/:id/cancel', e);
      await page.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
      await wait(page, 1300);
      show(`${e.body.error.code} ${e.body.error.rule ?? ''} toasts / dialog`, [await toasts(page), (await page.getByRole('dialog').count()) ? clean(await page.getByRole('dialog').first().innerText()).slice(0, 300) : 'closed']);
      await reset(page);
      if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');
      await wait(page, 500);
    }
    calls('sale void', list, /cancel|void/);
    flush('sale void', log);
  });
  await step('J4-17 void the new expense and a purchase', async () => {
    await go(page, '/finance?tab=opex');
    for (const doc of ['MS-0', 'MA-001']) {
      const s = page.getByRole('textbox', { name: 'Məsrəflərdə axtar' });
      await s.fill(doc === 'MS-0' ? 'MS-0' : doc);
      await wait(page, 1300);
      const x = page.getByRole('button', { name: /— ləğv et$/ }).first();
      show(`${doc} × `, await x.getAttribute('aria-label'));
      await x.click();
      await wait(page, 800);
      await page.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('canlı yoxlama');
      await page.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
      await wait(page, 1500);
      show(`${doc} toasts`, await toasts(page));
    }
    await page.getByRole('textbox', { name: 'Məsrəflərdə axtar' }).fill('');
    await wait(page, 1000);
    calls('voids', list, /cancel|void/);
    flush('voids', log);
  });
  await step('J4-18 date fix: 404, then the mock', async () => {
    await page.getByRole('button', { name: 'MS-004 — ətraflı bax' }).first().click();
    await wait(page, 1500);
    const d = page.getByRole('dialog').first();
    await d.getByLabel('TARİXİ DÜZƏLT').fill(iso(-60));
    await inject(page, 'patch', '/v1/finance/events/:id/business-date', err(404, 'NOT_FOUND'));
    await d.getByRole('button', { name: 'Tarixi saxla' }).click();
    await wait(page, 1300);
    show('404 toasts', await toasts(page));
    await reset(page);
    await d.getByRole('button', { name: 'Tarixi saxla' }).click();
    await wait(page, 1500);
    show('after save', clean(await d.innerText()).slice(0, 250));
    calls('date fix', list, /business-date/);
    flush('date fix', log);
  });
} finally {
  await browser.close();
}
