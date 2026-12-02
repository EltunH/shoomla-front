// Gate BG6 checker D: Maliyyə «Silə bilər» (finance.DELETE, commit 5bddf3bc, owner Q580 a) gates every Maliyyə × for
// the Mühasib on Quba: × per tab and section before, after the Sahib switches it off in Reyestr › Sistem girişi &
// Rollar, and after switching it back on (one page, one mock); each time the mock's answer to a cancel / void of an
// unknown id (403 FORBIDDEN_SCOPE = refused by the toggle, 404 = passed the toggle; nothing is voided). Then the
// Menecer's purchase × on Sərmayə (Materiallar rights). Usage: node …/D/toggle.mjs <width> > <scratch>/D-toggle-<w>.txt
import { launch } from '../lock.mjs';
import { closeAll, go, open, show, step, text, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const browser = await launch();
const VOIDS = [
  'finance/events/x-gate/cancel',
  'payments/x-gate/cancel',
  'cash-operations/x-gate/cancel',
  'cash-counts/x-gate/void',
  'finance/opening-balances/x-gate/cancel',
  'finance/damage-entries/x-gate/cancel',
];
let auth = null;
async function signOutIn(p, email) {
  await closeAll(p);
  show(`open dialogs before sign-out (${email})`, await p.evaluate(() => document.querySelectorAll('[role=dialog],[role=alertdialog]').length));
  if (width < 768) {
    const b = p.getByRole('button', { name: 'Menyunu aç' });
    if (await b.isVisible().catch(() => false)) { await b.click(); await wait(p, 400); }
  }
  const out = p.locator('nav button:visible').filter({ hasText: /^\s*Çıxış\s*$/ });
  show(`sign-out buttons (${email})`, await out.count());
  await out.last().click();
  await wait(p, 1500);
  if (!(await p.getByLabel('E-poçt').count()))
    show('after sign-out', { url: p.url(), body: (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200) });
  await p.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(p, 1800);
}
const xCount = (p, scope = 'main') =>
  p.evaluate((scope) => {
    const dialogs = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length);
    const root = scope === 'dialog' ? dialogs.at(-1) : document.querySelector('main');
    return [...(root?.querySelectorAll('button') ?? [])].filter((b) => b.getClientRects().length && /border-danger-border/.test(b.className)).map((b) => b.getAttribute('aria-label') || b.title || b.innerText.trim()).filter(Boolean);
  }, scope);
async function accountant(p, tag) {
  const out = {};
  for (const tab of ['income', 'opex', 'capex', 'write-offs', 'cash']) {
    await go(p, `/finance?tab=${tab}`);
    out[tab] = (await xCount(p)).length;
  }
  await step(`${tag} opening`, async () => {
    await p.locator('main button[aria-pressed]').filter({ hasText: /^Alacaq — kənar/ }).first().click();
    await wait(p, 900);
    const ob = p.locator('main button').filter({ hasText: /İlkin qalıq/ }).first();
    if (!(await ob.count())) return (out.opening = 'no button');
    await ob.click();
    await wait(p, 1000);
    out.opening = await xCount(p, 'dialog');
    await closeAll(p);
  });
  // The mock's answer to each cancel / void of an unknown id, with the Mühasib's own token.
  out.api = await p.evaluate(async ({ voids, auth }) => {
    const res = [];
    for (const path of voids) {
      const r = await fetch(`http://localhost:3000/v1/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) }, body: JSON.stringify({ farmId: 'f1', reason: 'gate probe' }) });
      const j = await r.json().catch(() => null);
      res.push(`${path.split('/x-gate')[0]} ${r.status} ${j?.error?.code ?? ''}`);
    }
    return res;
  }, { voids: VOIDS, auth });
  out.token = !!auth;
  show(tag, out);
}
async function flip(p, tag) {
  await signOutIn(p, 'sahib@shoomla.az');
  await go(p, '/registry/users');
  await p.getByRole('button', { name: 'Rolun icazələrini redaktə et: Mühasib' }).click();
  await wait(p, 800);
  const modal = p.getByRole('dialog', { name: 'Rol icazələri — Mühasib' });
  const sw = modal.getByRole('switch', { name: 'Maliyyə: Silə bilər' });
  await sw.click();
  await wait(p, 900);
  show(`${tag} switch aria-checked`, await sw.getAttribute('aria-checked'));
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(p, 400);
}
try {
  const { page: p } = await open(browser, { email: 'muhasib@shoomla.az', path: '/finance', width });
  p.on('request', (r) => {
    const a = r.headers().authorization;
    if (a && r.url().includes('/v1/')) auth = a;
  });
  await go(p, '/finance?tab=income');
  show('auth header seen', !!auth);
  await step('before', () => accountant(p, 'muhasib before'));
  await step('off', () => flip(p, 'off'));
  await step('after off', async () => {
    await signOutIn(p, 'muhasib@shoomla.az');
    auth = null;
    await go(p, '/finance?tab=income');
    await accountant(p, 'muhasib toggle off');
  });
  await step('on', () => flip(p, 'on'));
  await step('after on', async () => {
    await signOutIn(p, 'muhasib@shoomla.az');
    auth = null;
    await go(p, '/finance?tab=income');
    await accountant(p, 'muhasib toggle on again');
  });
  // Menecer: purchase rows and their × on Məsrəf / Sərmayə.
  await step('menecer', async () => {
    await signOutIn(p, 'menecer@shoomla.az');
    for (const tab of ['opex', 'capex']) {
      await go(p, `/finance?tab=${tab}`);
      show(`menecer ${tab} ×`, await xCount(p));
      show(`menecer ${tab} MA rows`, await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 70)).filter((t) => /MA-/.test(t))));
    }
    const x = p.locator('main button[aria-label^="MA-"][aria-label$="— ləğv et"]').first();
    if (await x.count()) {
      await x.click();
      await wait(p, 1000);
      show('menecer capex MA void dialog', await text(p, 'dialog', 500));
      await closeAll(p);
    }
  });
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
