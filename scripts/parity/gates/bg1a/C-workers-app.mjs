// Gate BG1a round 1, checker C: «Günəmuzd kateqoriyaları» wire rows of BW8b4 (B4-13 .. B4-20) on the app: the list
// GET, rows, the create body with a schedule, the empty first day, a double click, weekdays, delete of a category with
// a wage balance. Usage: node scripts/parity/gates/bg1a/C-workers-app.mjs [width] [email]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/workers', width, 900, email);
  const seen = { gets: [], writes: [], bad: [], errors: [] };
  page.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.includes('worker-categories')) return; (r.method() === 'GET' ? seen.gets : seen.writes).push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  page.on('console', (m) => m.type() === 'error' && !/401|422|403/.test(m.text()) && seen.errors.push(m.text().slice(0, 160)));
  const wait = (ms = 700) => page.waitForTimeout(ms);
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  await wait(1200);
  console.log(`== ${email} @${width}`);
  show('th', await page.locator('table thead th').allInnerTexts());
  show('rows', await page.evaluate(() => [...document.querySelectorAll('table tbody tr')].map((tr) => tr.innerText.replace(/\t/g, ' | ').replace(/\n/g, ' '))));
  show('gets', seen.gets.splice(0));
  const add = page.getByRole('button', { name: 'Yeni kateqoriya' }).first();
  show('primary', await add.count());
  if (await add.count()) {
    await step('create', async () => {
      await add.click(); await wait();
      const d = page.getByRole('dialog', { name: 'Yeni işçi kateqoriyası' });
      await d.getByLabel(/^Kateqoriya adı/).fill('Gate C işçi');
      await d.getByLabel(/^Günəmuzd qiyməti — kişi/).fill('25');
      await d.getByLabel(/^Günəmuzd qiyməti — qadın/).fill('20');
      await d.getByLabel(/^Ödəniş qrafiki/).selectOption({ label: 'Hər N gündən bir' });
      show('first day prefilled', await d.getByLabel(/^İlk ödəniş günü/).inputValue());
      await d.getByLabel(/^Neçə gündən bir/).fill('0');
      await wait(300);
      show('every 0', { alerts: await d.locator('[role=alert]').allInnerTexts(), save: await d.getByRole('button', { name: 'Əlavə et' }).isEnabled() });
      await d.getByLabel(/^Neçə gündən bir/).fill('7');
      await d.getByLabel(/^İlk ödəniş günü/).fill(''); await wait(300);
      show('empty first day', { alerts: await d.locator('[role=alert]').allInnerTexts(), save: await d.getByRole('button', { name: 'Əlavə et' }).isEnabled() });
      const now = new Date();
      await d.getByLabel(/^İlk ödəniş günü/).fill(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
      await d.getByRole('button', { name: 'Əlavə et' }).dblclick(); await wait(1400);
      show('create', { writes: seen.writes.splice(0), toasts: await toasts() });
    });
    await step('weekdays', async () => {
      const row = page.locator('table tbody tr').filter({ hasText: 'Gate C işçi' }).first();
      await row.getByRole('button', { name: /^Redaktə et/ }).click(); await wait();
      const d = page.getByRole('dialog', { name: 'Redaktə — işçi kateqoriyası' });
      await d.getByLabel(/^Ödəniş qrafiki/).selectOption({ label: 'Həftə günləri' });
      await d.getByRole('button', { name: 'Bazar ertəsi' }).click();
      await d.getByRole('button', { name: 'Cümə', exact: true }).click();
      await d.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(1200);
      show('weekdays', { writes: seen.writes.splice(0), toasts: await toasts() });
    });
    await step('delete with balance', async () => {
      const name = await page.locator('table tbody tr td:first-child').first().innerText();
      await page.locator('table').getByRole('button', { name, exact: true }).click(); await wait();
      show(`detail ${name}`, (await page.getByRole('dialog').last().innerText()).split('\n').filter(Boolean));
      await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click(); await wait(900);
      const c = page.getByRole('dialog', { name: 'Silinsin?' });
      show('confirm', (await c.innerText()).split('\n').filter(Boolean));
      await c.getByRole('button', { name: 'Sil' }).click(); await wait(1200);
      show('delete', { writes: seen.writes.splice(0), toasts: await toasts() });
    });
  }
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
