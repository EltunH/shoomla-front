// Gate BG1a round 1, checker C, part 2 of «Əməliyyatlar» on the app: the similar-name hint, a unit change of a used
// task, detail + delete of user tasks, a switch-off and the field-work plan picker (incl. the full form row).
// Usage: node scripts/parity/gates/bg1a/C-tasks-app2.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/tasks', width);
  const seen = { errors: [], bad: [], writes: [] };
  page.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && seen.errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/') && r.method() !== 'GET' && !/auth|preview/.test(u.pathname)) seen.writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/auth\/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  const wait = (ms = 600) => page.waitForTimeout(ms);
  const go = async (to) => { await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, to); await wait(1500); };
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const n0 = () => seen.writes.length;
  const since = (i) => seen.writes.slice(i);
  const primary = () => page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true });

  await step('similar hint', async () => {
    await primary().click();
    const d = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
    for (const v of ['Ot-biçini', 'ot bicini', 'BUDAMA', 'Kölgələmə Toru']) {
      await d.getByLabel(/^Ad/).fill(v); await wait(1200);
      show(`typed «${v}» note`, await d.evaluate((el) => el.innerText.split('\n').filter((x) => /Oxşar|oxşar/.test(x))));
    }
    await page.keyboard.press('Escape'); await wait(300);
  });
  await step('edit Kölgələmə toru unit', async () => {
    const row = page.locator('table tbody tr').filter({ hasText: 'Kölgələmə toru' }).first();
    await row.getByRole('button', { name: /^Redaktə et/ }).click(); await wait(600);
    const d = page.getByRole('dialog').last();
    show('edit title', await d.locator('h2').first().innerText());
    show('unit disabled', await d.getByLabel(/^Vahid/).isDisabled());
    show('norm prefill', await d.getByLabel(/^Norma/).inputValue());
    show('buttons', await d.getByRole('button').allInnerTexts());
    let i = n0();
    await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1200);
    show('unchanged save', { writes: since(i), toasts: await toasts(), open: await d.isVisible().catch(() => false) });
    await row.getByRole('button', { name: /^Redaktə et/ }).click(); await wait(600);
    const d2 = page.getByRole('dialog').last();
    await d2.getByLabel(/^Ad/).fill('Budama'); i = n0();
    await d2.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
    show('rename onto Budama', { writes: since(i), err: await d2.locator('[role=alert]').allInnerTexts(), open: await d2.isVisible() });
    await d2.getByLabel(/^Ad/).fill('Kölgələmə toru');
    await d2.getByLabel(/^Vahid/).selectOption({ label: 'kq' }); i = n0();
    await d2.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1200);
    show('unit change metr→kq', { writes: since(i), err: await d2.locator('[role=alert]').allInnerTexts(), open: await d2.isVisible().catch(() => false), toasts: await toasts() });
    await page.keyboard.press('Escape'); await wait(400);
    show('Kölgələmə row', await page.locator('table tbody tr').filter({ hasText: 'Kölgələmə toru' }).first().innerText().then((x) => x.replace(/\n/g, ' | ')));
  });
  await step('detail + delete', async () => {
    for (const n of ['Kölgələmə toru', 'Budama', 'Baxış işi', 'Məhsul yığımı']) {
      await page.locator('table').getByRole('button', { name: n, exact: true }).click(); await wait(900);
      const d = page.getByRole('dialog').last();
      show(`detail ${n}`, (await d.innerText()).split('\n').filter(Boolean));
      if (n === 'Baxış işi') {
        await d.getByRole('button', { name: 'Sil' }).click(); await wait(900);
        const c = page.getByRole('dialog', { name: 'Silinsin?' });
        show('confirm', (await c.innerText()).split('\n').filter(Boolean));
        const i = n0();
        await c.getByRole('button', { name: 'Sil' }).dblclick(); await wait(1200);
        show('delete', { writes: since(i), toasts: await toasts() });
      } else { await page.keyboard.press('Escape'); await wait(400); }
    }
    show('rows', await page.locator('table tbody tr td:first-child').allInnerTexts());
  });
  await step('switch off + plan picker', async () => {
    await page.getByRole('switch', { name: 'Ot biçini — aktivlik' }).click(); await wait(500);
    await page.getByRole('dialog').last().getByRole('button', { name: /Deaktiv/ }).click(); await wait(1200);
    await go('/field-work');
    await page.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
    await drawer.waitFor();
    const task = drawer.getByRole('combobox', { name: 'iş növü seçin' }).first();
    await task.click(); await wait(400);
    show('plan task options', await task.evaluate((input) => [...input.parentElement.querySelectorAll('[role=option]')].map((o) => o.textContent.trim())));
    const full = page.getByRole('button', { name: /Yeni əməliyyat növü… \(tam forma\)/ });
    show('full form row', await full.count());
    if (await full.count()) {
      await full.first().click(); await wait(800);
      const f = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
      await f.getByLabel(/^Ad/).fill('Ot biçini'); const i = n0();
      await f.getByRole('button', { name: 'Əlavə et' }).click(); await wait(1000);
      show('full form dup of a switched-off task', { writes: since(i), err: await f.locator('[role=alert]').allInnerTexts().catch(() => []), open: await f.isVisible().catch(() => false), toasts: await toasts() });
      if (await f.isVisible().catch(() => false)) {
        await f.getByLabel(/^Ad/).fill('Budama'); await f.getByRole('button', { name: 'Əlavə et' }).click(); await wait(1000);
        show('full form dup Budama', { open: await f.isVisible().catch(() => false), toasts: await toasts(), line: await task.inputValue().catch(() => null) });
      }
    }
    await page.keyboard.press('Escape'); await wait(400);
  });
  show('writes', seen.writes);
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
