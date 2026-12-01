// Gate BG2 (auth, shell, roles, settings, users) shared app helpers. Read-only gate: the scripts write only to the
// page's own MSW mock (every new context starts from the seed). The dev server reloads a page whenever a repo file it
// scans changes (another session's edits, out/*.txt): a reload resets the mock, so every page prints «RELOAD» on a
// main-frame load after sign-in and a run that printed one is void. Write outputs outside the repo while running.
import { readFileSync } from 'node:fs';
import { APP_URL, chromium } from '../../proto.mjs';

export { APP_URL, chromium };
const az = JSON.parse(readFileSync(new URL('../../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
export const tr = (key) => key.split('.').reduce((node, part) => node?.[part], az);
export const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
export const wait = (p, ms = 300) => p.waitForTimeout(ms);

/** A context + page with request / answer / console logs; signs in when `email` is given. */
export async function open(browser, { email, path = '/', width = 1280, shape, init } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (shape === 'backend') await context.addInitScript(() => sessionStorage.setItem('shoomla.mock.meShape', 'backend'));
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const log = { errors: [], bad: [], writes: [], reqs: [] };
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text().slice(0, 160)));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    log.reqs.push(`${r.method()} ${u.pathname}${u.search}`);
    if (r.method() !== 'GET') log.writes.push(`${r.method()} ${u.pathname} ${(r.postData() ?? '').slice(0, 400)}`);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/') || r.status() < 400) return;
    const j = await r.json().catch(() => null);
    log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname} ${j?.error?.code ?? ''} ${j?.error?.rule ?? ''}`.trim());
  });
  await page.goto(APP_URL + path);
  if (email) {
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 700);
    page.on('load', () => console.log(`RELOAD (run void): ${page.url()}`));
  }
  return { context, page, log };
}

/** Client-side navigation (keeps the page's mock state). */
export async function go(page, to) {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await page.waitForLoadState('networkidle');
  await wait(page, 700);
}
export const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
export const toasts = (page) =>
  page.evaluate(() =>
    (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean),
  );
export async function toastAfter(page) {
  for (let i = 0; i < 15 && !(await toasts(page)).length; i += 1) await wait(page, 200);
  return toasts(page);
}
export const switcher = (page) => page.getByRole('button', { name: new RegExp(`^${tr('shell.farmSwitcher')}`) });
export async function pickFarm(page, name) {
  await switcher(page).click();
  await page.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 600);
}
export const box = (loc) =>
  loc.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
  });
export const dialog = (page) => page.locator('[role="dialog"], [role="alertdialog"]').last();
export const dialogText = async (page) =>
  (await dialog(page).count()) ? (await dialog(page).innerText()).replace(/\n+/g, ' | ') : null;
/** Prints and clears the logs. */
export function flush(tag, log) {
  show(`${tag} /v1>=400`, log.bad);
  show(`${tag} console errors`, log.errors);
  log.bad.length = 0;
  log.errors.length = 0;
}
