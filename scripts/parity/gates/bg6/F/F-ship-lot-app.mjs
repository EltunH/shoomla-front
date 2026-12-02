// Gate BG6 round 1, checker F: BW8j6 rows J6-1 .. J6-18 live on the app (Sahib, Quba Bağı). Göndərmələr list (#31
// pending), the GS-002 card (seed 78e37adc: Golden 0,2845 ₼/kq), the reminder edge set (empty, 0, decimal, same value,
// PUT 500 / 422 unwatched / 409), close with a delayed POST (spinner, double click = one POST), the reopen reason (empty,
// short, Escape), GS-004 without a known cost (J6-4), Saxlama lotları, the purchase lot form edge set (empty, 0, invalid,
// decimal, POST 500 / 422 / 423, delayed POST spinner + double click, Escape), the own-harvest lot (#64 pending), the own
// lot close (#66), the sale drawer's lot block reads (J6-17), «Bütün bağlar».
// Usage: node scripts/parity/gates/bg6/F/F-ship-lot-app.mjs [width] > <scratch>/F-ship-lot-app-<width>.txt
import { launch } from '../lock.mjs';
import { allToasts, btnState, choose, delayed, dump, go, inject, open, overflow, pickFarm, reset, step, text, wait } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=shipments', width });
  await wait(page, 2500);
  const dlg = () => page.getByRole('dialog').first();
  const puts = () => log.writes.filter((w) => w.startsWith('PUT') || w.startsWith('POST'));

  await step(page, 'J6-1 list', async () => {
    console.log('list:', await text(page.locator('main'), 1500));
    console.log('overflow:', await overflow(page));
    dump('list', log);
  });
  await step(page, 'J6-2/3/9 GS-002 card', async () => {
    await page.getByRole('button', { name: 'GS-002 — partiya kartını aç' }).click();
    await wait(page, 2000);
    const t = await text(dlg(), 3000);
    const i = t.indexOf('PARTİYA KARTI');
    console.log('card:', t.slice(i, i + 1100));
    console.log('buttons:', JSON.stringify(await dlg().getByRole('button').allInnerTexts()));
    dump('card', log);
  });
  await step(page, 'J6-5 reminder edge set', async () => {
    const days = page.getByRole('spinbutton', { name: 'Xatırlatma (gün)' });
    console.log('reminder start:', await days.inputValue());
    for (const v of ['', '0', '0.4', '12.6', '13']) {
      await days.fill(v);
      await days.press('Tab');
      await wait(page, 1300);
      console.log(`reminder «${v}» → field ${await days.inputValue()} toasts ${JSON.stringify(await allToasts(page))} writes ${JSON.stringify(puts())}`);
      log.writes.length = 0;
    }
    await inject(page, 'put', '*/v1/finance/sales/:id/reminder', 500, { error: { code: 'INTERNAL', message: 'x' } });
    await days.fill('20');
    await days.press('Tab');
    await wait(page, 1300);
    console.log('reminder PUT 500 → field', await days.inputValue(), 'toasts', JSON.stringify(await allToasts(page)));
    await reset(page);
    await inject(page, 'put', '*/v1/finance/sales/:id/reminder', 422, { error: { code: 'VALIDATION', message: 'x', rule: '3.8.5-shipment-unwatched', details: { field: 'days' } } });
    await days.fill('21');
    await days.press('Tab');
    await wait(page, 1300);
    console.log('reminder 422 unwatched → toasts', JSON.stringify(await allToasts(page)));
    await reset(page);
    await inject(page, 'put', '*/v1/finance/sales/:id/reminder', 409, { error: { code: 'STALE_UPDATE', message: 'x', rule: '3.8.5-shipment' } });
    await days.fill('22');
    await days.press('Tab');
    await wait(page, 1300);
    console.log('reminder 409 → toasts', JSON.stringify(await allToasts(page)));
    await reset(page);
    dump('reminder', log);
  });
  await step(page, 'J6-6 close: delayed, double click', async () => {
    await page.getByRole('button', { name: 'Göndərməni sonlandır' }).click();
    await wait(page, 600);
    const ask = page.getByRole('dialog', { name: 'Göndərmə sonlandırılsın?' });
    console.log('close ask:', await text(ask, 400));
    await inject(page, 'post', '*/v1/finance/sales/:id/close', 422, { error: { code: 'VALIDATION', message: 'x', rule: '3.8.5-shipment', details: { field: 'productionCost' } } });
    await ask.getByRole('button', { name: 'Təsdiqlə' }).click();
    await wait(page, 1300);
    console.log('close 422 → toasts', JSON.stringify(await allToasts(page)), 'ask open', await ask.count());
    await reset(page);
    if (!(await ask.count())) {
      await page.getByRole('button', { name: 'Göndərməni sonlandır' }).click();
      await wait(page, 600);
    }
    await delayed(page, 'post', '*/v1/finance/sales/:id/close', 2500);
    const ok = ask.getByRole('button', { name: 'Təsdiqlə' });
    await ok.dblclick();
    await wait(page, 300);
    console.log('close in flight:', JSON.stringify(await btnState(ok).catch(() => 'gone')));
    await wait(page, 3200);
    await reset(page);
    console.log('close POSTs:', log.writes.filter((w) => w.includes('/close')).length, 'toasts', JSON.stringify(await allToasts(page)));
    const t = await text(dlg(), 3000);
    const i = t.indexOf('SONLANDIRILIB');
    console.log('closed hint:', t.slice(i, i + 300));
    console.log('reminder after close:', await page.getByRole('spinbutton', { name: 'Xatırlatma (gün)' }).count());
    dump('close', log);
  });
  await step(page, 'J6-7 reopen reason', async () => {
    await page.getByRole('button', { name: 'Yenidən aç' }).click();
    await wait(page, 600);
    const ask = page.getByRole('dialog', { name: 'Göndərmə yenidən açılsın?' });
    const ok = ask.getByRole('button', { name: 'Təsdiqlə' });
    console.log('reopen empty: ok disabled', await ok.isDisabled());
    await ask.getByLabel('Səbəb (məcburi)').fill('ab');
    console.log('reopen «ab»: ok disabled', await ok.isDisabled());
    await page.keyboard.press('Escape');
    await wait(page, 500);
    console.log('after Escape: ask', await ask.count(), 'card', await dlg().count());
    await page.getByRole('button', { name: 'Yenidən aç' }).click();
    await wait(page, 600);
    await inject(page, 'post', '*/v1/finance/sales/:id/reopen', 409, { error: { code: 'STALE_UPDATE', message: 'x', rule: '3.8.5-shipment' } });
    await ask.getByLabel('Səbəb (məcburi)').fill('hesab dəyişdi');
    await ask.getByRole('button', { name: 'Təsdiqlə' }).click();
    await wait(page, 1300);
    console.log('reopen 409 → toasts', JSON.stringify(await allToasts(page)));
    await reset(page);
    if (!(await ask.count())) {
      await page.getByRole('button', { name: 'Yenidən aç' }).click();
      await wait(page, 600);
      await ask.getByLabel('Səbəb (məcburi)').fill('hesab dəyişdi');
    }
    await ask.getByRole('button', { name: 'Təsdiqlə' }).click();
    await wait(page, 1500);
    console.log('reopen toasts', JSON.stringify(await allToasts(page)));
    dump('reopen', log);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });
  await step(page, 'J6-4 GS-004 unknown cost', async () => {
    await page.getByRole('button', { name: 'GS-004 — partiya kartını aç' }).click();
    await wait(page, 2000);
    const t = await text(dlg(), 3000);
    const i = t.indexOf('PARTİYA KARTI');
    console.log('GS-004 card:', t.slice(i, i + 700));
    const close = page.getByRole('button', { name: 'Göndərməni sonlandır' });
    if (await close.count()) {
      await close.click();
      await wait(page, 600);
      const ask = page.getByRole('dialog', { name: 'Göndərmə sonlandırılsın?' });
      if (await ask.count()) await ask.getByRole('button', { name: 'Təsdiqlə' }).click();
      await wait(page, 1500);
      console.log('GS-004 close → toasts', JSON.stringify(await allToasts(page)));
    }
    dump('GS-004', log);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });
  await step(page, 'J6-10/11/16 lots table + LT-001 card', async () => {
    await go(page, '/finance?tab=storage-lots');
    await wait(page, 800);
    console.log('lots main:', await text(page.locator('main'), 1200));
    await page.getByRole('button', { name: 'LT-001 — lot kartını aç' }).click();
    await wait(page, 1500);
    console.log('LT-001 card:', await text(dlg(), 1200));
    dump('lots', log);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  await step(page, 'J6-12 purchase lot edge set', async () => {
    await page.getByRole('button', { name: 'Yeni lot' }).click();
    await wait(page, 1500);
    const form = page.getByRole('dialog', { name: 'Yeni saxlama lotu' });
    const save = form.getByRole('button', { name: 'Lotu yarat' });
    await form.getByRole('button', { name: 'Alış (ticarət malı)' }).click();
    await wait(page, 600);
    console.log('empty: save disabled', await save.isDisabled());
    await form.getByRole('combobox', { name: /^Məhsul/ }).selectOption({ label: 'Armud' });
    await wait(page, 600);
    await choose(page, form, '1-ci sətir: sort', 'Konf', /^Konfrans/);
    await choose(page, form, /^Satıcı/, 'Box', /^Box Pak MMC/);
    await choose(page, form, /^Tapşıran/, 'Elşən', /^Elşən Quliyev/);
    await choose(page, form, /^Ödəyən/, 'Elşən', /^Elşən Quliyev/);
    const kg = form.getByRole('textbox', { name: '1-ci sətir: kq' });
    const price = form.getByRole('textbox', { name: '1-ci sətir: ₼/kq' });
    await price.fill('0,9');
    for (const v of ['0', 'abc', '-5', '100,5']) {
      await kg.fill(v);
      await wait(page, 1300);
      console.log(`kg «${v}»: field ${await kg.inputValue()} invalid ${await kg.getAttribute('aria-invalid')} save disabled ${await save.isDisabled()}`);
    }
    await price.fill('0');
    await wait(page, 1000);
    console.log('price «0»: save disabled', await save.isDisabled());
    await price.fill('0,9');
    await wait(page, 1500);
    console.log('form figures:', (await text(form, 3000)).slice(-700));
    for (const [status, body] of [
      [500, { error: { code: 'INTERNAL', message: 'x' } }],
      [422, { error: { code: 'VALIDATION', message: 'x', rule: '3.9.5-lot', details: { field: 'lines[0].quantityGram' } } }],
      [423, { error: { code: 'LOCKED', message: 'x', rule: 'R-52', details: { farmId: 'f1', lockDate: '2026-12-31' } } }],
      [409, { error: { code: 'OVERDRAFT', message: 'x', rule: 'R-01' } }],
    ]) {
      await inject(page, 'post', '*/v1/finance/lots', status, body);
      await save.click();
      await wait(page, 1500);
      const ft = await text(form, 4000);
      console.log(`POST ${status} → toasts ${JSON.stringify(await allToasts(page))} form open ${await form.count()} overdraft text ${ft.includes('Kassada kifayət')}`);
      await reset(page);
      await wait(page, 300);
    }
    await delayed(page, 'post', '*/v1/finance/lots', 2500);
    await save.dblclick();
    await wait(page, 300);
    console.log('save in flight:', JSON.stringify(await btnState(save).catch(() => 'gone')));
    await page.keyboard.press('Escape');
    await wait(page, 300);
    console.log('Escape while in flight: form open', await form.count());
    await wait(page, 3200);
    await reset(page);
    const posts = log.writes.filter((w) => w.startsWith('POST /v1/finance/lots'));
    console.log('lot POSTs (incl. 4 failed):', posts.length, 'last:', posts.at(-1));
    console.log('toasts', JSON.stringify(await allToasts(page)));
    console.log('after create:', (await text(dlg(), 1200)));
    dump('purchase lot', log);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });
  await step(page, 'Escape on a filled form', async () => {
    await page.getByRole('button', { name: 'Yeni lot' }).click();
    await wait(page, 1200);
    const form = page.getByRole('dialog', { name: 'Yeni saxlama lotu' });
    await form.getByRole('combobox', { name: /^Məhsul/ }).selectOption({ index: 1 });
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 500);
    console.log('Escape filled own form: open', await form.count(), 'confirm', await page.getByRole('alertdialog').count());
  });
  await step(page, 'J6-13 own lot', async () => {
    if (!(await page.getByRole('dialog', { name: 'Yeni saxlama lotu' }).count())) {
      await page.getByRole('button', { name: 'Yeni lot' }).click();
      await wait(page, 1200);
    }
    const form = page.getByRole('dialog', { name: 'Yeni saxlama lotu' });
    const products = await form.getByRole('combobox', { name: /^Məhsul/ }).locator('option').allInnerTexts();
    console.log('own products:', JSON.stringify(products));
    await form.getByRole('combobox', { name: /^Məhsul/ }).selectOption({ label: 'Alma' });
    await wait(page, 600);
    await choose(page, form, '1-ci sətir: sort', 'Gold', /^Golden/);
    await form.getByRole('textbox', { name: '1-ci sətir: kq' }).fill('200');
    await wait(page, 1600);
    const over = form.getByRole('textbox', { name: /Lot yığılan miqdardan çoxdur/ });
    if (await over.count()) {
      await over.fill('abc');
      await wait(page, 300);
      console.log('over reason «abc»: save disabled', await form.getByRole('button', { name: 'Lotu yarat' }).isDisabled());
      await over.fill('keçən ildən qalan');
    }
    await wait(page, 600);
    console.log('own form:', (await text(form, 3000)).slice(0, 900));
    await form.getByRole('button', { name: 'Lotu yarat' }).click();
    await wait(page, 2000);
    console.log('toasts', JSON.stringify(await allToasts(page)));
    dump('own lot', log);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });
  await step(page, 'J6-15 own lot close', async () => {
    await page.getByRole('button', { name: 'LT-002 — lot kartını aç' }).click();
    await wait(page, 1500);
    const card = dlg();
    await card.getByRole('button', { name: 'Yekunlaşdır' }).click();
    await wait(page, 600);
    console.log('close ask:', await text(page.getByRole('dialog').last(), 400));
    await page.getByRole('dialog').last().getByRole('button', { name: 'Yekunlaşdır' }).click();
    await wait(page, 1800);
    console.log('toasts', JSON.stringify(await allToasts(page)));
    dump('own close', log);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });
  await step(page, 'J6-17 sale drawer lot block', async () => {
    await go(page, '/finance?tab=income');
    await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(page, 1500);
    const box = page.getByRole('dialog').getByRole('combobox', { name: /^Məhsul & sort/ });
    await box.click();
    await box.fill('Gold');
    await wait(page, 600);
    await page.getByRole('option', { name: /^Golden/ }).first().click();
    await page.getByRole('dialog').getByRole('textbox', { name: /^Miqdar/ }).fill('200');
    await wait(page, 1800);
    const sw = page.getByRole('dialog').getByRole('switch', { name: /Lotdan götür/ });
    console.log('lot switch count:', await sw.count());
    if (await sw.count()) {
      await sw.first().click();
      await wait(page, 1500);
    }
    const dt = await text(page.getByRole('dialog').first(), 6000);
    console.log('lot block:', dt.match(/Lotdan götür.{0,600}/)?.[0] ?? 'NONE');
    dump('sale drawer', log);
    await inject(page, 'post', '*/v1/finance/sales/preview', 404, { error: { code: 'NOT_FOUND', message: 'Not found' } });
    await page.getByRole('dialog').getByRole('textbox', { name: /^Miqdar/ }).fill('210');
    await wait(page, 1800);
    const dt2 = await text(page.getByRole('dialog').first(), 6000);
    console.log('preview 404: switch', await sw.count(), 'lot text', dt2.match(/Lotdan götür.{0,300}/)?.[0] ?? 'NONE');
    await reset(page);
    dump('sale drawer 404', log);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });
  await step(page, 'J6-18 Bütün bağlar', async () => {
    await go(page, '/finance?tab=storage-lots');
    await pickFarm(page, 'Bütün bağlar');
    await wait(page, 2000);
    console.log('all lots: Yeni lot', await page.getByRole('button', { name: 'Yeni lot' }).count(), 'rows', await text(page.locator('table').first(), 500));
    await page.getByRole('button', { name: 'LT-002 — lot kartını aç' }).click().catch(() => {});
    await wait(page, 1200);
    console.log('all lot card buttons:', JSON.stringify(await dlg().getByRole('button').allInnerTexts().catch(() => [])));
    await page.keyboard.press('Escape');
    await go(page, '/finance?tab=shipments');
    await wait(page, 1000);
    await page.getByRole('button', { name: 'GS-002 — partiya kartını aç' }).click().catch(() => {});
    await wait(page, 1500);
    console.log('all GS-002 buttons:', JSON.stringify(await dlg().getByRole('button').allInnerTexts().catch(() => [])), 'reminder disabled', await page.getByRole('spinbutton', { name: 'Xatırlatma (gün)' }).isDisabled().catch(() => 'none'));
    console.log('overflow:', await overflow(page));
    dump('all', log);
  });
} finally {
  await browser.close();
}
