// Part A 390 (+ cells at 1280): a39 / a40, cells a1 / a3 / a4 / a5 / a29, dialogs at 390, overflow.
// Usage: node scripts/parity/gates/lic/r1/part-a/w390.mjs
import { addRule, cells, chromium, dialogInfo, newPage, png, profileTab, save, signIn, wait } from './lib.mjs';

const r = {};
const step = async (name, fn) => {
  try {
    r[name] = await fn();
  } catch (e) {
    r[name] = { error: String(e?.message ?? e).slice(0, 300) };
  }
};
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const browser = await chromium.launch();
try {
  {
    const { page, context } = await newPage(browser, 1280, 900);
    await signIn(page);
    await step('cells1280', async () => {
      const out = {};
      for (const org of ['org-1', 'org-2', 'org-3', 'org-4']) {
        await profileTab(page, org);
        out[org] = await cells(page);
      }
      await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
      return out;
    });
    await step('a29cells', async () => {
      await profileTab(page, 'org-2');
      await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
      await page.getByLabel(/Səbəb/).fill('Bank geri qaytardı');
      await page.getByRole('button', { name: 'Ləğv et' }).last().click();
      await wait(1500);
      return { cells: await cells(page), boxes: await page.evaluate(() => [...document.querySelectorAll('[role="alert"],[role="status"],div')].filter((d) => /^(Ödəniş gecikib|Ödəniş yaxınlaşır)/.test(d.textContent ?? '') && d.children.length < 4).map((d) => d.textContent).slice(0, 3)) };
    });
    await step('a5cells', async () => {
      await page.goto(page.url().replace(/customers\/.*/, 'customers/org-1'));
      await page.getByRole('tablist').waitFor();
      await addRule(page, { method: 'GET', url: '/payments\\?', status: 500 });
      await page.getByRole('tab', { name: 'Lisenziya' }).click();
      await wait(4000);
      return cells(page);
    });
    await context.close();
  }
  const { page } = await newPage(browser, 390, 844);
  await signIn(page);
  await step('a39', async () => {
    await profileTab(page, 'org-1');
    await page.screenshot({ path: png('a39-390-tab.png'), fullPage: true });
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid="lic-payments"] li')].slice(0, 2).map((li) => {
        const b = li.getBoundingClientRect();
        const btn = li.querySelector('button')?.getBoundingClientRect();
        return { w: Math.round(b.width), h: Math.round(b.height), btn: btn && { x: Math.round(btn.left), y: Math.round(btn.top - b.top), w: Math.round(btn.width), h: Math.round(btn.height) } };
      }),
    );
    const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(Ödəniş qeyd et|Limiti dəyiş|Lisenziya)$/.test(b.textContent.trim())).map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent.trim(), x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }; }));
    const pager = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /Növbəti|Əvvəlki/.test(b.textContent + (b.getAttribute('aria-label') ?? ''))).map((b) => Math.round(b.getBoundingClientRect().height)));
    return { cells: await cells(page), rows, btns, pager, overflow: await overflow(page) };
  });
  await step('a40', async () => {
    await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
    await page.getByRole('dialog', { name: 'Ödəniş qeyd et' }).waitFor();
    await wait(400);
    const info = await dialogInfo(page);
    await page.screenshot({ path: png('a40-390-record.png') });
    await page.getByRole('dialog').getByLabel(/Məbləğ/).fill('abc');
    await page.getByRole('dialog').getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(300);
    const withError = await dialogInfo(page);
    await page.screenshot({ path: png('a40-390-record-error.png') });
    await page.keyboard.press('Escape');
    await wait(300);
    await page.getByRole('button', { name: 'Bəli, bağla' }).click().catch(() => {});
    await wait(300);
    return { card: info.card, inputs: info.inputs.map(({ label, x, w, h }) => ({ label, x, w, h })), buttons: info.buttons, overflow: info.overflow, errorAlert: withError.alert, errorOverflow: withError.overflow };
  });
  await step('limit390', async () => {
    await page.getByRole('button', { name: 'Limiti dəyiş' }).click();
    await page.getByRole('dialog', { name: 'Bağ limiti' }).waitFor();
    await wait(400);
    const info = await dialogInfo(page);
    await page.screenshot({ path: png('a21-390-limit.png') });
    await page.keyboard.press('Escape');
    await wait(300);
    return { card: info.card, inputs: info.inputs.map(({ label, x, w, h }) => ({ label, x, w, h })), buttons: info.buttons, overflow: info.overflow };
  });
  await step('void390', async () => {
    await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
    await wait(500);
    const info = await dialogInfo(page);
    await page.screenshot({ path: png('a26-390-void.png') });
    await page.keyboard.press('Escape');
    return { card: info.card, inputs: info.inputs.map(({ label, x, w, h }) => ({ label, x, w, h })), buttons: info.buttons, overflow: info.overflow };
  });
  await step('org3and4', async () => {
    const out = {};
    for (const org of ['org-3', 'org-4']) {
      await profileTab(page, org);
      out[org] = { cells: await cells(page), overflow: await overflow(page) };
    }
    await page.screenshot({ path: png('a3-390-org4.png'), fullPage: true });
    return out;
  });
} catch (e) {
  r.error = String(e);
} finally {
  await browser.close();
}
save('w390.json', r);
console.log('done', r.error ?? '');
