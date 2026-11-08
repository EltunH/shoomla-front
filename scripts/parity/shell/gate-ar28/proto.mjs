// Gate AR-28 (auth-no-module) round 1, prototype side: sign-in of a role with every module at 0 (P:16728-16732).
// The owner's «Operator (briqadir)» row of cfgRolePerms is set to 0 for all 12 nav ids in the seed only (in memory),
// then resad@agroshefa.az (Operator (briqadir)) signs in. Usage:
// SHOOMLA_OWNER_DATA=<file> node scripts/parity/shell/gate-ar28/proto.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { PROTO_URL } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const NAV = ['dashboard', 'fermalar', 'ekmeler', 'emeliyyatlar', 'materiallar', 'maliyye', 'aqronom', 'goller', 'texnika', 'reyestr', 'xeberdarliqlar', 'audit'];
const ROLE = 'Operator (briqadir)';

const seed = (() => {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const user = typeof data['agriUserData.v1'] === 'string' ? JSON.parse(data['agriUserData.v1']) : data['agriUserData.v1'];
  user.cfgRolePerms = { ...(user.cfgRolePerms || {}), [ROLE]: Object.fromEntries(NAV.map((n) => [n, 0])) };
  data['agriUserData.v1'] = user;
  return Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
})();

const browser = await chromium.launch();
async function loginPage() {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((s) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.waitForTimeout(1500);
  return p;
}
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role="alert"],[role="status"]')].map((t) => {
  const c = getComputedStyle(t); const r = t.getBoundingClientRect();
  const bar = t.lastElementChild; const ic = t.firstElementChild;
  return { role: t.getAttribute('role'), text: t.innerText.replace(/\n/g, ' | '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), borderLeft: c.borderLeftColor, icon: ic && getComputedStyle(ic).backgroundColor, bar: bar && getComputedStyle(bar).animation };
}));
const state = (p) => p.evaluate(() => ({
  login: [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Daxil ol' && b.offsetParent),
  header: !!document.querySelector('header'),
  inputs: [...document.querySelectorAll('input')].filter((i) => i.offsetParent).map((i) => ({ type: i.type, value: i.value })),
  button: (() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Daxil ol'); if (!b) return null; const c = getComputedStyle(b); return { disabled: b.disabled, bg: c.backgroundColor, opacity: c.opacity, cursor: c.cursor }; })(),
  audit0: (() => { try { const u = JSON.parse(localStorage.getItem('agriUserData.v1')); return (u.userAudit || []).slice(0, 2).map((a) => [a.who, a.module, a.action, a.diff]); } catch { return 'n/a'; } })(),
}));
async function signIn(p, email) {
  const inputs = p.locator('input');
  await inputs.nth(0).fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
}

try {
  const p = await loginPage();
  show('P0 before', await state(p));
  await signIn(p, 'resad@agroshefa.az');
  await p.waitForTimeout(300);
  show('P1 no-module attempt: screen', await state(p));
  show('P1 toasts in DOM', await toasts(p));
  // Second attempt within 1.5 s (dropped as duplicate), then after 2 s.
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(200);
  show('P2 second attempt <1.5 s: screen', await state(p));
  await p.waitForTimeout(2000);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(200);
  show('P3 third attempt after 2 s: screen', await state(p));
  // Sign in as Sahib right after: the queued toast shows in the shell while it lives (4 s success / 6 s error).
  await signIn(p, 'sahib@agroshefa.az');
  await p.waitForTimeout(400);
  show('P4 sahib right after: toasts in the shell', await toasts(p));
  show('P4 header', await p.evaluate(() => document.querySelector('header')?.innerText.split('\n').filter(Boolean)));
  await p.waitForTimeout(4200);
  show('P5 toasts 4.6 s after the last attempt', await toasts(p));
  await p.reload();
  await p.waitForTimeout(1500);
  show('P6 after reload', await state(p));
  await p.context().close();

  // Normal roles still land (owner data): resad@ with the matrix untouched is covered by scripts/parity/shell/auth.mjs.
  for (const em of ['aqronom@agroshefa.az', 'test@agroshefa.az', 'qa-baxis@qa.az']) {
    const q = await loginPage();
    await signIn(q, em);
    await q.waitForTimeout(900);
    show(`P7 ${em}`, { login: (await state(q)).login, head: await q.evaluate(() => document.querySelector('main')?.innerText.split('\n').slice(0, 1)) });
    await q.context().close();
  }
} finally {
  await browser.close();
}
