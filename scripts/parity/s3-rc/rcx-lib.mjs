// Group RC pre-gate reader checks (rcx-*.mjs): shared app helpers. The shared dev server reloads the page whenever a
// file Tailwind scans changes (any repo file, docs and out/*.txt too: @tailwindcss/vite sends `full-reload`), and a
// reload resets the MSW data. So every page logs «RELOAD» on a main-frame navigation after login, and a run that
// printed one is void: write the output outside the repo while a script runs (copy it into out/ afterwards).
// Usage (library): import { start, show, wait, ... } from './rcx-lib.mjs'
import { chromium } from '../proto.mjs';

export { chromium };
export const APP = process.env.APP_URL ?? 'http://localhost:5173';
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
export const wait = (p, ms = 300) => p.waitForTimeout(ms);

/** A logged-in app page on `path`; client navigation only from here on (a goto or reload resets the mock). */
export async function start(browser, path, width, email = 'sahib@shoomla.az') {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto(APP + path);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  if (!p.url().includes(path.split('?')[0])) { await p.goto(APP + path); await p.waitForLoadState('networkidle'); }
  await wait(p, 800);
  // `load` fires only for a new document (a client route change is not one).
  p.on('load', () => console.log(`RELOAD (run void): ${p.url()}`));
  await p.evaluate(() => { window.__alive = 1; });
  return p;
}

/** True while the document of `start` is still the one loaded (no full reload since). */
export const alive = (p) => p.evaluate(() => window.__alive === 1).catch(() => false);

export const toasts = (p) => p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
/** Waits (max 8 s) until the toast stack is empty, so the next read sees only its own toast. */
export async function clearToasts(p) { for (let i = 0; i < 40 && (await toasts(p)).length; i += 1) await wait(p, 200); }
/** Waits up to 3 s for a toast, returns the stack. */
export async function toastAfter(p) { for (let i = 0; i < 15 && !(await toasts(p)).length; i += 1) await wait(p, 200); return toasts(p); }
export const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
export const btnInModal = (p, text) => dlg(p).getByRole('button', { name: text, exact: true });
export const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
export const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ has: p.locator('span:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
/** Text lines of `main` (or the last open dialog) matching `re`. */
export const lines = (p, re, scope = 'main') => p.evaluate(([src, flags, scope]) => {
  const rx = new RegExp(src, flags);
  const root = scope === 'dialog' ? [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).at(-1) : document.querySelector('main');
  return (root?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => rx.test(t));
}, [re.source, re.flags, scope]);

/** Sidebar link (phone: the menu first). */
export async function navTo(p, width, href) {
  if (width < 768) { await p.getByRole('button', { name: 'Menyunu aç' }).click(); await wait(p, 400); }
  await p.locator(`nav a[href="${href}"]:visible`).first().click();
  await wait(p, 900);
}
/** Reyestr › tab `segment` (phone: the section select). */
export async function registryTab(p, width, segment) {
  if (!p.url().includes('/registry')) await navTo(p, width, '/registry');
  if (width < 768) await p.locator('#registry-section').selectOption(segment);
  else await p.locator(`nav a[href="/registry/${segment}"]`).click();
  await wait(p, 800);
}
/** Maliyyə sub-tab by label (opens «Daha çox» first when the tab is hidden). */
export async function financeTab(p, width, label) {
  if (!p.url().includes('/finance')) await navTo(p, width, '/finance');
  const nav = p.locator('nav[aria-label]').filter({ has: p.locator('button[aria-pressed]') }).first();
  const btn = nav.getByRole('button', { name: label, exact: true });
  if (!(await btn.count())) { await nav.locator('button[aria-expanded]').first().click(); await wait(p, 400); }
  await btn.click(); await wait(p, 1000);
}
/** Header orchard switch. */
export async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
}
/** Switches a catalogue row (table at 1280, card at 390); an off switch passes the app's confirm. */
export async function toggleRow(p, width, name) {
  const sw = (width < 768 && (await cardByName(p, name).count()) ? cardByName(p, name) : rowByName(p, name)).getByRole('switch');
  await sw.click({ timeout: 8000 }); await wait(p, 400);
  const confirm = (await dlg(p).count()) ? await dlg(p).innerText() : null;
  if (await btnInModal(p, 'Deaktiv et').count()) { await btnInModal(p, 'Deaktiv et').click(); await wait(p, 600); }
  const out = { confirm: confirm?.replace(/\n+/g, ' | ') ?? null, title: await sw.getAttribute('title', { timeout: 5000 }).catch(() => '(switch gone)'), toast: await toasts(p), dialogLeft: (await dlg(p).count()) ? (await dlg(p).innerText()).replace(/\n+/g, ' | ') : null };
  await clearToasts(p);
  return out;
}
/** Opens a catalogue row's edit form (pencil at 1280, card button at 390). */
export async function openEdit(p, width, name) {
  // Some tabs keep a table on the phone (RC5 / RC6 `phoneTable`).
  if (width < 768 && (await cardByName(p, name).count())) await cardByName(p, name).getByRole('button', { name: 'Redaktə', exact: true }).click();
  else await rowByName(p, name).locator('button[title="Redaktə et"]').click();
  await wait(p, 500);
}
