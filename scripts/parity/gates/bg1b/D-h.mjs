// Gate BG1b round 1, checker D: shared helpers. `start()` takes the BG1b browser lock and arms an internal deadline
// (closes the browser and releases the lock itself, so an outer timeout never kills a run that holds the lock).
import { launchLocked } from './lock.mjs';

export const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
export const wait = (p, ms = 300) => p.waitForTimeout(ms);

export async function start(ms = 225000) {
  const browser = await launchLocked();
  const timer = setTimeout(async () => {
    console.log('DEADLINE reached: closing');
    try { await browser.close(); } finally { process.exit(2); }
  }, ms);
  timer.unref();
  return browser;
}

export async function pickFarm(page, name) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click({ timeout: 8000 });
  await page.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click({ timeout: 8000 });
  await wait(page, 800);
}

export function watch(page, bad, reqs, re = /\/v1\/(roles|custom-roles|users)/) {
  page.on('request', (r) => {
    if (re.test(r.url()) && r.method() !== 'GET') reqs.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`);
  });
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => m.type() === 'error' && bad.push(`console: ${m.text().slice(0, 160)}`));
}

export const toastsOf = (page) => page.locator('[data-toast]').allInnerTexts().catch(() => []);
export const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

/** The top dialog: box, title, texts, inputs, buttons with state. */
export const topDialog = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  const vis = (e) => e.getBoundingClientRect().width > 0;
  return {
    role: d.getAttribute('role'), name: d.getAttribute('aria-label') ?? d.querySelector('h2')?.innerText,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14),
    fields: [...d.querySelectorAll('input,select')].filter(vis).map((i) => i.tagName === 'SELECT' ? `select ${i.getAttribute('aria-label') ?? i.id}=${i.value}[${[...i.options].map((o) => o.text).join('/')}]` : `${i.type}=${i.value}|max=${i.maxLength}|ph=${i.placeholder}|${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`),
    buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? '(disabled)' : ''}|${getComputedStyle(b).backgroundColor}|${getComputedStyle(b).color}|${getComputedStyle(b).fontSize}`),
    errors: [...d.querySelectorAll('[role="alert"], [id$="-error"], .text-danger')].map((e) => e.innerText.trim()).filter(Boolean),
    active: `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? ''}`,
  };
});
