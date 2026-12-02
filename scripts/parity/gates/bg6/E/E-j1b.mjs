// Gate BG6 round 1, checker E: BW8j1 rows J1-2, J1-9, J1-10, J1-17, J1-20 and BW8j2 J2-15 on the app: the kassa count
// edge set (empty, 0, invalid, decimal, preview 404 «—», 422 reason, double click one POST + spinner), the voids of a
// KS row / a count / a payment (reason 201 letters, 409 STALE_UPDATE, 422 3.9.5-payee, 423, the {farmId, reason} body),
// «Bütün bağlar» (sahib) and the Menecer / Baxış write controls.
// Usage: node scripts/parity/gates/bg6/E/E-j1b.mjs [width] > <scratch>/E-j1b-<width>.txt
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
  await wait(page, 1200);
  const count = () => page.getByRole('dialog', { name: /^Kassa sayımı/ });
  const countSave = () => count().getByRole('button', { name: 'Sayımı qeyd et' });
  const sum = () => count().getByRole('textbox', { name: /^Sayılan məbləğ/ });
  const why = () => count().getByRole('textbox', { name: /^Fərqin səbəbi/ });

  await step('J1-17 count edge set, preview 404', async () => {
    await inject(page, 'post', '/v1/cash-counts/preview', err(404, 'NOT_FOUND'));
    await page.getByRole('button', { name: 'Kassanı say' }).first().click();
    await count().waitFor();
    await wait(page, 800);
    for (const v of ['', '0', 'abc', '0,555', '1 234,50']) {
      await sum().fill(v);
      await wait(page, 900);
      show(`count «${v}» save / text`, [(await btnState(countSave())).disabled, clean(await count().innerText()).slice(0, 260)]);
    }
    await why().fill('abc');
    await wait(page, 300);
    show('reason «abc» save / errors', [(await btnState(countSave())).disabled, await visibleErrors(count())]);
    await why().fill('x'.repeat(201));
    await wait(page, 300);
    show('reason 201 save / errors', [(await btnState(countSave())).disabled, await visibleErrors(count())]);
    await why().fill('');
    await inject(page, 'post', '/v1/cash-counts', err(422, 'VALIDATION', { rule: '3.9.5-count', details: { field: 'reason' } }));
    await countSave().click();
    await wait(page, 1300);
    show('422 reason errors / open', [await visibleErrors(count()), await count().count()]);
    await reset(page);
    await inject(page, 'post', '/v1/cash-counts/preview', err(404, 'NOT_FOUND'));
    await why().fill('sayım fərqi');
    await inject(page, 'post', '/v1/cash-counts', err(500, 'INTERNAL'));
    await countSave().click();
    await wait(page, 1300);
    show('500 toasts / open / save', [await toasts(page), await count().count(), await btnState(countSave())]);
    await reset(page);
    await inject(page, 'post', '/v1/cash-counts/preview', err(404, 'NOT_FOUND'));
    await inject(page, 'post', '/v1/cash-counts', { delay: 1500 });
    list.length = 0;
    await countSave().dblclick();
    await wait(page, 250);
    show('in flight save', await btnState(countSave()));
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('Escape in flight keeps dialog', await count().count());
    await wait(page, 2300);
    calls('count', list, /^POST \/v1\/cash-counts /);
    show('toasts', await toasts(page));
    show('dialog open after', await count().count());
    await reset(page);
    await wait(page, 800);
    show('cards after', (await page.getByText(/— kassa qalığı$/).evaluateAll((n) => n.map((x) => x.parentElement.innerText))).map(clean));
    flush('count', log);
  });

  const voidDialog = () => page.getByRole('dialog', { name: 'Maliyyə qeydini ləğv et?' });
  const voidBtn = () => voidDialog().getByRole('button', { name: 'Ləğv et' });
  await step('J1-10 / J1-9 voids', async () => {
    show('row × buttons', (await page.getByRole('button', { name: /(əməliyyatını|ödənişini|sayımını) ləğv et$/ }).evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') || x.title))).slice(0, 12));
    // KS row: reason 201, then 409, then the real void
    await page.getByRole('button', { name: /əməliyyatını ləğv et$/ }).first().click();
    await voidDialog().waitFor();
    show('KS dialog', clean(await voidDialog().innerText()).slice(0, 260));
    const reason = voidDialog().getByRole('textbox', { name: 'Ləğv səbəbi' });
    for (const v of ['', 'ab', 'x'.repeat(201)]) {
      await reason.fill(v);
      await wait(page, 300);
      show(`reason len ${v.length} → confirm / errors`, [(await btnState(voidBtn())).disabled, await visibleErrors(voidDialog())]);
    }
    list.length = 0;
    await voidBtn().click({ force: true, timeout: 1500 }).catch(() => {});
    await wait(page, 500);
    show('201: requests', list.filter((c) => /cancel|void/.test(c)));
    await reason.fill('səhv yazılıb');
    await inject(page, 'post', '/v1/cash-operations/:id/cancel', err(409, 'STALE_UPDATE'));
    await voidBtn().click();
    await wait(page, 1300);
    show('409 toasts / dialog open', [await toasts(page), await voidDialog().count()]);
    await reset(page);
    await wait(page, 800);
    if (!(await voidDialog().count())) await page.getByRole('button', { name: /əməliyyatını ləğv et$/ }).first().click();
    await voidDialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
    await inject(page, 'post', '/v1/cash-operations/:id/cancel', { delay: 1500 });
    await voidBtn().dblclick();
    await wait(page, 250);
    show('void in flight', await btnState(voidBtn()));
    await wait(page, 2300);
    await reset(page);
    show('toasts', await toasts(page));
    calls('KS void', list, /cancel|void/);
    // payment row: 422 payee, 423, then real
    await page.getByRole('button', { name: /ödənişini ləğv et$/ }).first().click();
    await voidDialog().waitFor();
    await voidDialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv məbləğ');
    await inject(page, 'post', '/v1/payments/:id/cancel', err(422, 'VALIDATION', { rule: '3.9.5-payee' }));
    await voidBtn().click();
    await wait(page, 1300);
    show('422 payee toasts / open', [await toasts(page), await voidDialog().count()]);
    await reset(page);
    await inject(page, 'post', '/v1/payments/:id/cancel', err(423, 'PERIOD_LOCKED'));
    await voidBtn().click();
    await wait(page, 1300);
    show('423 toasts / open', [await toasts(page), await voidDialog().count()]);
    await reset(page);
    await voidBtn().click();
    await wait(page, 1500);
    show('real payment void toasts', await toasts(page));
    calls('payment void', list, /cancel|void/);
    // count row
    await page.getByRole('button', { name: /sayımını ləğv et$/ }).first().click();
    await voidDialog().waitFor();
    show('count void dialog', clean(await voidDialog().innerText()).slice(0, 200));
    await voidDialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv sayım');
    await voidBtn().click();
    await wait(page, 1500);
    show('count void toasts', await toasts(page));
    calls('count void', list, /cancel|void/);
    flush('voids', log);
  });
  await step('J1-2 / J1-20 «Bütün bağlar»', async () => {
    list.length = 0;
    await pickFarm(page, 'Bütün bağlar');
    await wait(page, 1500);
    show('cards', (await page.getByText(/kassa qalığı$/i).evaluateAll((n) => n.map((x) => x.parentElement.innerText))).map(clean));
    show('write buttons [op, count, ×]', [
      await page.getByRole('button', { name: 'Kassa əməliyyatı' }).count(),
      await page.getByRole('button', { name: 'Kassanı say' }).count(),
      await page.getByRole('button', { name: /ləğv et$/ }).count(),
    ]);
    calls('all farms', list, /accounts|dashboard|inter-farm|cash-operations/);
    show('overflow', await overflow(page));
    flush('all', log);
  });
  await context.close();
  for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
    await step(`J1-20 ${email}`, async () => {
      const o = await open(browser, { email, path: '/finance?tab=cash', width });
      setPage(o.page);
      await wait(o.page, 1200);
      show(`${email} url`, o.page.url());
      show(`${email} write buttons [op, count, ×]`, [
        await o.page.getByRole('button', { name: 'Kassa əməliyyatı' }).count(),
        await o.page.getByRole('button', { name: 'Kassanı say' }).count(),
        await o.page.getByRole('button', { name: /ləğv et$/ }).count(),
      ]);
      show(`${email} cards`, (await o.page.getByText(/— kassa qalığı$/).evaluateAll((n) => n.map((x) => x.parentElement.innerText))).map(clean));
      flush(email, o.log);
      await o.context.close();
    });
  }
} finally {
  await browser.close();
}
