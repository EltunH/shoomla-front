// S3 group AU (registry parties leftovers, farm switcher, auth / shell) step 1: shared prototype helpers on top of the
// LF helpers (`../s3-lf/lf-lib.mjs`: owner-data seed, `openAs`, `toasts`, `styleOf`). Writes a script makes stay in
// the throw-away browser context; the owner data file is never written. Prototype at http://127.0.0.1:8090.
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL, LOGINS, openAs, toasts, styleOf, show, wait } from '../s3-lf/lf-lib.mjs';

export { chromium, PROTO_URL, LOGINS, openAs, toasts, styleOf, show, wait };

/** One labelled step; a failure is printed and the script goes on. */
export const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

/** The owner data as the localStorage seed (same shape as lf-lib's). */
export function ownerSeed() {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
}

/**
 * A prototype page on the login screen, seeded, not signed in. `patch(stores)` edits the parsed stores
 * (`stores['agriUserData.v1']`, `stores['saPlatform.v1']`) before the first load; only this context sees it.
 */
export async function loginPage(browser, width, patch) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  let seed = ownerSeed();
  if (patch) {
    const stores = Object.fromEntries(Object.entries(seed).map(([k, v]) => { try { return [k, JSON.parse(v)]; } catch { return [k, v]; } }));
    patch(stores);
    seed = Object.fromEntries(Object.entries(stores).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  }
  await context.addInitScript((s) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  p.on('dialog', async (d) => { console.log(`BROWSER ${d.type()} dismissed: ${d.message()}`); await d.dismiss(); });
  await p.goto(PROTO_URL);
  await wait(p, 1200);
  return p;
}

/** Fill the login form and press «Daxil ol». */
export async function signIn(p, email, password) {
  const inputs = p.locator('input');
  await inputs.nth(0).fill(email);
  if (password !== undefined) await inputs.nth(1).fill(password);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 900);
}

/** The top dimmed overlay's card: box, text, inputs (value / placeholder / maxLength / inputMode), buttons with colours. */
export const dialog = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((d) => { const c = getComputedStyle(d); return c.position === 'fixed' && /rgba\(15, 23, 42, 0\.(3|4|5)\d*\)/.test(c.backgroundColor) && d.getBoundingClientRect().width > 300; }).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild;
  if (!card) return null;
  const r = card.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    inputs: [...card.querySelectorAll('input, textarea, select')].map((i) => `${i.tagName.toLowerCase()}:${i.type || ''}=${i.value}|ph=${i.placeholder || ''}|max=${i.maxLength}|mode=${i.inputMode || ''}`),
    buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => { const s = getComputedStyle(b); return `${b.innerText.trim() || b.title || 'x'}|${s.backgroundColor}|${s.cursor}`; }),
  };
});

/** Reyestr sub-section (P:8605: a click on the active Reyestr row folds the sub-nav, so it is clicked only when needed). */
export async function goReg(p, width, sub) {
  const phone = width < 820;
  if (phone) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  const onReg = (await p.locator('main').innerText()).includes('Reyestr ·');
  if (!onReg) { await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await wait(p, 700); }
  await p.locator('aside div', { hasText: new RegExp(`^${sub}$`) }).last().click();
  await wait(p, 700);
}

/** Close the top dialog by its last visible «Ləğv et» / «İmtina» / × button. */
export async function closeDialog(p) {
  const b = p.locator('button:visible', { hasText: /^(Ləğv et|İmtina|Aydındır|Bağla)$/ }).last();
  if (await b.count()) { await b.click(); await wait(p, 300); return; }
  await p.locator('button:visible:has(i[data-lucide="x"]), button:visible:has(svg[data-lucide="x"])').last().click().catch(() => {});
  await wait(p, 300);
}

/** Main area lines. */
export const mainLines = (p, n = 60) => p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
