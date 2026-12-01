// Gate BG1b round 1, checker B: the field-work plan drawer crew picker (RS2a BL-11, RS2b WF-25): an off category leaves
// the picker, «+ Yeni işçi/kateqoriya əlavə et… (tam forma)» opens the worker form, the saved / existing category or a
// person goes into the line; roles. Usage: node scripts/parity/gates/bg1b/B-drawer-app.mjs [width] [email] [part]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/workers', width, 900, email);
  const seen = { writes: [], bad: [], errors: [] };
  page.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/v1/') || r.method() === 'GET') return; seen.writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  page.on('console', (m) => m.type() === 'error' && !/40[0-9]|422/.test(m.text()) && seen.errors.push(m.text().slice(0, 160)));
  const wait = (ms = 500) => page.waitForTimeout(ms);
  const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const go = async (path) => { await page.evaluate((to) => { window.history.pushState({}, '', to); window.dispatchEvent(new PopStateEvent('popstate')); }, path); await wait(1300); };
  const dlg = () => page.getByRole('dialog').last();
  const top = () => page.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1); if (!d) return null; const r = d.getBoundingClientRect(); return { title: d.querySelector('h2')?.innerText, box: [r.x, r.y, r.width, r.height].map(Math.round).join(','), alerts: [...d.querySelectorAll('[role=alert], [id$=-error]')].map((x) => x.innerText).filter(Boolean), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14) }; });
  await wait(1200);
  console.log(`== ${email} @${width}`);
  show('registry url', page.url());
  if ((part === 'all' || part === 'off') && page.url().includes('/registry/workers')) {
    await step('switch off Alətli', async () => {
      const holder = width < 820 ? page.locator('[aria-label="Siyahının qeydləri"] li').filter({ hasText: 'Alətli işçi' }).first() : page.locator('table tbody tr').filter({ hasText: 'Alətli işçi' }).first();
      await holder.getByRole('switch').click(); await wait(400);
      await page.locator('[role=dialog], [role=alertdialog]').last().getByRole('button').filter({ hasText: /Deaktiv/ }).last().click(); await wait(1000);
      show('off', { writes: seen.writes.splice(0), toasts: await toasts() });
    });
  }
  await go('/field-work');
  show('field-work url', page.url());
  const newBtn = page.getByRole('button', { name: 'Yeni iş qeydi' }).first();
  show('Yeni iş qeydi', await newBtn.count());
  if (!(await newBtn.count())) throw new Error('no plan button');
  await newBtn.click(); await wait(900);
  const who = () => page.locator('[role=dialog] input[role=combobox][id*="-who-"]').first();
  const options = async () => { await who().click(); await wait(400); const o = await page.getByRole('listbox').last().evaluate((l) => [...l.querySelectorAll('[role=option], button')].map((x) => `${x.innerText.trim()}${x.getAttribute('aria-disabled') === 'true' || x.disabled ? ' (disabled)' : ''}`)).catch(() => null); return o; };
  show('crew options', await options());
  const addRow = page.getByRole('button', { name: '+ Yeni işçi/kateqoriya əlavə et… (tam forma)' });
  show('full form row', await addRow.count());
  if (await addRow.count()) {
    await step('drawer new category', async () => {
      await addRow.click(); await wait(600);
      show('form', await top());
      await dlg().getByLabel(/^Kateqoriya adı/).fill('Gate B Drawer'); await dlg().getByLabel(/^Günəmuzd qiyməti — kişi/).fill('27');
      seen.writes.splice(0);
      await dlg().getByRole('button', { name: 'Əlavə et' }).dblclick(); await wait(1500);
      show('saved', { writes: seen.writes.splice(0), toasts: await toasts(), top: (await top())?.title, crew: await who().inputValue() });
      show('drawer line text', await page.locator('[role=dialog]').last().evaluate((d) => d.innerText.split('\n').filter((t) => /₼|işçi|Gate B/.test(t)).slice(0, 12)));
    });
    await step('drawer duplicate', async () => {
      await who().click(); await wait(300);
      await page.getByRole('button', { name: '+ Yeni işçi/kateqoriya əlavə et… (tam forma)' }).click(); await wait(600);
      await dlg().getByLabel(/^Kateqoriya adı/).fill('göylərdən'); await dlg().getByLabel(/^Günəmuzd qiyməti — kişi/).fill('27');
      seen.writes.splice(0);
      await dlg().getByRole('button', { name: 'Əlavə et' }).click(); await wait(1500);
      show('dup göylərdən', { writes: seen.writes.splice(0), toasts: await toasts(), top: await top(), crew: await who().inputValue() });
      if ((await top())?.title === 'Yeni işçi kateqoriyası') await dlg().getByRole('button', { name: 'Ləğv et' }).click();
    });
    await step('drawer staff name', async () => {
      await who().click(); await wait(300);
      await page.getByRole('button', { name: '+ Yeni işçi/kateqoriya əlavə et… (tam forma)' }).click(); await wait(600);
      await dlg().getByLabel(/^Kateqoriya adı/).fill('Elnur Məmmədov'); await dlg().getByLabel(/^Günəmuzd qiyməti — kişi/).fill('27');
      seen.writes.splice(0);
      await dlg().getByRole('button', { name: 'Əlavə et' }).click(); await wait(1500);
      show('staff name', { writes: seen.writes.splice(0), toasts: await toasts(), top: await top() });
      await page.keyboard.press('Escape'); await wait(400);
      show('after Escape on form', (await top())?.title);
      if ((await top())?.title === 'Yeni işçi kateqoriyası') { await dlg().getByRole('button', { name: 'Ləğv et' }).click(); await wait(300); }
    });
    await step('drawer person via Növ', async () => {
      await who().click(); await wait(300);
      await page.getByRole('button', { name: '+ Yeni işçi/kateqoriya əlavə et… (tam forma)' }).click(); await wait(600);
      await dlg().getByLabel(/^Növ/).selectOption({ label: 'Aylıq maaşlı' }); await wait(500);
      show('person form', await top());
      await dlg().getByRole('button', { name: 'Ləğv et' }).click(); await wait(400);
      show('after cancel', (await top())?.title);
    });
  }
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
