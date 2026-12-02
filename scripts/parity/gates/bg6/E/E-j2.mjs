// Gate BG6 round 1, checker E: BW8j2 rows J2-1 .. J2-19 on the app (sahib@, Quba Bağı): the balance reads (query keys),
// the party detail read, the supplier payment edge set (empty, 0, invalid, decimal, note 250 letters (Q572 a), preview
// 404, 403 R-53, 409 OVERDRAFT, 500, double click one POST + spinner) and its body, the customer / crew / employee
// bodies, a payment void 423 LOCKED R-52, J1-3 (a farm without a /accounts/cash row), «Bütün bağlar», Menecer / Baxış.
// Usage: node scripts/parity/gates/bg6/E/E-j2.mjs [width] > <scratch>/E-j2-<width>.txt
import { launch } from '../lock.mjs';
import {
  btnState, calls, clean, err, flush, inject, open, overflow, pickFarm, reset, setPage, show, step, toasts, visibleErrors,
  wait, watch,
} from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  const { page, log, context } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=cash', width });
  setPage(page);
  const list = watch(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1500);
  show('reads at sign-in', [...new Set(log.reqs.filter((r) => /balances|payroll|salaries\/pending|nisye/.test(r)))]);
  const card = (label) => page.getByRole('button', { name: new RegExp(`^${label}`) }).first();
  const sectionOf = (h) => page.locator('section', { has: page.getByRole('heading', { name: new RegExp(`^${h}`) }) }).first();
  const dlg = (name) => page.getByRole('dialog', { name });
  const pick = async (host, label, option) => {
    await host.getByRole('combobox', { name: label }).click();
    await wait(page, 500);
    await page.getByRole('option', { name: option, exact: true }).first().click();
    await wait(page, 400);
  };
  const posts = () => list.filter((c) => /^POST \/v1\/payments/.test(c) && !/preview|cancel/.test(c));

  await step('J2-7 / J2-6 cards and «Bu gün»', async () => {
    show('cards', await Promise.all(['Bu gün', 'Alacaq — kənar', 'Verəcək — kənar'].map(async (l) => clean(await card(l).innerText()))));
    show('pay today', clean(await sectionOf('Verəcəyik — bu gün').innerText()).slice(0, 400));
  });
  await step('J2-3 Verəcək + J2-9 supplier payment edge set', async () => {
    await card('Verəcək — kənar').click();
    await wait(page, 1500);
    show('payables', clean(await sectionOf('Verəcək — kənar tərəflər').innerText()).slice(0, 700));
    calls('payables reads', list, /balances/);
    await inject(page, 'post', '/v1/payments/preview', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Ödə — AgroKimya MMC', exact: true }).first().click();
    const host = dlg('Ödə — AgroKimya MMC');
    await host.waitFor();
    await wait(page, 1200);
    show('dialog (preview 404)', clean(await host.innerText()).slice(0, 900));
    show('payer prefill', await host.getByRole('combobox', { name: /^Ödəyən/ }).inputValue());
    for (let i = 0; i < 2; i += 1) {
      await host.getByRole('button', { name: 'Seç', exact: true }).first().click();
      await wait(page, 600);
    }
    await pick(host, /^Ödənişi tapşıran/, 'Elşən Quliyev');
    const save = () => host.getByRole('button', { name: 'Ödənişi qeyd et' });
    const amt = host.getByRole('textbox', { name: /^Məbləğ/ });
    show('amount prefill', await amt.inputValue());
    for (const v of ['', '0', 'abc', '1,234', '0,5']) {
      await amt.fill(v);
      await wait(page, 500);
      show(`amount «${v}» save / errors`, [(await btnState(save())).disabled, await visibleErrors(host)]);
    }
    await host.getByRole('textbox', { name: /^Qeyd/ }).fill('n'.repeat(250));
    await wait(page, 300);
    show('note 250: value length / save / errors', [(await host.getByRole('textbox', { name: /^Qeyd/ }).inputValue()).length, (await btnState(save())).disabled, await visibleErrors(host)]);
    await inject(page, 'post', '/v1/payments', err(403, 'FORBIDDEN_SCOPE', { rule: 'R-53', details: { field: 'paidById' } }));
    await save().click();
    await wait(page, 1300);
    show('403 R-53 errors / open', [await visibleErrors(host), await host.count()]);
    await reset(page);
    await inject(page, 'post', '/v1/payments/preview', err(404, 'NOT_FOUND'));
    await inject(page, 'post', '/v1/payments', err(409, 'OVERDRAFT'));
    await save().click();
    await wait(page, 1300);
    show('409 text / open', [clean(await host.innerText()).match(/Kassa qalığı bu arada[^.]*/)?.[0] ?? 'none', await host.count()]);
    await reset(page);
    await inject(page, 'post', '/v1/payments/preview', err(404, 'NOT_FOUND'));
    await inject(page, 'post', '/v1/payments', err(500, 'INTERNAL'));
    await save().click();
    await wait(page, 1300);
    show('500 toasts / open / save', [await toasts(page), await host.count(), await btnState(save())]);
    await reset(page);
    await inject(page, 'post', '/v1/payments/preview', err(404, 'NOT_FOUND'));
    await host.getByRole('textbox', { name: /^Qeyd/ }).fill('BG6 E');
    // J1-3: the next /accounts/cash answer has no row for this farm.
    await inject(page, 'get', '/v1/accounts/cash', { status: 200, body: { data: [] } });
    await inject(page, 'post', '/v1/payments', { delay: 1500 });
    list.length = 0;
    await save().dblclick();
    await wait(page, 250);
    show('in flight save', await btnState(save()));
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('Escape in flight keeps dialog', await host.count());
    await wait(page, 2400);
    show('POST count', posts().length);
    calls('supplier', list, /^POST \/v1\/payments/);
    show('toasts', await toasts(page));
    await wait(page, 1000);
    show('J1-3 kassa card with no row', (await page.getByText(/— kassa qalığı$/).evaluateAll((n) => n.map((x) => x.parentElement.innerText))).map(clean));
    await reset(page);
    flush('supplier', log);
  });
  await step('J2-11 crew', async () => {
    await page.getByRole('button', { name: 'Ödə — Həmyəlidən gələnlər', exact: true }).first().click();
    const host = dlg('Ödə — Həmyəlidən gələnlər');
    await host.waitFor();
    await wait(page, 1200);
    await host.getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
    await pick(host, /^Ödənişi tapşıran/, 'Elşən Quliyev');
    await host.getByRole('button', { name: 'Ödənişi qeyd et' }).click();
    await wait(page, 1600);
    show('toasts', await toasts(page));
    calls('crew', list, /^POST \/v1\/payments/);
    flush('crew', log);
  });
  await step('J2-12 employee', async () => {
    const section = sectionOf('Verəcək — kənar tərəflər');
    const chip = section.getByRole('button', { name: 'İşçi', exact: true });
    if (await chip.count()) {
      await chip.click();
      await wait(page, 600);
      const b = section.getByRole('button', { name: 'Ödə — Kamran Əliyev', exact: true }).first();
      const title = await b.getAttribute('aria-label');
      show('employee row', title);
      await b.click();
      const host = dlg(title);
      await host.waitFor();
      await wait(page, 1200);
      await host.getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
      await pick(host, /^Ödənişi tapşıran/, 'Elşən Quliyev');
      await host.getByRole('button', { name: 'Ödənişi qeyd et' }).click();
      await wait(page, 1600);
      show('toasts', await toasts(page));
      await section.getByRole('button', { name: 'Hamısı', exact: true }).click().catch(() => {});
    } else show('employee chip', 'none');
    calls('employee', list, /^POST \/v1\/payments/);
    flush('employee', log);
  });
  await step('J2-1 / J2-8 / J2-10 Alacaq, party detail, customer pays', async () => {
    await card('Alacaq — kənar').click();
    await wait(page, 1500);
    show('receivables', clean(await sectionOf('Alacaq — kənar tərəflər').innerText()).slice(0, 500));
    await sectionOf('Alacaq — kənar tərəflər').getByRole('button', { name: 'Aaf Meyvə MMC — detallar' }).click();
    const d = dlg('Aaf Meyvə MMC');
    await d.waitFor();
    await wait(page, 1200);
    show('party detail', clean(await d.innerText()).slice(0, 700));
    await page.keyboard.press('Escape');
    await wait(page, 500);
    await page.getByRole('button', { name: 'Ödəniş al — Aaf Meyvə MMC', exact: true }).first().click();
    const host = dlg('Ödəniş al — Aaf Meyvə MMC');
    await host.waitFor();
    await wait(page, 1200);
    await host.getByRole('textbox', { name: /^Məbləğ/ }).fill('1');
    await pick(host, /^Qəbul edən/, 'Elşən Quliyev');
    await host.getByRole('button', { name: 'Ödənişi qeyd et' }).click();
    await wait(page, 1600);
    show('toasts', await toasts(page));
    calls('customer', list, /balances|^POST \/v1\/payments/);
    flush('customer', log);
  });
  await step('J2-15 void 423 LOCKED R-52', async () => {
    await page.getByRole('button', { name: /ödənişini ləğv et$/ }).first().click();
    const host = dlg('Maliyyə qeydini ləğv et?');
    await host.waitFor();
    await host.getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv məbləğ');
    await inject(page, 'post', '/v1/payments/:id/cancel', err(423, 'LOCKED', { rule: 'R-52' }));
    await host.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 1300);
    show('423 toasts / open', [await toasts(page), await host.count()]);
    await reset(page);
    await page.keyboard.press('Escape');
    flush('void', log);
  });
  await step('J2-19 «Bütün bağlar»', async () => {
    list.length = 0;
    await pickFarm(page, 'Bütün bağlar');
    await wait(page, 1500);
    await card('Verəcək — kənar').click();
    await wait(page, 1500);
    show('pay buttons all', await page.getByRole('button', { name: /^(Ödə|Ödəniş al) — / }).count());
    calls('all', list, /balances|payroll|salaries/);
    show('overflow', await overflow(page));
    flush('all', log);
  });
  await context.close();
  for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
    await step(`J2-18 ${email}`, async () => {
      const o = await open(browser, { email, path: '/finance?tab=cash', width });
      setPage(o.page);
      await wait(o.page, 1200);
      await o.page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
      await wait(o.page, 1500);
      show(`${email} pay buttons`, await o.page.getByRole('button', { name: /^(Ödə|Ödəniş al) — / }).evaluateAll((n) => n.map((x) => x.getAttribute('aria-label') || x.innerText)));
      await o.page.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
      await wait(o.page, 1200);
      show(`${email} receive buttons`, await o.page.getByRole('button', { name: /^Ödəniş al — / }).count());
      flush(email, o.log);
      await o.context.close();
    });
  }
} finally {
  await browser.close();
}
