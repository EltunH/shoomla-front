// S4 gate: auth (RB-1..RB-3) and the shell logout (RB-4), incl. the error path and Enter.
// Usage: node scripts/parity/s4-gate/auth.mjs [width]
import { failNext, launch, openApp, run, show, writes } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
show('width', width);

// RB-1 login: real dblclick, then the busy-machine double click, then a refused login (wrong password).
for (const mode of ['dblclick', 'sync']) {
  const page = await openApp(browser, { width, login: false, path: '/login' });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await run(`RB-1 login ${mode}`, page, page.getByRole('button', { name: 'Daxil ol' }), {
    mode,
    name: 'Daxil ol',
  });
  show('RB-1 url', new URL(page.url()).pathname);
  await page.context().close();
}
{
  const page = await openApp(browser, { width, login: false, path: '/login' });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('wrong-pass');
  await run('RB-1 refused', page, page.getByRole('button', { name: 'Daxil ol' }), { name: 'Daxil ol' });
  // Enter twice in the password field (implicit submission), busy machine.

  // Enter through the real keyboard, twice.
  await page.getByLabel('Parol').press('Enter');
  await page.getByLabel('Parol').press('Enter');
  await page.waitForTimeout(2600);
  show('RB-1 keyboard Enter x2 refused', await writes(page));
  await page.context().close();
}

// RB-2 / RB-3 forgot password; RB-2 with a 500 first.
{
  const page = await openApp(browser, { width, login: false, path: '/forgot-password' });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await failNext(page, 'forgot-password');
  await run('RB-2 forgot 500', page, page.getByRole('button', { name: 'Bərpa linki göndər' }), {
    mode: 'sync',
    name: 'Bərpa linki göndər',
  });
  await failNext(page, null);
  await run('RB-2 forgot ok', page, page.getByRole('button', { name: 'Bərpa linki göndər' }), {
    name: 'Bərpa linki göndər',
  });
  await run('RB-3 resend', page, page.getByRole('button', { name: 'Yenidən göndər' }), {
    mode: 'sync',
    name: 'Yenidən göndər',
  });
  await page.context().close();
}

// RB-4 logout.
{
  const page = await openApp(browser, { width });
  const menu = page.getByRole('button', { name: 'Menyunu aç' });
  if (await menu.isVisible().catch(() => false)) await menu.click();
  await page.waitForTimeout(400);
  const logout = page.getByRole('button', { name: 'Çıxış' }).filter({ visible: true });
  await run('RB-4 logout', page, logout, { mode: 'sync', name: 'Çıxış' });
  show('RB-4 url', new URL(page.url()).pathname);
  await page.context().close();
}

await browser.close();
