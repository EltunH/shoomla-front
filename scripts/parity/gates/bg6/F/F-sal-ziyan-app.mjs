// Gate BG6 round 1, checker F: BW8j7 (salary dialog) and BW8j8 (Ziyan record form, cancel) live on the app (Sahib, Quba
// Bağı) with the edge set: empty, 0, invalid, decimal, a changed amount without / with a reason, the running month's
// reason, preview 404 (save still goes), POST 500 / 409 DUPLICATE / 422 row refusal / 423 lock, a delayed POST (spinner,
// double click = one POST), Escape; Ziyan: future date 422, MACHINERY 422 machineId, quantity without a unit, store
// material 409 STOCK_INSUFFICIENT, the × with a reason (409 / 423 / ok).
// Usage: node scripts/parity/gates/bg6/F/F-sal-ziyan-app.mjs [width] > <scratch>/F-sal-ziyan-app-<width>.txt
import { launch } from '../lock.mjs';
import { allToasts, btnState, choose, delayed, dump, go, inject, open, overflow, reset, step, text, wait } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const prevMonth = (() => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
})();
const thisMonth = new Date().toISOString().slice(0, 7);
const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  await wait(page, 2500);
  const posts = (re) => log.writes.filter((w) => re.test(w));

  await step(page, 'J7-1/2/3 dialog', async () => {
    const banner = page.getByRole('heading', { name: 'Aylıq maaşlar' }).locator('xpath=../../..');
    console.log('banner:', await text(banner, 300));
    await page.getByRole('button', { name: 'Maaş hesabla' }).click();
    await wait(page, 1500);
    const d = page.getByRole('dialog').first();
    await d.getByLabel('Ay', { exact: true }).fill(prevMonth);
    await wait(page, 2000);
    console.log('dialog:', await text(d, 1500));
    dump('salary open', log);
  });
  await step(page, 'J7-7/8/9 edge set', async () => {
    const d = page.getByRole('dialog').first();
    const ok = d.getByRole('button', { name: 'Təsdiqlə' });
    const amounts = d.getByRole('textbox', { name: /: məbləğ$/ });
    console.log('rows:', await amounts.count(), 'first:', await amounts.first().getAttribute('aria-label'), await amounts.first().inputValue());
    console.log('no persons: ok disabled', await ok.isDisabled());
    await choose(page, d, /^Tapşırıq verən/, 'Rauf', /^Rauf Hüseynov/);
    await choose(page, d, /^Ödəyən/, 'Elçin', /^Elçin Şəfa/);
    await wait(page, 1500);
    console.log('persons set: ok disabled', await ok.isDisabled(), 'footer', (await text(d, 4000)).slice(-300));
    const first = amounts.first();
    const card = await first.inputValue();
    for (const v of ['', '0', 'abc', '-5', '650,50']) {
      await first.fill(v);
      await wait(page, 1200);
      console.log(`amount «${v}»: invalid ${await first.getAttribute('aria-invalid')} ok disabled ${await ok.isDisabled()} reasonBox ${await d.getByRole('textbox', { name: /^Səbəb \(məcburi\) — məs/ }).count()}`);
    }
    const reason = d.getByRole('textbox', { name: /^Səbəb \(məcburi\) — məs/ }).first();
    await reason.fill('ab');
    await wait(page, 600);
    console.log('reason «ab»: ok disabled', await ok.isDisabled());
    await reason.fill('15.10-dan işə girib');
    await wait(page, 1200);
    console.log('reason ok: ok disabled', await ok.isDisabled());
    // Escape: the dialog stays (P:4050)
    await page.keyboard.press('Escape');
    await wait(page, 400);
    console.log('Escape: dialog open', await page.getByRole('dialog').count());
    // preview 404 → «—», save enabled
    await inject(page, 'post', '*/v1/finance/salaries/preview', 404, { error: { code: 'NOT_FOUND', message: 'Not found' } });
    await first.fill('651,25');
    await wait(page, 1500);
    console.log('preview 404: ok disabled', await ok.isDisabled(), 'footer', (await text(d, 6000)).slice(-260));
    await reset(page);
    await first.fill('650,50');
    await wait(page, 1500);
    for (const [status, body] of [
      [500, { error: { code: 'INTERNAL', message: 'x' } }],
      [422, { error: { code: 'VALIDATION', message: 'x', rule: '3.8.5-salary', field: 'rows[0].paidNow', details: { field: 'rows[0].paidNow', payable: 50000 } } }],
      [423, { error: { code: 'LOCKED', message: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-31' } } }],
    ]) {
      await inject(page, 'post', '*/v1/finance/salaries/calculate', status, body);
      await ok.click();
      await wait(page, 1500);
      console.log(`POST ${status}: toasts ${JSON.stringify(await allToasts(page))} dialog ${await page.getByRole('dialog').count()} rowText ${(await text(d, 6000)).match(/Maaşdan çox[^.]*\./)?.[0] ?? '-'}`);
      await reset(page);
      if (status === 422) {
        await first.fill('650,5');
        await wait(page, 300);
        await first.fill('650,50');
        await wait(page, 1400);
      }
    }
    await delayed(page, 'post', '*/v1/finance/salaries/calculate', 2500);
    await ok.dblclick();
    await wait(page, 300);
    console.log('in flight:', JSON.stringify(await btnState(ok).catch(() => 'gone')));
    await wait(page, 3200);
    await reset(page);
    const sent = posts(/^POST \/v1\/finance\/salaries\/calculate/);
    console.log('calculate POSTs (3 failed + 1):', sent.length, 'same key', new Set(sent.map((s) => s.match(/"clientUuid":"([^"]+)"/)?.[1])).size === 1);
    console.log('last body:', sent.at(-1));
    console.log('toasts', JSON.stringify(await allToasts(page)), 'dialog', await page.getByRole('dialog').count());
    dump('booking', log);
    console.log('card amount was', card);
  });
  await step(page, 'J7-12 booked month again + J7-11 running month', async () => {
    await page.getByRole('button', { name: 'Maaş hesabla' }).click();
    await wait(page, 1500);
    const d = page.getByRole('dialog').first();
    await d.getByLabel('Ay', { exact: true }).fill(prevMonth);
    await wait(page, 1800);
    console.log('booked dialog:', await text(d, 900));
    await d.getByLabel('Ay', { exact: true }).fill(thisMonth);
    await wait(page, 1800);
    const ok = d.getByRole('button', { name: 'Təsdiqlə' });
    await choose(page, d, /^Tapşırıq verən/, 'Rauf', /^Rauf Hüseynov/);
    await choose(page, d, /^Ödəyən/, 'Elçin', /^Elçin Şəfa/);
    await wait(page, 1500);
    const early = d.getByRole('textbox', { name: 'Səbəb (məcburi)', exact: true });
    console.log('running month: early box', await early.count(), 'ok disabled', await ok.isDisabled());
    if (await early.count()) {
      await early.fill('abcd');
      await wait(page, 400);
      console.log('early «abcd»: ok disabled', await ok.isDisabled());
      await early.fill('işçi tezdən gedir');
      await wait(page, 400);
      console.log('early ok: ok disabled', await ok.isDisabled());
    }
    await inject(page, 'post', '*/v1/finance/salaries/calculate', 409, { error: { code: 'DUPLICATE', message: 'x', details: { month: thisMonth, employeeIds: ['emp-f1-1'], docNos: ['MW-001'] } } });
    await ok.click();
    await wait(page, 1500);
    console.log('409 DUPLICATE: toasts', JSON.stringify(await allToasts(page)), 'row text', (await text(d, 6000)).match(/Bu işçinin bu ay[^.]*\./)?.[0] ?? '-');
    await reset(page);
    dump('running month', log);
    await d.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 600);
  });
  await step(page, 'J8 Ziyan form edge set', async () => {
    await go(page, '/finance?tab=write-offs');
    await wait(page, 1200);
    console.log('journal:', await text(page.locator('main'), 900));
    dump('journal', log);
    await page.getByRole('button', { name: 'Yeni', exact: true }).click();
    await wait(page, 1200);
    const form = page.getByRole('dialog', { name: 'Ziyan qeydi' });
    const save = form.getByRole('button', { name: 'Qeyd et' });
    console.log('empty: save disabled', await save.isDisabled());
    await page.keyboard.press('Escape');
    await wait(page, 300);
    console.log('Escape: form open', await form.count());
    await form.getByRole('textbox', { name: /^Nə zərər gördü/ }).fill('F gate yeşik əzildi');
    await form.getByRole('textbox', { name: /^Səbəb/ }).fill('ab');
    await wait(page, 300);
    console.log('reason «ab»: save disabled', await save.isDisabled());
    await form.getByRole('textbox', { name: /^Səbəb/ }).fill('dolu');
    const value = form.getByRole('textbox', { name: /^Dəyər/ });
    for (const v of ['abc', '-5', '0', '12,5']) {
      await value.fill(v);
      await wait(page, 500);
      console.log(`value «${v}»: invalid ${await value.getAttribute('aria-invalid')} save disabled ${await save.isDisabled()}`);
    }
    const qty = form.getByRole('textbox', { name: /^Miqdar/ });
    await qty.fill('2');
    await wait(page, 500);
    console.log('qty 2 no unit: save disabled', await save.isDisabled(), 'unit text', (await text(form, 4000)).includes('vahidini seçin'));
    await form.getByRole('combobox', { name: /^Vahid/ }).selectOption({ index: 1 });
    await qty.fill('2,5');
    await wait(page, 900);
    // future date → backend 422 3.0.9-3 under the date
    await inject(page, 'post', '*/v1/finance/damage-entries', 422, { error: { code: 'VALIDATION', message: 'x', rule: '3.0.9-3', field: 'businessDate', details: { field: 'businessDate' } } });
    await save.click();
    await wait(page, 1300);
    console.log('422 date: form', (await text(form, 4000)).match(/Tarix.{0,120}/)?.[0], 'toasts', JSON.stringify(await allToasts(page)));
    await reset(page);
    for (const [status, body] of [
      [500, { error: { code: 'INTERNAL', message: 'x' } }],
      [423, { error: { code: 'LOCKED', message: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-31' } } }],
    ]) {
      await inject(page, 'post', '*/v1/finance/damage-entries', status, body);
      await save.click();
      await wait(page, 1300);
      console.log(`POST ${status}: toasts ${JSON.stringify(await allToasts(page))} form ${await form.count()}`);
      await reset(page);
    }
    await delayed(page, 'post', '*/v1/finance/damage-entries', 2500);
    await save.dblclick();
    await wait(page, 300);
    console.log('in flight:', JSON.stringify(await btnState(save).catch(() => 'gone')));
    await wait(page, 3200);
    await reset(page);
    const sent = posts(/^POST \/v1\/finance\/damage-entries /);
    console.log('damage POSTs (3 failed + 1):', sent.length, 'last:', sent.at(-1));
    console.log('toasts', JSON.stringify(await allToasts(page)), 'form', await form.count());
    dump('Ziyan record', log);
  });
  await step(page, 'J8-9 machinery, J8-8 material', async () => {
    await page.getByRole('button', { name: 'Yeni', exact: true }).click();
    await wait(page, 1200);
    const form = page.getByRole('dialog', { name: 'Ziyan qeydi' });
    const save = form.getByRole('button', { name: 'Qeyd et' });
    await form.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MACHINERY');
    await wait(page, 600);
    await form.getByRole('textbox', { name: /^Nə zərər gördü/ }).fill('şin');
    await form.getByRole('textbox', { name: /^Səbəb/ }).fill('şin partladı');
    console.log('machinery no machine: save disabled', await save.isDisabled());
    await form.getByRole('combobox', { name: /^Texnika/ }).selectOption({ index: 1 });
    await inject(page, 'post', '*/v1/finance/damage-entries', 422, { error: { code: 'VALIDATION', message: 'x', rule: '3.8.5-damage', field: 'machineId', details: { field: 'machineId' } } });
    await save.click();
    await wait(page, 1300);
    console.log('422 machineId: field text', (await text(form, 8000)).includes('Texnika ziyanı maşınsız'), 'toasts', JSON.stringify(await allToasts(page)));
    await reset(page);
    await form.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
    await wait(page, 1200);
    const material = form.getByRole('combobox', { name: /^Material/ });
    await material.click();
    await wait(page, 600);
    await page.getByRole('option', { name: / — anbarda / }).first().click();
    await form.getByRole('textbox', { name: /^Miqdar/ }).fill('1');
    await wait(page, 1500);
    await inject(page, 'post', '*/v1/stock-disposals', 409, { error: { code: 'STOCK_INSUFFICIENT', message: 'x' } });
    await save.click();
    await wait(page, 1300);
    console.log('409 stock: toasts', JSON.stringify(await allToasts(page)), 'form', await form.count());
    await reset(page);
    dump('machinery/material', log);
    await form.getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 600);
  });
  await step(page, 'J8-12 × with a reason', async () => {
    const x = page.getByRole('button', { name: /^F gate yeşik əzildi.* — sil$/ }).first();
    console.log('× on the new row:', await x.count(), 'all ×:', await page.getByRole('button', { name: /— sil$/ }).count());
    await x.click();
    await wait(page, 700);
    const ask = page.getByRole('dialog', { name: 'Silinsin?' });
    const del = ask.getByRole('button', { name: 'Sil' });
    console.log('ask:', await text(ask, 300), 'disabled before reason', await del.isDisabled());
    await ask.getByRole('textbox', { name: 'Silmə səbəbi' }).fill('ab');
    console.log('reason «ab»: disabled', await del.isDisabled());
    await ask.getByRole('textbox', { name: 'Silmə səbəbi' }).fill('səhv yazılıb');
    for (const [status, body] of [
      [409, { error: { code: 'STALE_UPDATE', message: 'x' } }],
      [423, { error: { code: 'LOCKED', message: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-31' } } }],
    ]) {
      await inject(page, 'post', '*/v1/finance/damage-entries/:id/cancel', status, body);
      await del.click();
      await wait(page, 1300);
      console.log(`cancel ${status}: toasts ${JSON.stringify(await allToasts(page))} ask ${await ask.count()}`);
      await reset(page);
      if (!(await ask.count())) {
        await x.click();
        await wait(page, 600);
        await ask.getByRole('textbox', { name: 'Silmə səbəbi' }).fill('səhv yazılıb');
      }
    }
    await delayed(page, 'post', '*/v1/finance/damage-entries/:id/cancel', 2000);
    await del.dblclick();
    await wait(page, 300);
    console.log('cancel in flight:', JSON.stringify(await btnState(del).catch(() => 'gone')));
    await wait(page, 2600);
    await reset(page);
    console.log('cancel POSTs:', posts(/\/cancel /).length, posts(/\/cancel /).at(-1));
    console.log('row left:', await page.getByRole('button', { name: /^F gate yeşik əzildi.* — sil$/ }).count());
    console.log('overflow:', await overflow(page));
    dump('cancel', log);
  });
} finally {
  await browser.close();
}
