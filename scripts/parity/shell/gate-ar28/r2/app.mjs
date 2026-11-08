// Gate AR-28 (auth-no-module) round 2, app side: re-checks G-1 (green toast), G-4 (form locked while the refusal's
// logout runs) and looks for regressions of the lock. Same rewrite as round 1 (`landingModule` → null for OPERATOR
// only, served `permissions.ts`), plus the served `authApi.ts` logout waits on `window.__logoutGate()` when a run sets
// it (slow / failed / never-answering logout). Every other role keeps its real landing.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-ar28/r2/app.mjs [width]
import { chromium } from '@playwright/test';
import { APP_URL } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function newPage({ empty = true, gate = null } = {}) {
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
  await context.route(/\/src\/features\/auth\/api\/authApi\.ts/, async (route) => {
    const res = await route.fetch();
    const text = await res.text();
    const body = text
      .replace('logout: () => apiCommand(', 'logout: () => (window.__logoutGate ? window.__logoutGate() : Promise.resolve()).then(() => apiCommand(')
      .replace(/(withCredentials: true\s*\}\))(,\s*forgotPassword)/, '$1)$2');
    if (body === text) throw new Error('authApi rewrite did not apply');
    await route.fulfill({ response: res, body });
  });
  if (gate) await context.addInitScript(gate);
  const p = await context.newPage();
  p.authCalls = [];
  p.on('request', (r) => { if (/\/auth\//.test(r.url())) p.authCalls.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  p.on('pageerror', (e) => console.log(`pageerror: ${e.message}`));
  return p;
}
const SLOW = (ms) => `window.__logoutGate = () => new Promise((r) => setTimeout(r, ${ms}));`;
const FAIL = (ms) => `window.__logoutGate = () => new Promise((_, j) => setTimeout(() => j(new TypeError('Failed to fetch')), ${ms}));`;
const HANG = `window.__logoutGate = () => new Promise(() => {});`;

const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toaster] [role="alert"],[data-toaster] [role="status"]')].map((t) => {
  const c = getComputedStyle(t); const r = t.getBoundingClientRect();
  const ic = t.querySelector('span'); const bar = [...t.querySelectorAll('span')].find((s) => getComputedStyle(s).height === '3px');
  return { role: t.getAttribute('role'), text: t.innerText.replace(/\n/g, ' | '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), borderStart: c.borderInlineStartColor, icon: ic && getComputedStyle(ic).backgroundColor, glyph: ic && ic.innerText, bar: bar && `${getComputedStyle(bar).animationDuration} ${getComputedStyle(bar).animationName}` };
}));
const state = (p) => p.evaluate(() => ({
  path: location.pathname + location.search,
  from: history.state?.usr?.from ?? null,
  inputs: [...document.querySelectorAll('input')].filter((i) => i.offsetParent).map((i) => i.value),
  button: (() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Daxil ol'); if (!b) return null; const c = getComputedStyle(b); return { disabled: b.disabled, busy: b.getAttribute('aria-busy'), bg: c.backgroundColor, opacity: c.opacity, cursor: c.cursor }; })(),
  callout: [...document.querySelectorAll('form .bg-danger-tint')].map((e) => e.innerText),
  signedOutMarker: localStorage.getItem('shoomla.signed-out'),
  mockRefreshCookie: sessionStorage.getItem('shoomla.mock.refresh-cookie') !== null,
  header: document.querySelector('header')?.innerText.split('\n').filter(Boolean).slice(0, 4) ?? null,
  h1: document.querySelector('main h1, h1')?.innerText ?? null,
}));
async function open(p, path) {
  for (let i = 0; i < 2; i++) {
    await p.goto(APP_URL + path);
    try { await p.getByLabel('E-poçt').waitFor({ timeout: 15000 }); return; } catch { if (i) throw new Error('login form did not show'); }
  }
}
async function fill(p, email, password = 'demo1234') {
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill(password);
}
async function signIn(p, email, password) {
  await fill(p, email, password);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
}
/** Samples the submit button every 50 ms from now until it is enabled (or `max` ms). */
async function lockTrace(p, max) {
  return p.evaluate(async (maxMs) => {
    const t0 = performance.now(); const seen = [];
    const btn = () => [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Daxil ol');
    let firstLocked = null;
    while (performance.now() - t0 < maxMs) {
      const b = btn();
      const d = b ? b.disabled : 'gone';
      if (d === true && firstLocked === null) firstLocked = Math.round(performance.now() - t0);
      if (seen.length === 0 || seen[seen.length - 1].d !== d) seen.push({ t: Math.round(performance.now() - t0), d });
      if (d === false && firstLocked !== null) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    return seen;
  }, max);
}
const loginCalls = (p) => p.authCalls.filter((c) => c.endsWith('/login')).length;

try {
  // B1 G-1: the toast kind, colour, glyph, bar, life (default logout, no delay).
  let p = await newPage();
  await open(p, '/login');
  await signIn(p, 'operator@shoomla.az');
  await p.waitForSelector('[data-toaster] [role]', { timeout: 5000 });
  const t0 = Date.now();
  await p.waitForTimeout(500); // past the 0.28 s slide-in
  show('B1 toast', await toasts(p));
  await p.waitForSelector('[data-toaster] [role]', { state: 'detached', timeout: 10000 });
  show('B1 toast life ms (from first seen)', Date.now() - t0);
  show('B1 screen', await state(p));
  show('B1 auth calls', p.authCalls);
  await p.context().close();

  // B2 G-4: slow logout 2 s. Trace the lock, try click + Enter while locked, then the owner after the unlock.
  p = await newPage({ gate: SLOW(2000) });
  await open(p, '/login');
  await signIn(p, 'operator@shoomla.az');
  const trace = lockTrace(p, 6000);
  await p.waitForTimeout(400);
  show('B2a locked state', await state(p));
  await fill(p, 'sahib@shoomla.az');
  await p.getByRole('button', { name: 'Daxil ol' }).click({ force: true, timeout: 1000 }).catch((e) => console.log(`B2b click: ${e.message.split('\n')[0]}`));
  await p.getByLabel('Parol').press('Enter');
  await p.waitForTimeout(300);
  show('B2b login requests after click+Enter while locked (1 = only the refused one)', loginCalls(p));
  show('B2c lock trace', await trace);
  show('B2d after unlock', await state(p));
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  show('B2e owner signed in', await state(p));
  await p.waitForTimeout(3000);
  show('B2f owner 3 s later (still in)', await state(p));
  await p.reload();
  await p.waitForTimeout(2000);
  show('B2g owner after reload', await state(p));
  show('B2 auth calls', p.authCalls);
  await p.context().close();

  // B3 failed logout (rejects after 800 ms): the form unlocks, no session, reload stays out, the owner signs in.
  p = await newPage({ gate: FAIL(800) });
  await open(p, '/login');
  await signIn(p, 'operator@shoomla.az');
  show('B3a lock trace', await lockTrace(p, 4000));
  await p.waitForTimeout(200);
  show('B3b after failed logout', await state(p));
  show('B3b toasts', (await toasts(p)).map((t) => [t.role, t.text]));
  await p.reload();
  await p.waitForTimeout(2000);
  show('B3c reload', await state(p));
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  show('B3d owner', await state(p));
  await p.context().close();

  // B4 a logout that never answers: how long the form stays locked, and whether a reload frees it.
  p = await newPage({ gate: HANG });
  await open(p, '/login');
  await signIn(p, 'operator@shoomla.az');
  show('B4a trace for 10 s', await lockTrace(p, 10000));
  show('B4b at 10 s', await state(p));
  await p.reload();
  await p.waitForTimeout(2000);
  show('B4c reload', await state(p));
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  show('B4d owner after reload', await state(p));
  await p.context().close();

  // B5 leave the login page while the logout runs (forgot link, then back), then sign in the owner.
  p = await newPage({ gate: SLOW(4000) });
  await open(p, '/login');
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(300);
  await p.getByRole('link', { name: /unutmusunuz/i }).click();
  await p.waitForTimeout(400);
  show('B5a forgot page while logout pending', await state(p));
  await p.goBack();
  await p.waitForTimeout(600);
  show('B5b back while logout pending', await state(p));
  if (await p.getByLabel('E-poçt').count()) {
    await signIn(p, 'sahib@shoomla.az');
    await p.waitForTimeout(1200);
    show('B5c owner signed in', await state(p));
  }
  await p.waitForTimeout(4000);
  show('B5d after the late logout', await state(p));
  show('B5 auth calls', p.authCalls);
  await p.context().close();

  // B6 a protected path opened while the refusal's logout runs (the access token is still set until it settles).
  p = await newPage({ gate: SLOW(4000) });
  await open(p, '/login');
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(300);
  await p.evaluate(() => { history.pushState({}, '', '/field-work'); dispatchEvent(new PopStateEvent('popstate')); });
  await p.waitForTimeout(800);
  show('B6a /field-work while logout pending', await state(p));
  await p.waitForTimeout(4000);
  show('B6b after logout', await state(p));
  await p.context().close();

  // B7 deep link «from» across the refusal with a slow logout, then the owner.
  p = await newPage({ gate: SLOW(1500) });
  await open(p, '/finance?tab=cash');
  show('B7a deep link', await state(p));
  await signIn(p, 'operator@shoomla.az');
  await lockTrace(p, 4000);
  show('B7b after refusal', await state(p));
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(2000);
  show('B7c owner', await state(p));
  await p.context().close();

  // B8 invalid credentials (no rewrite): callout, button free; then a valid sign-in.
  p = await newPage({ empty: false });
  await open(p, '/login');
  await signIn(p, 'sahib@shoomla.az', 'yanlis');
  await p.waitForTimeout(1000);
  show('B8a wrong password', await state(p));
  await signIn(p, 'nobody@shoomla.az');
  await p.waitForTimeout(1000);
  show('B8b unknown e-mail', await state(p));
  await signIn(p, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  show('B8c then valid', await state(p));
  show('B8 toasts', (await toasts(p)).map((t) => t.text));
  await p.context().close();

  // B9 forgot-password link (no rewrite).
  p = await newPage({ empty: false });
  await open(p, '/login');
  await p.getByRole('link', { name: /unutmusunuz/i }).click();
  await p.waitForTimeout(800);
  show('B9 forgot link', await state(p));
  await p.context().close();

  // B10 every demo role without the rewrite (normal sign-in must never lock): landing path + no toast.
  for (const em of ['sahib', 'yeni', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis']) {
    p = await newPage({ empty: false });
    await open(p, '/login');
    await signIn(p, `${em}@shoomla.az`);
    await p.waitForTimeout(1500);
    const s = await state(p);
    show(`B10 ${em}@`, { path: s.path, button: s.button, toasts: (await toasts(p)).map((t) => t.text), h1: s.h1, logout: p.authCalls.filter((c) => c.endsWith('/logout')).length });
    await p.context().close();
  }
  // B11 operator deep link it may see (no rewrite).
  p = await newPage({ empty: false });
  await open(p, '/materials');
  await signIn(p, 'operator@shoomla.az');
  await p.waitForTimeout(1500);
  show('B11 operator from /materials', (await state(p)).path);
  await p.context().close();
} finally {
  await browser.close();
}
