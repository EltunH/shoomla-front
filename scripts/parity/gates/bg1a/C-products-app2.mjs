// Gate BG1a round 1, checker C, part 2 of «Məhsullar» on the app: the «artıq var — o seçildi» chip of a category
// without products, the similar-name hint, edit / rename / delete of a user product, chip pencil / ×, the detail of a
// user product. Usage: node scripts/parity/gates/bg1a/C-products-app2.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/products', width);
  const seen = { errors: [], bad: [], writes: [] };
  page.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && seen.errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/') && r.method() !== 'GET' && !/auth|preview/.test(u.pathname)) seen.writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/auth\/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  const wait = (ms = 700) => page.waitForTimeout(ms);
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const n0 = () => seen.writes.length; const since = (i) => seen.writes.slice(i);
  const state = () => page.evaluate(() => ({
    sub: document.querySelector('h1')?.parentElement?.innerText.replace(/\n/g, ' / '),
    rows: [...document.querySelectorAll('table tbody tr')].map((tr) => tr.querySelector('td')?.innerText.trim()),
    empty: document.querySelector('main table')?.parentElement?.innerText.match(/Axtarışa uyğun[^\n]*/)?.[0] ?? null,
    chips: [...document.querySelectorAll('[role=group][aria-label="Kateqoriyalar"] button')].map((b) => `${b.getAttribute('aria-label') || b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? '[on]' : ''}`),
  }));
  const chipForm = () => page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' });

  await step('known base category without products', async () => {
    await chipForm().click(); await wait();
    const d = page.getByRole('dialog').last();
    await d.getByLabel(/^Ad/).fill('Üzüm'); await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(1200);
    show('after «Üzüm»', { ...(await state()), toasts: await toasts() });
  });
  await step('similar hint', async () => {
    await page.getByRole('button', { name: 'Yeni məhsul' }).first().click(); await wait();
    const d = page.getByRole('dialog', { name: 'Yeni məhsul' });
    for (const v of ['saftali', 'Şaftali', 'fındıq ', 'Heyva']) {
      await d.getByLabel(/^Ad/).fill(v); await wait(1300);
      show(`typed «${v}»`, await d.evaluate((el) => el.innerText.split('\n').filter((x) => /xşar/.test(x))));
    }
    // Heyva is switched off: the duplicate text names that.
    await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(1000);
    show('create «Heyva» (off)', { err: await d.locator('[role=alert]').allInnerTexts(), open: await d.isVisible() });
    await page.keyboard.press('Escape'); await wait(500);
    show('Escape closed it', !(await d.isVisible().catch(() => false)));
    if (await d.isVisible().catch(() => false)) { await d.getByRole('button', { name: 'Ləğv et' }).click(); await wait(400); }
    show('Ləğv et closed it', !(await d.isVisible().catch(() => false)));
  });
  await step('edit / rename user product Fındıq', async () => {
    const row = page.locator('table tbody tr').filter({ hasText: 'Fındıq' }).first();
    await row.getByRole('button', { name: /^Redaktə et/ }).click(); await wait();
    const d = page.getByRole('dialog').last();
    show('edit title', await d.locator('h2').first().innerText());
    show('prefill', { name: await d.getByLabel(/^Ad/).inputValue(), cat: await d.getByLabel(/Kateqoriya/).evaluate((s) => s.selectedOptions[0]?.text), unit: await d.getByLabel(/Vahid/).evaluate((s) => s.selectedOptions[0]?.text) });
    show('buttons', await d.getByRole('button').allInnerTexts());
    let i = n0();
    await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
    show('unchanged save', { writes: since(i), toasts: await toasts(), open: await d.isVisible().catch(() => false) });
    await row.getByRole('button', { name: /^Redaktə et/ }).click(); await wait();
    const d2 = page.getByRole('dialog').last();
    await d2.getByLabel(/^Ad/).fill('alma'); i = n0();
    await d2.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
    show('rename onto alma', { writes: since(i), err: await d2.locator('[role=alert]').allInnerTexts(), open: await d2.isVisible() });
    await d2.getByLabel(/^Ad/).fill('Armud'); i = n0();
    await d2.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
    show('rename onto Armud', { writes: since(i), err: await d2.locator('[role=alert]').allInnerTexts(), open: await d2.isVisible() });
    await d2.getByLabel(/^Ad/).fill('Fındıq-C'); await d2.getByLabel(/Vahid/).selectOption({ label: '—' }); i = n0();
    await d2.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1200);
    show('rename Fındıq-C, unit —', { writes: since(i), toasts: await toasts() });
    show('rows', (await state()).rows);
  });
  await step('detail + delete Fındıq-C', async () => {
    await page.locator('table').getByRole('button', { name: 'Fındıq-C', exact: true }).click(); await wait(900);
    const d = page.getByRole('dialog').last();
    show('detail', (await d.innerText()).split('\n').filter(Boolean));
    await d.getByRole('button', { name: 'Sil' }).click(); await wait(900);
    const c = page.getByRole('dialog', { name: 'Silinsin?' });
    show('confirm', (await c.innerText()).split('\n').filter(Boolean));
    const i = n0();
    await c.getByRole('button', { name: 'Sil' }).click(); await wait(1200);
    show('delete', { writes: since(i), toasts: await toasts(), rows: (await state()).rows });
  });
  await step('chip pencil + ×', async () => {
    const g = page.getByRole('group', { name: 'Kateqoriyalar' });
    await g.getByRole('button', { name: 'Adı dəyiş: Sirf test ucun' }).click(); await wait();
    const d = page.getByRole('dialog').last();
    show('rename dialog', { title: await d.locator('h2').first().innerText(), value: await d.getByLabel(/^Ad/).inputValue(), buttons: await d.getByRole('button').allInnerTexts() });
    await d.getByLabel(/^Ad/).fill('Meyvə'); let i = n0();
    await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000);
    show('rename onto Meyvə', { writes: since(i), err: await d.locator('[role=alert]').allInnerTexts(), open: await d.isVisible().catch(() => false), toasts: await toasts() });
    if (await d.isVisible().catch(() => false)) { await d.getByLabel(/^Ad/).fill('Sınaq C'); i = n0(); await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1000); show('rename Sınaq C', { writes: since(i), toasts: await toasts() }); }
    show('chips', (await state()).chips);
    const x = g.getByRole('button', { name: /^Sil: / }).first();
    await x.click(); await wait(900);
    const c = page.getByRole('dialog', { name: 'Silinsin?' });
    show('cat confirm', (await c.innerText()).split('\n').filter(Boolean));
    i = n0(); await c.getByRole('button', { name: 'Sil' }).click(); await wait(1200);
    show('cat delete', { writes: since(i), toasts: await toasts(), chips: (await state()).chips });
  });
  show('writes', seen.writes);
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
