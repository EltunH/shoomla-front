// Live run of the backend sync's code review, part A, against the local real backend: two customers entered one after the
// other in one browser tab, and a lost answer of a platform payment and of an employee. Every write goes to the two
// organisations this run creates. It never signs the administrator out (see live-a5.mjs).
// Usage: node scripts/parity/backend/live-cr-a.mjs [appUrl]
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5191';
const V1 = `${APP}/v1`;
const BACKEND_DIR = process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend';
const PASSWORD = 'demo1234';
const RUN = Date.now().toString(36).slice(-6);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const t = (key, vars = {}) =>
  key
    .split('.')
    .reduce((node, part) => node[part], az)
    .replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] ?? '');

let failed = 0;
const check = (name, ok, seen = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || seen === '' ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`);
};
const same = (name, seen, wanted) => check(name, JSON.stringify(seen) === JSON.stringify(wanted), { seen, wanted });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** Baku calendar day, `days` from today. */
const day = (days) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Baku' }).format(new Date(Date.now() + days * 86_400_000));
const dmy = (iso) => iso.split('-').reverse().join('.');

async function api(method, path, body, token) {
  for (;;) {
    const res = await fetch(V1 + path, {
      method,
      headers: { 'Content-Type': 'application/json', Origin: APP, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 429 && !json.error?.rule) {
      await sleep((Number(res.headers.get('Retry-After') ?? 60) + 1) * 1000);
      continue;
    }
    return { status: res.status, data: json.data, meta: json.meta, error: json.error };
  }
}
const must = ({ status, data, error }, what) => {
  if (status >= 400) throw new Error(`${what}: ${status} ${JSON.stringify(error)}`);
  return data;
};
const backendEnv = (key) =>
  process.env[key] ??
  readFileSync(`${BACKEND_DIR}/.env`, 'utf8')
    .split(/\r?\n/)
    .find((line) => line.startsWith(`${key}=`))
    .slice(key.length + 1);
const ADMIN = { email: backendEnv('SUPER_ADMIN_EMAIL'), password: backendEnv('SUPER_ADMIN_PASSWORD') };
const adminToken = must(await api('POST', '/platform/auth/login', ADMIN), 'platform login').accessToken;
const platform = async (method, path, body) => must(await api(method, `/platform${path}`, body, adminToken), `${method} ${path}`);

/** A customer with its owner's password set and one farm. */
async function customer(letter) {
  const name = `QA CR ${letter} ${RUN}`;
  const email = `qa.cr.${letter.toLowerCase()}.${RUN}@shoomla.az`;
  const made = await platform('POST', '/organizations', { clientUuid: randomUUID(), name, owner: { name: `Sahib ${letter}`, email }, phone: null, region: null });
  const link = JSON.stringify(made).match(/token=([^"&]+)/)?.[1] ?? made.invite?.token;
  must(await api('POST', '/auth/reset-password', { token: decodeURIComponent(link), password: PASSWORD }), 'set password');
  const token = must(await api('POST', '/auth/login', { email, password: PASSWORD }), 'owner login').accessToken;
  const farm = must(await api('POST', '/farms', { clientUuid: randomUUID(), name: `Bağ ${letter} ${RUN}` }, token), 'farm');
  const listed = await api('GET', `/platform/organizations?q=${encodeURIComponent(name)}`, undefined, adminToken);
  return { id: listed.data[0].id, name, token, farm };
}

const { session: busy } = await platform('GET', '/session');
if (busy) throw new Error(`another live support session of the administrator: ${busy.orgName}`);
const A = await customer('A');
const B = await customer('B');
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  context.setDefaultTimeout(20_000);
  context.setDefaultNavigationTimeout(90_000);
  const page = await context.newPage();
  const problems = [];
  const sent = [];
  page.on('request', (req) => {
    if (req.url().startsWith(V1)) sent.push({ path: req.url().slice(V1.length), body: req.postData() ?? '' });
  });
  page.on('response', async (res) => {
    if (!res.url().startsWith(V1) || res.status() < 400 || res.url().includes('/auth/refresh')) return;
    problems.push(`${res.request().method()} ${res.url().slice(V1.length).split('?')[0]} ${res.status()}`);
  });
  page.on('console', (msg) => {
    if (msg.text().includes('does not match the contract')) problems.push(`CONTRACT ${msg.text().slice(0, 300)}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror ${String(error).split('\n')[0]}`));
  const dialog = () => page.getByRole('dialog').first();
  const button = (name, root = page) => root.getByRole('button', { name, exact: true });
  const sees = (text, root = page) => root.getByText(text).first().waitFor({ timeout: 12_000 }).then(() => true, () => false);
  const settle = async () => {
    await page.waitForTimeout(900);
    await page.waitForLoadState('networkidle');
  };
  /** A page of the app without a reload: the memory of the tab is what the review is about. */
  const go = async (path) => {
    await page.evaluate((to) => {
      window.history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await settle();
  };
  const enter = async (org) => {
    await go(`/platform/customers/${org.id}`);
    await Promise.all([
      page.waitForResponse((res) => res.url().endsWith(`/organizations/${org.id}/session`) && res.request().method() === 'POST'),
      button(t('platform.profile.actions.enter')).click(),
    ]);
    await sees(/Shoomla dəstək ·/);
    await settle();
  };
  /** The next POST of `path` reaches the server; the browser never gets its answer. */
  const loseAnswer = async (path) => {
    const reached = [];
    await page.route(
      (url) => url.pathname.endsWith(path),
      async (route) => {
        if (route.request().method() !== 'POST' || reached.length) return route.fallback();
        reached.push('');
        const answer = await route.fetch();
        reached[0] = answer.status();
        return route.abort('connectionreset');
      },
    );
    return reached;
  };

  await page.goto(`${APP}/platform/login`);
  await page.locator('input[type=email]').fill(ADMIN.email);
  await page.locator('input[type=password]').fill(ADMIN.password);
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'));
  await settle();

  // ---- 1. customer A, browser Back, end, customer B
  await enter(A);
  await go('/land');
  await go('/registry/staff');
  check('1.1 the app shows customer A', (await page.locator('body').innerText()).includes(A.farm.name));
  // Back past the pages of the customer app to the panel.
  for (let i = 0; i < 6 && !page.url().includes('/platform/'); i += 1) {
    await page.goBack();
    await settle();
  }
  check('1.2 Back leads to the panel, the session is live', page.url().includes(`/platform/customers/${A.id}`) && (await platform('GET', '/session')).session?.orgId === A.id, page.url());
  await button(t('platform.session.end')).first().click();
  await dialog().getByRole('button', { name: t('platform.session.end') }).click();
  await dialog().waitFor({ state: 'detached' });
  await settle();
  same('1.3 the session of A is over', (await platform('GET', '/session')).session, null);
  sent.length = 0;
  await enter(B);
  const seen = [];
  for (const path of ['/', '/land', '/registry/staff', '/registry/users']) {
    if (path !== '/') await go(path);
    seen.push(await page.locator('body').innerText());
  }
  check('1.4 B’s farm on the pages', seen.some((text) => text.includes(B.farm.name)));
  check('1.5 nothing of A on any of them', !seen.some((text) => text.includes(A.farm.name) || text.includes(A.name) || text.includes('Sahib A')));
  const leaked = sent.filter(({ path, body }) => [A.id, A.farm.id].some((id) => path.includes(id) || body.includes(id)));
  same('1.6 no request carries an id of A', leaked, []);
  check(`1.7 (${sent.filter((item) => !item.path.startsWith('/platform')).length} requests of the customer app were looked at)`, sent.some((item) => item.path.includes(B.farm.id)));

  // ---- 2. an employee whose answer is lost, then the name changed
  await go('/registry/staff');
  await page.getByRole('button', { name: t('registry.catalog.newTitle.staff') }).first().click();
  const field = (text) => dialog().getByLabel(text);
  await field(/^Ad\b/).fill('Birinci');
  await field(/^Soyad/).fill(RUN);
  await field(/^Vəzifə/).fill('Bağban');
  await field(/^Aylıq maaş \(₼\)/).fill('600');
  await field(/^Ödəniş günləri/).fill('1-5');
  const staffLost = await loseAnswer('/employees');
  const add = button(t('common.actions.add'), dialog());
  await add.click();
  await settle();
  same('2.1 the server stored the first one', staffLost, [201]);
  await field(/^Ad\b/).fill('İkinci');
  await add.click();
  await dialog().waitFor({ state: 'detached' });
  const staff = must(await api('GET', `/employees?farmId=${B.farm.id}&limit=100`, undefined, B.token), 'employees');
  same('2.2 both are in the list, the second with its own name', staff.map((row) => [row.name, row.surname].filter(Boolean).join(' ')).sort(), [`Birinci ${RUN}`, `İkinci ${RUN}`].sort());
  await page.unrouteAll();

  // ---- 3. the end inside the customer app, then a payment whose answer is lost
  await button(t('platform.session.end')).first().click();
  await dialog().getByRole('button', { name: t('platform.session.end') }).click();
  await page.waitForURL('**/platform');
  await settle();
  await go(`/platform/customers/${B.id}`);
  await page.getByRole('tab', { name: t('platform.profile.tabs.licence'), exact: true }).click();
  await settle();
  const payments = async () => (await platform('GET', `/organizations/${B.id}/payments?limit=100`)).map((row) => row.amount).sort((a, b) => a - b);
  const amount = (value) => dialog().getByLabel(new RegExp(`^${t('platform.profile.payment.amount')}`)).fill(value);
  const savePayment = async () => {
    await button(t('platform.common.save'), dialog()).click();
    await settle();
  };
  await button(t('platform.profile.licence.recordPayment')).first().click();
  await amount('100');
  const paymentLost = await loseAnswer('/payments');
  await savePayment();
  same('3.1 the server stored the first one', [paymentLost, await payments()], [[201], [10_000]]);
  check('3.2 the form says it failed and stays', await sees(t('platform.profile.payment.failed'), dialog()));
  const behind = await page.locator('main').innerText();
  check('3.3 the stored payment shows behind the form', /(^|\s)100([.,]00)?\s₼/m.test(behind), behind.slice(-700));
  await amount('250');
  await savePayment();
  same('3.4 a changed amount is its own payment', await payments(), [10_000, 25_000]);
  await page.unrouteAll();
  await button(t('platform.profile.licence.recordPayment')).first().click();
  await amount('70');
  await loseAnswer('/payments');
  await savePayment();
  await savePayment();
  same('3.5 the same payment sent again is one record', await payments(), [7_000, 10_000, 25_000]);

  same('9.1 no refusal, no contract gap, no page error', problems, []);
} finally {
  await browser.close();
  const { session } = await platform('GET', '/session');
  if (session && [A.id, B.id].includes(session.orgId)) await platform('POST', `/organizations/${session.orgId}/sessions/${session.sessionId}/end`);
}
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);