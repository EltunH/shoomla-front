// Gate BG2 checker F: deactivate / activate a user and the sign-in after it (BW8d4 D4-15, AU pre-gate R4-4), the
// Manager's back-dated leave day and a create with a salary (BW4 M-13, M-15) and the staff list in «Bütün bağlar»
// (M-19). App only. Usage: node scripts/parity/gates/bg2/F-status-app.mjs [width]
import { chromium, dialog, dialogText, flush, go, open, pickFarm, show, toastAfter, toasts, tr, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const step = async (page, tag, fn) => {
  try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); }
  for (let i = 0; i < 3 && (await page.locator('[role=dialog]').count()); i += 1) { await page.keyboard.press('Escape'); await wait(page, 300); }
};
const writes = (log) => log.writes.filter((w) => !w.includes('/auth/'));
const relogin = async (page, email, password = 'demo1234') => {
  if (width < 768) { await page.getByRole('button', { name: tr('shell.openMenu') }).click(); await wait(page, 300); }
  await page.getByRole('button', { name: /^Çıxış$/ }).first().click();
  await wait(page, 800);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill(password);
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 700);
};

try {
  const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/users' });
  await step(page, 'deactivate Tural', async () => {
    const sw = page.getByRole('switch', { name: tr('registry.toggleActive').replace('{{name}}', 'Tural Quliyev') });
    show('switch', { count: await sw.count(), checked: await sw.getAttribute('aria-checked') });
    log.writes.length = 0;
    await sw.click();
    await wait(page, 500);
    show('confirm', await dialogText(page));
    await page.keyboard.press('Escape');
    await wait(page, 300);
    show('after Escape', { writes: writes(log), checked: await sw.getAttribute('aria-checked') });
    await sw.click();
    await wait(page, 400);
    await dialog(page).getByRole('button', { name: tr('registry.deactivate.confirm') }).dblclick();
    await wait(page, 1000);
    show('deactivated', { writes: writes(log), toasts: await toastAfter(page), checked: await sw.getAttribute('aria-checked') });
    show('own row switch', await page.getByRole('switch', { name: tr('registry.toggleActive').replace('{{name}}', 'Elçin Şəfa') }).count());
  });
  await relogin(page, 'menecer@shoomla.az');
  show('R4-4 deactivated sign-in', { url: new URL(page.url()).pathname, callout: await page.locator('main, form').first().innerText().then((t) => t.split('\n').filter((l) => /deaktiv|yanlışdır/.test(l))) });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 700);
  await step(page, 'activate Tural', async () => {
    await go(page, '/registry/users');
    const sw = page.getByRole('switch', { name: tr('registry.toggleActive').replace('{{name}}', 'Tural Quliyev') });
    log.writes.length = 0;
    await sw.click();
    await wait(page, 900);
    show('activate', { confirm: await dialogText(page), writes: writes(log), toasts: await toasts(page), checked: await sw.getAttribute('aria-checked') });
  });
  await relogin(page, 'menecer@shoomla.az');
  await step(page, 'M-15 / M-13 / M-19 manager staff', async () => {
    show('menecer signed in', new URL(page.url()).pathname);
    await go(page, '/registry/staff');
    await pickFarm(page, 'Quba Bağı');
    const row = page.locator('main tbody tr, main ul[aria-label] > li').filter({ hasText: 'Elşən Quliyev' }).first();
    const sw = row.getByRole('switch');
    show('Elşən status switch', await sw.count());
    if (await sw.count()) {
      await sw.click();
      await wait(page, 600);
      show('leave dialog', await dialogText(page));
      const date = dialog(page).locator('input[type=date]').first();
      if (await date.count()) {
        await date.fill('2026-01-10');
        log.writes.length = 0;
        await dialog(page).getByRole('button').last().click();
        await wait(page, 900);
        show('M-15 back-dated leave', { writes: writes(log), bad: log.bad.slice(-1), dialog: await dialogText(page), toasts: await toasts(page) });
      }
    }
    await page.keyboard.press('Escape');
    await wait(page, 300);
    await page.getByRole('button', { name: /Yeni işçi/ }).first().click();
    await wait(page, 600);
    show('M-13 create form fields', await dialog(page).locator('input, select').evaluateAll((xs) => xs.filter((x) => x.getClientRects().length).map((x) => `${x.labels?.[0]?.innerText.trim().slice(0, 20) ?? x.type}${x.disabled ? '(disabled)' : ''}`)));
    await page.keyboard.press('Escape');
    await wait(page, 300);
    await pickFarm(page, 'Bütün bağlar');
    show('M-19 staff in Bütün bağlar', await page.locator('main button, main [role=switch]').evaluateAll((bs) => bs.filter((b) => b.getClientRects().length).map((b) => `${b.getAttribute('role') ?? ''}${(b.getAttribute('aria-label') || b.innerText).trim()}`).filter((t) => /Yeni|Redaktə|switch/.test(t)).slice(0, 8)));
  });
  flush('F', log);
  await context.close();
} finally {
  await browser.close();
}
