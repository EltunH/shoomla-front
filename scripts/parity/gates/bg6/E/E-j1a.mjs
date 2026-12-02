// Gate BG6 round 1, checker E: BW8j1 rows J1-1 .. J1-8, J1-11 .. J1-16, J1-18 on the app (sahib@, Quba Bağı): the kassa
// reads (query keys), cashbook chips / search, and the «Kassa əməliyyatı» drawer edge set (empty, 0, invalid, decimal,
// note rule, Escape, double click = one POST with a spinner in flight, 500, 409 OVERDRAFT, 403 R-53, preview 404),
// the CASH_IN / CASH_OUT / TRANSFER bodies (debt on / off, Q594 b). Failures go in front of the page's MSW (worker.use).
// Usage: node scripts/parity/gates/bg6/E/E-j1a.mjs [width] > <scratch>/E-j1a-<width>.txt
import { launch } from '../lock.mjs';
import {
  btnState, calls, clean, err, flush, inject, open, overflow, pickFarm, reset, setPage, show, step, toasts, visibleErrors,
  wait, watch,
} from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=cash', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1500);
  const drawer = () => page.getByRole('dialog', { name: 'Kassa əməliyyatı' });
  const saveBtn = () => drawer().getByRole('button', { name: 'Əməliyyatı qeyd et' });
  const pick = async (label, option) => {
    const box = drawer().getByRole('combobox', { name: label }).first();
    await box.click();
    await wait(page, 400);
    await page.getByRole('option', { name: option, exact: true }).first().click();
    await wait(page, 300);
  };
  const openOp = async (op) => {
    await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
    await drawer().waitFor();
    await wait(page, 700);
    await drawer().getByRole('combobox', { name: 'Əməliyyat növü' }).selectOption(op);
    await wait(page, 500);
  };
  const amount = () => drawer().getByRole('textbox', { name: /^Məbləğ/ });
  const posts = () => list.filter((c) => c.startsWith('POST /v1/cash-operations ')).length;

  await step('J1-1 / J1-4 / J1-8 / J1-19 reads', async () => {
    show('reads at sign-in', [...new Set(log.reqs.filter((r) => /accounts|cash-operations|cash-persons|dashboard|inter-farm|cashbook/.test(r)))]);
    list.length = 0;
    show('cards', (await page.getByText(/— kassa qalığı$/).evaluateAll((n) => n.map((x) => x.parentElement.innerText))).map(clean));
    show('cashbook rows', (await page.locator('main table tbody tr').allInnerTexts()).slice(0, 5).map((r) => clean(r).slice(0, 160)));
    show('older line', (await page.getByText(/köhnə/).allInnerTexts()).map(clean).slice(0, 3));
    show('overflow', await overflow(page));
    flush('reads', log);
  });
  await step('J1-6 search «Araz», then «A»', async () => {
    const box = page.getByRole('textbox', { name: 'Kassa hərəkətlərində axtar' });
    await box.fill('Araz');
    await wait(page, 1300);
    show('Araz rows', (await page.locator('main table tbody tr').allInnerTexts()).slice(0, 3).map((r) => clean(r).slice(0, 120)));
    await box.fill('A');
    await wait(page, 1300);
    await box.fill('');
    await wait(page, 1000);
    calls('search', list, /cashbook/);
  });
  await step('J1-5 chips', async () => {
    const chips = await page.locator('main').getByRole('button', { name: /^(Hamısı|KS|ÖD|Anbar|Məsrəf|Gəlir|Sərmayə|Sayım)/ }).allInnerTexts();
    show('chips', chips.map(clean));
    await page.getByRole('button', { name: 'ÖD — alınan', exact: true }).click();
    await wait(page, 1200);
    show('ÖD alınan strip', (await page.getByText(/^Cəmi alınan/).allInnerTexts()).map(clean));
    await page.getByRole('button', { name: 'Hamısı', exact: true }).click();
    await wait(page, 1000);
    calls('chips', list, /cashbook/);
  });
  await step('J1-15 opening read + kinds', async () => {
    await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
    await drawer().waitFor();
    await wait(page, 900);
    show('kinds', await drawer().getByRole('combobox', { name: 'Əməliyyat növü' }).locator('option').allInnerTexts());
    show('drawer box', await drawer().evaluate((d) => { const r = d.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width), Math.round(r.height)]; }));
    calls('opening', list, /cash-operations|cash-persons|employees|preview/);
    await page.keyboard.press('Escape');
    await wait(page, 500);
    show('Escape closes empty drawer', (await drawer().count()) === 0);
  });
  await step('J1-13 CASH_OUT edge set', async () => {
    await openOp('CASH_OUT');
    await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
    await pick(/^Ödəyən/, 'Rauf Hüseynov');
    for (const v of ['', '0', 'abc', '-5', '1,234', '0,5']) {
      await amount().fill(v);
      await wait(page, 500);
      show(`amount «${v}» → value / save`, [await amount().inputValue(), (await btnState(saveBtn())).disabled]);
    }
    show('note error (empty note)', await visibleErrors(drawer()));
    await drawer().getByRole('textbox', { name: /^Qeyd/ }).fill('ab');
    await wait(page, 300);
    show('note «ab» errors / save disabled', [await visibleErrors(drawer()), (await btnState(saveBtn())).disabled]);
    await drawer().getByRole('textbox', { name: /^Qeyd/ }).fill('kredit faizi');
    await wait(page, 600);
    show('complete: save disabled', (await btnState(saveBtn())).disabled);
    show('kassa line', (await drawer().getByText(/kassası · qalıq/).allInnerTexts()).map(clean));
    // 500
    await inject(page, 'post', '/v1/cash-operations', err(500, 'INTERNAL'));
    await saveBtn().click();
    await wait(page, 1500);
    show('500 toasts / drawer open / save', [await toasts(page), await drawer().count(), await btnState(saveBtn())]);
    await reset(page);
    // 409 OVERDRAFT
    await inject(page, 'post', '/v1/cash-operations', err(409, 'OVERDRAFT'));
    await saveBtn().click();
    await wait(page, 1500);
    show('409 OVERDRAFT callout / drawer / save', [clean(await drawer().innerText()).match(/Məbləğ \(₼\).*?Qeyd/)?.[0], await drawer().count(), (await btnState(saveBtn())).disabled]);
    await reset(page);
    // 403 R-53 on paidById
    await amount().fill('0,6');
    await wait(page, 700);
    await inject(page, 'post', '/v1/cash-operations', err(403, 'FORBIDDEN_SCOPE', { rule: 'R-53', details: { field: 'paidById' } }));
    await saveBtn().click();
    await wait(page, 1500);
    show('403 R-53 errors / drawer', [await visibleErrors(drawer()), await drawer().count()]);
    await reset(page);
    // double click with a delayed answer: one POST, spinner in flight
    await amount().fill('0,5');
    await wait(page, 700);
    list.length = 0;
    await inject(page, 'post', '/v1/cash-operations', { delay: 1500 });
    await saveBtn().dblclick();
    await wait(page, 250);
    show('in flight save / cancel', [await btnState(saveBtn()), await drawer().getByRole('button', { name: 'Ləğv et' }).first().isDisabled().catch(() => 'n/a')]);
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('Escape in flight keeps drawer', await drawer().count());
    await wait(page, 2200);
    show('POST count', posts());
    calls('cash out', list, /POST/);
    show('toasts', await toasts(page));
    show('drawer open after', await drawer().count());
    await reset(page);
    flush('cash out', log);
  });
  await step('J1-16 preview 404: kassa line «—», save enabled', async () => {
    await inject(page, 'post', '/v1/cash-operations/preview', err(404, 'NOT_FOUND'));
    await openOp('OWNER_WITHDRAWAL');
    await amount().fill('999999');
    await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
    await pick(/^Ödəyən/, 'Elçin Şəfa');
    await wait(page, 1200);
    show('drawer text', clean(await drawer().innerText()).slice(0, 700));
    show('save', await btnState(saveBtn()));
    await reset(page);
    await page.keyboard.press('Escape');
    await wait(page, 600);
    calls('preview 404', list, /preview/);
    flush('preview 404', log);
  });
  await step('J1-11 / J1-12 CASH_IN with a party', async () => {
    await openOp('CASH_IN');
    show('party options', (await drawer().getByRole('combobox', { name: /^Tərəf/ }).count()));
    await pick(/^Tərəf/, 'Bakı Marketləri ASC');
    await amount().fill('200');
    await pick(/^Qəbul edən/, 'Elçin Şəfa');
    await saveBtn().click();
    await wait(page, 1500);
    show('toasts', await toasts(page));
    calls('cash in', list, /POST/);
    flush('cash in', log);
  });
  await step('J1-14 transfer debt on then off', async () => {
    for (const debt of [true, false]) {
      await openOp('TRANSFER');
      await drawer().getByRole('button', { name: /^Pul göndər/ }).click();
      await drawer().getByRole('combobox', { name: /^Digər bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
      await wait(page, 500);
      await amount().fill('1');
      if (!debt) await drawer().getByRole('checkbox').first().uncheck();
      await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
      await pick(/^Ödəyən/, 'Elçin Şəfa');
      await saveBtn().click();
      await wait(page, 1500);
      show(`debt ${debt} toasts`, await toasts(page));
    }
    calls('transfer', list, /POST/);
    flush('transfer', log);
  });
  show('overflow end', await overflow(page));
} finally {
  await browser.close();
}
