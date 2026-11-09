// S4 gate (request buttons): shared helpers for the live checks.
// Every non-GET fetch is counted in window.__writes and held `window.__holdMs` (default 1500 ms). A write whose
// "METHOD /path" matches `window.__failRe` answers 500 after the hold instead of reaching the mock backend.
import { chromium } from '@playwright/test';

export const APP_URL = 'http://localhost:5173';
export const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

export async function launch() {
  return chromium.launch();
}

export async function openApp(browser, { width = 1280, path = '/', email = 'sahib@shoomla.az', login = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'az-AZ' });
  await context.addInitScript(() => {
    const send = window.fetch.bind(window);
    window.__writes = [];
    window.__holdMs = 1500;
    window.__failRe = null;
    window.fetch = (input, init) => {
      const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
      if (method === 'GET') return send(input, init);
      const url = typeof input === 'string' ? input : input.url;
      const line = `${method} ${new URL(url, location.href).pathname}`;
      window.__writes.push(line);
      const fail = window.__failRe && new RegExp(window.__failRe).test(line);
      return new Promise((resolve) => setTimeout(resolve, window.__holdMs)).then(() =>
        fail
          ? new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate 500' } }), {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            })
          : send(input, init),
      );
    };
  });
  const page = await context.newPage();
  await page.goto(APP_URL + (login ? '/login' : path));
  if (login) {
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
    await page.waitForTimeout(600);
    if (path !== '/') {
      // Client-side navigation keeps the in-memory session.
      await page.evaluate((to) => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, path);
    }
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(800);
  }
  await resetWrites(page);
  return page;
}

/** A busy machine: Chrome runs the page `rate` times slower (CDP), so React renders late after a click. */
export async function throttle(page, rate) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
}

/** The toast stack's text (Toaster, aria-live region). */
export const toasts = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[aria-live=polite]')].map((el) => el.innerText.trim()).filter(Boolean).join(' | '));

export const resetWrites = (page) => page.evaluate(() => (window.__writes = []));
export const writes = (page) => page.evaluate(() => window.__writes);
export const failNext = (page, re) => page.evaluate((value) => (window.__failRe = value), re);

/** Box, disabled, aria-busy, spinner, accessible name of a control. */
export const state = async (locator) =>
  (await locator.count()) === 0
    ? 'gone'
    : locator.first().evaluate((el) => {
        const box = el.getBoundingClientRect();
        const spinner = el.querySelector('[data-spinner]');
        const s = spinner?.getBoundingClientRect();
        return {
          w: Math.round(box.width),
          h: Math.round(box.height),
          disabled: el.disabled === true || el.getAttribute('aria-disabled') === 'true',
          busy: el.getAttribute('aria-busy'),
          spinner: s ? { w: Math.round(s.width), h: Math.round(s.height) } : null,
          text: el.textContent.trim().slice(0, 40),
        };
      });

/**
 * Double click `button` (Playwright real dblclick, or two synchronous el.click() in one task = no React render in
 * between, the busy-machine case), then read the state 120 ms later, try the escapes, wait for the answer.
 */
export async function run(tag, page, button, opts = {}) {
  const { cancel, dialog, done, mode = 'dblclick', waitMs = 2600, nameRole = 'button', name } = opts;
  const before = await state(button);
  if (mode === 'sync') {
    await button.first().evaluate((el) => {
      el.click();
      el.click();
    });
  } else if (mode === 'enter') {
    // Real (trusted) key presses: a synthetic KeyboardEvent never submits a form.
    await button.first().focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
  } else {
    await button.first().dblclick();
  }
  await page.waitForTimeout(120);
  const during = await state(button);
  // The busy control keeps its accessible name.
  const named = name ? await page.getByRole(nameRole, { name, exact: true }).count() : null;
  const cancelDisabled = cancel ? await cancel.first().isDisabled().catch(() => 'gone') : null;
  let escapeKept = null;
  let outsideKept = null;
  if (dialog) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    escapeKept = await dialog.first().isVisible().catch(() => false);
    await page.mouse.click(5, 5);
    await page.waitForTimeout(80);
    outsideKept = await dialog.first().isVisible().catch(() => false);
  }
  await page.waitForTimeout(waitMs);
  const sent = await writes(page);
  const doneSeen = done ? await page.getByText(done).first().isVisible().catch(() => false) : null;
  const after = await state(button);
  const dialogAfter = dialog ? await dialog.first().isVisible().catch(() => false) : null;
  const toast = await toasts(page);
  show(tag, { mode, sent, before, during, named, cancelDisabled, escapeKept, outsideKept, done: doneSeen, after, dialogAfter, toast });
  await resetWrites(page);
  return { sent, during, after };
}
