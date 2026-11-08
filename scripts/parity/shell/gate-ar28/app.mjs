// Gate AR-28 (auth-no-module) round 1, app side. The role matrix is code, so the page is loaded with a Playwright
// route that rewrites the Vite-served `/src/features/auth/permissions.ts`: `landingModule` returns null for OPERATOR
// only (every other role keeps its real landing). `--slow-logout` also delays the logout request 1.5 s inside the
// served `authApi.ts` (a slow network), to check a sign-in that follows the blocked one.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-ar28/app.mjs [width]
import { chromium } from '@playwright/test';
import { APP_URL } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function newPage({ empty = true, slowLogout = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (empty) {
    await context.route(/\/src\/features\/auth\/permissions\.ts/, async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace(
        'export function landingModule(role) {',
        'export function landingModule(role) { if (role === "OPERATOR") return null;',
      );
      await route.fulfill({ response: res, body });
    });
  }
  if (slowLogout) {
    await context.route(/\/src\/features\/auth\/api\/authApi\.ts/, async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace(
        'logout: () => apiCommand(',
        'logout: () => new Promise((r) => setTimeout(r, 1500)).then(() => apiCommand(',
      ).replace(/(withCredentials: true\s*\}\))(,\s*forgotPassword)/, '$1)$2');
      await route.fulfill({ response: res, body });
    });
  }
  const p = await context.newPage();
  p.authCalls = [];
  p.on('request', (r) => { if (/\/auth\//.test(r.url())) p.authCalls.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  return p;
}
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toaster] [role="alert"],[data-toaster] [role="status"]')].map((t) => {
  const c = getComputedStyle(t); const r = t.getBoundingClientRect();
  const ic = t.querySelector('span'); const bar = [...t.querySelectorAll('span')].find((s) => getComputedStyle(s).height === '3px');
  return { role: t.getAttribute('role'), text: t.innerText.replace(/\n/g, ' | '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), borderStart: c.borderLeftColor, icon: ic && getComputedStyle(ic).backgroundColor, bar: bar && `${getComputedStyle(bar).animationDuration} ${getComputedStyle(bar).animationName}` };
}));
const state = (p) => p.evaluate(() => ({
  path: location.pathname,
  from: history.state?.usr?.from ?? null,
  inputs: [...document.querySelectorAll('input')].filter((i) => i.offsetParent).map((i) => ({ type: i.type, value: i.value })),
  button: (() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Daxil ol'); if (!b) return null; const c = getComputedStyle(b); return { disabled: b.disabled, busy: b.getAttribute('aria-busy'), bg: c.backgroundColor, opacity: c.opacity }; })(),
  callout: [...document.querySelectorAll('form [role="alert"], form .text-danger')].map((e) => e.innerText),
  signedOutMarker: localStorage.getItem('shoomla.signed-out'),
  mockRefreshCookie: sessionStorage.getItem('shoomla.mock.refresh-cookie') !== null,
  header: document.querySelector('header')?.innerText.split('\n').filter(Boolean).slice(0, 6) ?? null,
}));
/** Opens a path and waits for the login form; one reload when a fresh context stalls on the first load. */
async function open(p, path) {
  for (let i = 0; i < 2; i++) {
    await p.goto(APP_URL + path);
    try { await p.getByLabel("E-poçt").waitFor({ timeout: 15000 }); return; } catch { if (i) throw new Error("login form did not show"); }
  }
}
async function signIn(p, email) {
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
}
async function toastLife(p) {
  const t0 = Date.now();
  await p.waitForSelector('[data-toaster] [role]', { timeout: 5000 });
  await p.waitForSelector('[data-toaster] [role]', { state: 'detached', timeout: 10000 });
  return Date.now() - t0;
}

try {
  // A1-A5: the blocked role on /login.
  let p = await newPage();
  await open(p, `/login`);
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(600);
  show('A1 blocked: screen', await state(p));
  show('A1 toasts', await toasts(p));
  show('A1 auth calls', p.authCalls);
  // Second attempt within 1.5 s of the first toast, then a third after 2 s.
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(400);
  show('A2 second attempt <1.5 s: toasts', (await toasts(p)).length);
  await p.waitForTimeout(2000);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(600);
  show('A3 third attempt after 2 s: toasts / screen', [(await toasts(p)).length, await state(p)]);
  show('A3 auth calls', p.authCalls);
  await p.reload();
  await p.waitForTimeout(1500);
  show('A4 after reload', await state(p));
  // Sign in as the owner on the same page: lands, the old toasts gone or not.
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(1200);
  show('A5 sahib after: screen', await state(p));
  await p.context().close();

  // A6 toast life (a fresh page, one toast).
  p = await newPage();
  await open(p, `/login`);
  await signIn(p, 'operator@shoomla.az');
  show('A6 toast life ms', await toastLife(p));
  await p.context().close();

  // A7 deep link while signed out: /finance?tab=cash → /login (from) → blocked role → then the owner.
  p = await newPage();
  await open(p, `/finance?tab=cash`);
  show('A7a deep link', await state(p));
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(800);
  show('A7b blocked with from', await state(p));
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  show('A7c owner after', { path: await p.evaluate(() => location.pathname + location.search) });
  await p.context().close();

  // A8 slow logout: the owner signs in while the blocked attempt's logout is still in flight.
  p = await newPage({ slowLogout: true });
  await open(p, `/login`);
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(300);
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(700);
  show('A8a owner signed in, logout pending', await state(p));
  await p.waitForTimeout(2500);
  show('A8b after the late logout', await state(p));
  show('A8 auth calls', p.authCalls);
  await p.reload();
  await p.waitForTimeout(1500);
  show('A8c after reload', await state(p));
  await p.context().close();

  // A9 every demo role without the rewrite: landing path.
  for (const em of ['sahib', 'yeni', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis']) {
    p = await newPage({ empty: false });
    await open(p, `/login`);
    await signIn(p, `${em}@shoomla.az`);
    await p.waitForTimeout(1500);
    const s = await state(p);
    show(`A9 ${em}@`, { path: s.path, toasts: (await toasts(p)).map((t) => t.text), h1: await p.evaluate(() => document.querySelector('main h1')?.innerText ?? null) });
    await p.context().close();
  }
  // A10 a «from» the normal role may see: operator deep link to /materials.
  p = await newPage({ empty: false });
  await open(p, `/materials`);
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(1500);
  show('A10 operator from /materials', { path: await p.evaluate(() => location.pathname) });
  await p.context().close();
} finally {
  await browser.close();
}
