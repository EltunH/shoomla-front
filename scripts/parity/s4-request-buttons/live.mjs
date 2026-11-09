// S4 request buttons, live: a real double click on one control of each kind, with every write request held 1.5 s.
// Reads: requests sent, aria-busy / disabled at the click, the spinner box, the button width before / during, the
// cancel state, and the button again after the answer.
// Usage: npm run dev (5173), then node scripts/parity/s4-request-buttons/live.mjs [width]
import { chromium } from '@playwright/test';

const APP_URL = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

async function openApp(path) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // Count every write the page sends and hold it 1.5 s, so the busy state can be read.
  await context.addInitScript(() => {
    const send = window.fetch.bind(window);
    window.__writes = [];
    window.fetch = (input, init) => {
      const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
      if (method === 'GET') return send(input, init);
      const url = typeof input === 'string' ? input : input.url;
      window.__writes.push(`${method} ${new URL(url, location.href).pathname}`);
      return new Promise((resolve) => setTimeout(resolve, 1500)).then(() => send(input, init));
    };
  });
  const page = await context.newPage();
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  await page.evaluate(() => (window.__writes = []));
  return page;
}

const state = async (locator) =>
  (await locator.count()) === 0
    ? 'gone'
    : locator.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const spinner = el.querySelector('[data-spinner]');
    const s = spinner?.getBoundingClientRect();
    return {
      w: Math.round(box.width),
      h: Math.round(box.height),
      disabled: el.disabled ?? el.getAttribute('data-disabled') !== null,
      busy: el.getAttribute('aria-busy'),
      spinner: s ? { w: Math.round(s.width), h: Math.round(s.height) } : null,
      cursor: getComputedStyle(el).cursor,
    };
  });

async function run(tag, page, button, { cancel, done } = {}) {
  const before = await state(button);
  await button.dblclick();
  await page.waitForTimeout(150);
  const during = await state(button);
  const cancelState = cancel ? await cancel.isDisabled() : null;
  await page.waitForTimeout(2500);
  const writes = await page.evaluate(() => window.__writes);
  const doneText = done ? await page.getByText(done).first().isVisible().catch(() => false) : null;
  const after = await state(button);
  show(tag, { writes, before, during, cancelDisabled: cancelState, done: doneText, after });
}

// 1. Button loading in a form dialog (RB-6 create).
{
  const page = await openApp('/registry/customers');
  await page.getByRole('button', { name: 'Yeni müştəri' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Ad/).fill('Canlı Yoxlama MMC');
  await run('RB-6 create', page, dialog.getByRole('button', { name: 'Əlavə et' }), {
    cancel: dialog.getByRole('button', { name: 'Ləğv et' }),
    done: /Canlı Yoxlama MMC/,
  });
  // 2. Switch (RB-8): Fermer Kooperativi is inactive in the seed.
  await run('RB-8 switch', page, page.getByRole('switch', { name: /Fermer Kooperativi/ }).first(), {});
  // 3. ConfirmDialog (RB-9 deactivate).
  await page.getByRole('switch', { name: /Bakı Marketləri ASC/ }).first().click();
  const ask = page.getByRole('dialog');
  await run('RB-9 confirm', page, ask.getByRole('button', { name: 'Deaktiv et' }), {
    cancel: ask.getByRole('button', { name: 'Ləğv et' }),
  });
  await page.context().close();
}

// 4. Plain button with LoadingLabel (RB-34 initial capital).
{
  const page = await openApp('/finance?tab=capex');
  const edit = page.getByRole('button', { name: 'Dəyiş' }).filter({ visible: true }).nth(1);
  await edit.waitFor({ timeout: 8000 }).catch(() => undefined);
  if (await edit.count()) {
    await edit.click();
    await page.getByRole('textbox', { name: 'İlkin sərmayə' }).filter({ visible: true }).first().fill('1500');
    await run('RB-34 plain', page, page.getByRole('button', { name: /^Saxla$/ }).filter({ visible: true }).first(), {});
  } else show('RB-34 plain', 'opener not found');
  await page.context().close();
}

// 5. Logout (RB-4, plain nav button).
{
  const page = await openApp('/');
  // Phones keep the nav in a drawer.
  const menu = page.getByRole('button', { name: 'Menyunu aç' });
  if (await menu.isVisible()) await menu.click();
  await page.waitForTimeout(400);
  await run('RB-4 logout', page, page.getByRole('button', { name: 'Çıxış' }).filter({ visible: true }).first(), {});
  show('RB-4 at', page.url());
  await page.context().close();
}

await browser.close();
