// Gate BG1b round 2: shared helpers of the r2 checkers (app on :5173 only; the mock lives in the page, so every
// section signs in on one page and moves with client navigation). Run every checker through ./both.mjs.
export { start, show, wait, toasts, toastAfter, clearToasts, dlg, pickFarm, financeTab, cardByName, rowByName } from '../../../s3-rc/rcx-lib.mjs';
export { launchLocked } from '../lock.mjs';
export { recordWrites, writes, resetWrites, archiveFarm, mainLines, noSideScroll } from '../fix-r1/lib.mjs';
import { show, wait } from '../../../s3-rc/rcx-lib.mjs';

export const width = Number(process.argv[2] ?? 1280);
export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

/** Sign out, then in as `email` on the same page (the page's mock keeps its writes). */
export async function signOutIn(page, email) {
  if (width < 768) {
    const b = page.getByRole('button', { name: 'Menyunu aç' });
    if (await b.isVisible().catch(() => false)) { await b.click(); await wait(page, 400); }
  }
  await page.getByRole('button', { name: 'Çıxış' }).last().click();
  await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(page, 1800);
}

/** Client navigation (a goto would reset the page's mock). */
export async function go(page, path) {
  await page.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(page, 1600);
}

/** /v1 answers >= 400 since the last call (refresh excluded). */
export function track(page) {
  const bad = [];
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  return () => bad.splice(0);
}

/** Visible delete / void / cancel controls in `root` (main or the last dialog): their names. */
export const deletes = (page, root = 'main') => page.evaluate((sel) => {
  const scope = sel === 'dialog' ? [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1) : document.querySelector('main');
  if (!scope) return [];
  return [...scope.querySelectorAll('button, [role=menuitem]')].filter((b) => b.getClientRects().length)
    .map((b) => (b.getAttribute('aria-label') || b.getAttribute('title') || b.innerText).trim())
    .filter((n) => /^Sil\b|Sil \(|ləğv|Ləğv|silinsin|Sil ·|^×$|Arxivlə|arxivlə/.test(n) && !/^Ləğv et$/.test(n));
}, root);

/** Visible lines of main holding `re`. */
export const linesWith = (page, re) => page.evaluate(([src, flags]) => {
  const rx = new RegExp(src, flags);
  return (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => rx.test(t));
}, [re.source, re.flags]);

/** Opens a role's permission editor on the current farm and clicks the named controls (switch or level button). */
export async function setRole(page, role, clicks) {
  await go(page, '/registry/users');
  await page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${role}` }).click();
  const modal = page.getByRole('dialog', { name: `Rol icazələri — ${role}` });
  await modal.waitFor({ timeout: 8000 });
  for (const name of clicks) {
    const sw = modal.getByRole('switch', { name });
    if (await sw.count()) { await sw.click(); await wait(page, 800); show(`${role} ${name}`, await sw.getAttribute('aria-checked')); }
    else { await modal.getByRole('button', { name }).click(); await wait(page, 800); show(`${role} ${name}`, 'clicked'); }
  }
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(page, 400);
}
