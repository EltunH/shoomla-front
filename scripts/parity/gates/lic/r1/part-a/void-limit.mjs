// Part A 1280: cells a1 / a3 / a4 / a5, void a26 .. a32, farm limit a33 .. a38, toasts.
// Usage: node scripts/parity/gates/lic/r1/part-a/void-limit.mjs
import { addRule, asks, calls, cells, chromium, clearCalls, dialogCount, dialogInfo, newPage, png, profileTab, save, seen, signIn, wait, writes } from './lib.mjs';

const r = {};
const step = async (name, fn) => {
  try {
    r[name] = await fn();
  } catch (e) {
    r[name] = { error: String(e?.message ?? e).slice(0, 300) };
  }
};
const browser = await chromium.launch();
try {
  const { page } = await newPage(browser, 1280, 900);
  await signIn(page);
  const CD = () => page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
  const okVoid = () => CD().getByRole('button', { name: 'Ləğv et' });

  await step('cells', async () => {
    const out = {};
    for (const org of ['org-1', 'org-2', 'org-3', 'org-4']) {
      await profileTab(page, org);
      out[org] = await cells(page);
    }
    // a5: payments read 500 while the cells stay
    await page.goto(page.url().replace(/customers\/.*/, 'customers/org-1'));
    await page.getByRole('tablist').waitFor();
    await addRule(page, { method: 'GET', url: '/payments\\?', status: 500 });
    await page.getByRole('tab', { name: 'Lisenziya' }).click();
    await wait(4000);
    out.a5 = { cells: await cells(page), retry: await page.getByRole('button', { name: /Yenidən/ }).allInnerTexts() };
    await page.screenshot({ path: png('a5-1280-error.png') });
    return out;
  });

  await step('void', async () => {
    const v = {};
    await profileTab(page, 'org-2');
    v.cellsBefore = await cells(page);
    await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(400);
    let info = await dialogInfo(page);
    v.a26 = { title: info.title, text: info.text, card: info.card, inputs: info.inputs, buttons: info.buttons };
    await page.screenshot({ path: png('a26-1280-void.png') });
    // a32 untouched Escape closes at once
    await page.keyboard.press('Escape');
    await wait(300);
    v.a32Untouched = (await dialogCount(page)) === 0;
    await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(300);
    await clearCalls(page);
    const reason = CD().getByLabel(/Səbəb/);
    for (const [k, s] of [['empty', ''], ['four', 'abcd'], ['spaces', '     '], ['501', 'x'.repeat(501)]]) {
      await reason.fill(s);
      await okVoid().click();
      await wait(300);
      v[`a27 ${k}`] = await CD().innerText();
    }
    v.requests = (await writes(page)).length;
    await reason.fill('Bank geri qaytardı');
    await page.keyboard.press('Escape');
    await wait(300);
    v.a32Asks = await asks(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click();
    // a31: 500 stays, reason kept
    await addRule(page, { method: 'POST', url: '/void$', status: 500, once: true });
    await okVoid().click();
    await wait(600);
    v.a31 = { open: (await dialogCount(page)) > 0, text: (await CD().innerText()).slice(-120), reason: await reason.inputValue() };
    // a29: valid, double click with a delay → one POST, busy, toast, row marked, Qalan from the older record
    await clearCalls(page);
    await addRule(page, { method: 'POST', url: '/void$', delay: 1200, once: true });
    await okVoid().dblclick();
    await wait(250);
    v.a29Busy = (await dialogInfo(page))?.buttons;
    await page.keyboard.press('Escape');
    await wait(150);
    v.a29BusyEscOpen = (await dialogCount(page)) > 0;
    await wait(1600);
    v.a29Toast = await seen(page, 'Ödəniş ləğv edildi');
    v.a29Posts = (await writes(page)).map((c) => c.body);
    v.a29First = await page.locator('[data-testid="lic-payments"] li').first().innerText();
    v.cellsAfter = await cells(page);
    v.headAlert = await page.evaluate(() => [...document.querySelectorAll('[role="alert"], [role="status"]')].map((a) => a.textContent).slice(0, 6));
    // a30: 409 on the second row
    await page.locator('[data-testid="lic-payments"] li').nth(1).getByRole('button', { name: 'Ləğv et' }).click();
    await CD().getByLabel(/Səbəb/).fill('Başqa admin ləğv etdi');
    await addRule(page, { method: 'POST', url: '/void$', status: 409, code: 'STALE_UPDATE', once: true, extra: { rule: 'platform-payment-voided' } });
    await okVoid().click();
    await wait(1200);
    v.a30 = { closed: (await dialogCount(page)) === 0, toast: await seen(page, 'Bu ödəniş artıq ləğv edilib') };
    return v;
  });

  await step('limit', async () => {
    const l = {};
    await profileTab(page, 'org-1');
    await page.getByRole('button', { name: 'Limiti dəyiş' }).click();
    const D = page.getByRole('dialog', { name: 'Bağ limiti' });
    await D.waitFor();
    const info = await dialogInfo(page);
    l.frame = { card: info.card, inputs: info.inputs, buttons: info.buttons, text: info.text };
    await page.screenshot({ path: png('a21-1280-limit.png') });
    // untouched Escape closes
    await page.keyboard.press('Escape');
    await wait(300);
    l.untouchedEsc = (await dialogCount(page)) === 0;
    await page.getByRole('button', { name: 'Limiti dəyiş' }).click();
    await D.waitFor();
    await clearCalls(page);
    const limit = D.getByLabel(/^Bağ limiti/);
    const reason = D.getByLabel(/Səbəb/);
    const sv = async () => {
      await D.getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(500);
      return (await dialogInfo(page))?.alert;
    };
    await reason.fill('Əlavə bağ istəyir');
    for (const s of ['0', '100', '2.5', '']) {
      await limit.fill(s);
      l[`a33 ${s}`] = await sv();
    }
    await limit.fill('5');
    l.a34 = await sv();
    await limit.fill('6');
    await reason.fill('abcd');
    l.a36 = await sv();
    l.requests = (await writes(page)).length;
    await reason.fill('Əlavə bağ istəyir');
    await page.keyboard.press('Escape');
    await wait(300);
    l.dirtyEscAsks = await asks(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click();
    await limit.fill('1');
    l.a35 = await sv();
    await limit.fill('6');
    await addRule(page, { method: 'PATCH', url: '/farm-limit$', status: 500, once: true });
    l.a38 = await sv();
    await clearCalls(page);
    await addRule(page, { method: 'PATCH', url: '/farm-limit$', delay: 1200, once: true });
    await D.getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await wait(250);
    l.busy = (await dialogInfo(page))?.buttons;
    await page.mouse.click(5, 450);
    await wait(150);
    l.busyOutsideOpen = (await dialogCount(page)) > 0;
    await wait(1700);
    l.a37 = { patches: (await writes(page)).map((c) => c.body), toast: await seen(page, 'Lisenziya yeniləndi'), cells: await cells(page), history: await seen(page, 'limit 5 → 6 · səbəb: Əlavə bağ istəyir') };
    return l;
  });
} catch (e) {
  r.error = String(e);
} finally {
  await browser.close();
}
save('void-limit-1280.json', r);
console.log('done', r.error ?? '');
