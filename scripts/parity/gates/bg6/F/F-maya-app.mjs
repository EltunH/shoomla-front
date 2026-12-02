// Gate BG6 round 1, checker F: BW8j5 rows J5-1 .. J5-18 live on the app (Sahib, Quba Bağı): the Maya tab (fruit, sort,
// kvartal rows, Xərc-izahat head, «PUL HARA GEDİB»), the forecast edge set (invalid, 0, decimal, same value, double
// click, delayed PUT spinner, PUT 500 / 422, preview 404, clear with Escape then confirm), Gəlir «Satış xülasəsi»,
// «Canlı maya», «Məhsul qalığı», Əkmələr › Sezonlar, «Bütün bağlar». Seed after 78e37adc (Golden 0,2845 ₼/kq).
// Usage: node scripts/parity/gates/bg6/F/F-maya-app.mjs [width] > <scratch>/F-maya-app-<width>.txt
import { launch } from '../lock.mjs';
import { allToasts, btnState, clean, delayed, dump, go, inject, open, overflow, pickFarm, reset, step, text, wait } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=cost-price', width });
  await wait(page, 2500);
  const card = () => page.locator('section').filter({ has: page.getByRole('heading', { name: /^Maya dəyəri/ }) }).first();

  await step(page, 'J5-1/2 Maya tab', async () => {
    console.log('maya card:', await text(card(), 1400));
    console.log('overflow:', await overflow(page));
    dump('maya', log);
  });
  await step(page, 'J5-3 fruit + sort rows', async () => {
    const fruit = page.getByRole('button', { name: /^Alma.*sort/ }).first();
    console.log('fruit row:', await text(fruit, 300));
    await fruit.click();
    await wait(page, 600);
    for (const s of ['Golden', 'Fuji', 'Gala']) {
      const r = page.getByRole('button', { name: new RegExp(`^${s}`) }).first();
      if (await r.count()) console.log(`sort ${s}:`, await text(r, 300));
    }
    const peach = page.getByRole('button', { name: /^Şaftalı.*sort/ }).first();
    if (await peach.count()) console.log('peach fruit row:', await text(peach, 300));
  });
  await step(page, 'J5-6/8/9 Golden Xərc-izahat', async () => {
    await page.getByRole('button', { name: /^Golden/ }).first().click();
    await wait(page, 1800);
    const ex = page.locator('section').filter({ has: page.getByRole('heading', { name: /^Xərc-izahat/ }) }).first();
    console.log('explain:', await text(ex, 1600));
    dump('explain', log);
  });
  await step(page, 'kvartal 1 and 3 open', async () => {
    for (const k of [/Kvartal 1$/, /Kvartal 3$/]) {
      const row = page.getByRole('button', { name: k }).first();
      await row.click();
      await wait(page, 500);
      console.log('kv detail:', await text(page.locator('table').first(), 400));
    }
  });
  await step(page, 'J5-12..14 forecast edge set', async () => {
    await page.getByRole('button', { name: /^Proqnoz/ }).first().click();
    await wait(page, 1200);
    dump('forecast open', log);
    const tons = page.getByRole('textbox', { name: /gözlənilən ton/ }).first();
    const price = page.getByRole('textbox', { name: /gözlənilən satış qiyməti/ }).first();
    const row = tons.locator('xpath=ancestor::*[contains(@class,"grid")][1]');
    const save = () => page.getByRole('button', { name: 'Saxla' }).first();
    console.log('tons name:', await tons.getAttribute('aria-label'), 'value:', await tons.inputValue());
    for (const v of ['abc', '-5', '0', '2,5', '2.5']) {
      await tons.fill(v);
      await wait(page, 1200);
      console.log(`tons «${v}»: invalid=${await tons.getAttribute('aria-invalid')} saveBtn=${await save().count()} row=«${await text(row, 260)}»`);
      if (v === 'abc' || v === '0') {
        if (await save().count()) await save().click();
        await wait(page, 600);
        console.log(`  after Saxla «${v}»: dialogs=${await page.getByRole('alertdialog').count() + await page.getByRole('dialog').count()} toasts=${JSON.stringify(await allToasts(page))}`);
        await page.keyboard.press('Escape');
      }
    }
    await price.fill('x');
    await wait(page, 500);
    console.log('price «x» invalid:', await price.getAttribute('aria-invalid'));
    await price.fill('0,6');
    await wait(page, 1400);
    console.log('2.5 × 0,6 row:', await text(row, 260));
    dump('forecast typing', log);
    // delayed PUT: spinner + double click = one PUT
    await delayed(page, 'put', '*/v1/finance/maya/forecast', 2500);
    await save().dblclick();
    await wait(page, 300);
    console.log('save in flight:', JSON.stringify(await btnState(save())), 'inputs disabled:', await tons.isDisabled());
    await wait(page, 3500);
    console.log('PUT count:', log.writes.filter((w) => w.startsWith('PUT')).length, 'toasts:', JSON.stringify(await allToasts(page)));
    dump('forecast save', log);
    await reset(page);
    console.log('after save: tons', await tons.inputValue(), 'price', await price.inputValue(), 'saveBtn', await save().count(), 'toggle', await text(page.getByRole('button', { name: /^Proqnoz/ }).first(), 40));
    // same value again
    await tons.fill('2,5');
    await wait(page, 400);
    console.log('same value «2,5»: saveBtn', await save().count());
    // PUT 500 and 422
    await inject(page, 'put', '*/v1/finance/maya/forecast', 500, { error: { code: 'INTERNAL', message: 'x' } });
    await tons.fill('3');
    await wait(page, 900);
    await save().click();
    await wait(page, 1500);
    console.log('PUT 500 toasts:', JSON.stringify(await allToasts(page)), 'tons kept:', await tons.inputValue());
    await reset(page);
    await inject(page, 'put', '*/v1/finance/maya/forecast', 422, { error: { code: 'VALIDATION', message: 'x', rule: '3.8.5-forecast', details: { field: 'expectedGram' } } });
    await save().click();
    await wait(page, 1500);
    console.log('PUT 422 toasts:', JSON.stringify(await allToasts(page)));
    await reset(page);
    // preview 404
    await inject(page, 'post', '*/v1/finance/maya/forecast/preview', 404, { error: { code: 'NOT_FOUND', message: 'Not found' } });
    await tons.fill('4');
    await wait(page, 1500);
    console.log('preview 404 row:', await text(row, 260), 'saveBtn enabled:', await save().isEnabled());
    await reset(page);
    // clear: Escape first, then confirm
    await tons.fill('');
    await price.fill('');
    await wait(page, 500);
    await save().click();
    await wait(page, 600);
    console.log('clear dialog:', await text(page.getByRole('alertdialog').or(page.getByRole('dialog')).last(), 200));
    await page.keyboard.press('Escape');
    await wait(page, 400);
    console.log('after Escape writes:', JSON.stringify(log.writes.filter((w) => w.startsWith('PUT'))));
    await save().click();
    await wait(page, 600);
    await page.getByRole('alertdialog').or(page.getByRole('dialog')).last().getByRole('button', { name: 'Sil' }).click();
    await wait(page, 1500);
    dump('forecast clear', log);
    console.log('overflow:', await overflow(page));
  });
  await step(page, 'J5-10/11/18 Gəlir', async () => {
    await go(page, '/finance?tab=income');
    await wait(page, 1200);
    const main = await text(page.locator('main'), 6000);
    const i = main.indexOf('Satış xülasəsi');
    console.log('summary:', main.slice(i, i + 1500));
    const j = main.indexOf('Canlı maya');
    console.log('canlı maya:', j < 0 ? 'NONE' : main.slice(j, j + 260));
    const k = main.indexOf('Məhsul qalığı');
    console.log('product balance:', main.slice(k, k + 600));
    console.log('overflow:', await overflow(page));
    dump('gəlir', log);
  });
  await step(page, 'J5-15 Əkmələr › Sezonlar', async () => {
    await go(page, '/plantings');
    await page.getByRole('button', { name: 'İdarə et ›' }).first().click();
    await wait(page, 2500);
    console.log('season panel:', await text(page.getByRole('region', { name: 'Sezonlar' }).first(), 1500));
    dump('sezonlar', log);
    await page.keyboard.press('Escape');
  });
  await step(page, 'J5-16 Bütün bağlar', async () => {
    await go(page, '/finance?tab=cost-price');
    await pickFarm(page, 'Bütün bağlar');
    await wait(page, 2500);
    console.log('all maya:', await text(card(), 1400));
    console.log('forecast inputs:', await page.getByRole('textbox', { name: /gözlənilən ton/ }).count());
    dump('all maya', log);
    await go(page, '/finance?tab=income');
    await wait(page, 1500);
    const main = await text(page.locator('main'), 6000);
    const i = main.indexOf('Satış xülasəsi');
    console.log('all summary:', main.slice(i, i + 1200));
    const k = main.indexOf('Məhsul qalığı');
    console.log('all product balance:', main.slice(k, k + 500));
    console.log('overflow:', await overflow(page));
    dump('all gəlir', log);
  });
} finally {
  await browser.close();
}
