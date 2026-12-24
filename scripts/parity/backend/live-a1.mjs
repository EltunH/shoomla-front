// Live run of slice A1 (docs/backend/sync-2026-12/a1.md) against the local real backend: sign-in, REFRESH_RETRY, password
// links, users, roles, money right, suspended customer. Writes to the track's demo organisation (seed-users.mjs, track a)
// under names of this run, and suspends only an organisation it creates itself.
// Usage: node scripts/parity/backend/live-a1.mjs [appUrl]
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
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${seen === '' ? '' : ` :: ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** One API call; the auth routes' throttle (10 a minute per address, shared with the other tracks) is waited out. */
async function api(method, path, body, headers = {}) {
  for (;;) {
    const res = await fetch(V1 + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 429 && !json.error?.rule) {
      await sleep((Number(res.headers.get('Retry-After') ?? 60) + 1) * 1000);
      continue;
    }
    return { status: res.status, data: json.data, error: json.error, headers: res.headers };
  }
}
const must = ({ status, data, error }, what) => {
  if (status >= 400) throw new Error(`${what}: ${status} ${JSON.stringify(error)}`);
  return data;
};
const callerOf = (token) => (method, path, body) => api(method, path, body, { Authorization: `Bearer ${token}` });
const signIn = (email) => api('POST', '/auth/login', { email, password: PASSWORD });
const backendEnv = (key) =>
  process.env[key] ??
  readFileSync(`${BACKEND_DIR}/.env`, 'utf8')
    .split(/\r?\n/)
    .find((line) => line.startsWith(`${key}=`))
    .slice(key.length + 1);
const tokenOf = (url) => new URL(url).searchParams.get('token');

const platform = callerOf(
  must(
    await api('POST', '/platform/auth/login', {
      email: backendEnv('SUPER_ADMIN_EMAIL'),
      password: backendEnv('SUPER_ADMIN_PASSWORD'),
    }),
    'platform login',
  ).accessToken,
);

const browser = await chromium.launch();
try {
  /** A browser context with its API answers, contract errors and page errors recorded. */
  async function open(farmId) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    context.setDefaultTimeout(15_000);
    context.setDefaultNavigationTimeout(90_000); // the first load compiles
    await context.addInitScript((chosen) => {
      if (chosen) localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: chosen }, version: 1 }));
    }, farmId ?? null);
    const page = await context.newPage();
    const calls = [];
    const problems = [];
    page.on('response', async (res) => {
      if (!res.url().startsWith(V1)) return;
      const call = { at: Date.now(), method: res.request().method(), path: res.url().slice(V1.length), status: res.status() };
      calls.push(call);
      const json = await res.json().catch(() => null);
      Object.assign(call, { data: json?.data, error: json?.error, sent: res.request().postData() });
      if (res.status() >= 400 && !call.path.startsWith('/auth/'))
        problems.push(`${call.method} ${call.path.split('?')[0]} ${call.status} ${json?.error?.rule ?? json?.error?.message ?? ''}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('does not match the contract')) problems.push(`CONTRACT ${msg.text().slice(0, 300)}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror ${String(error).split('\n')[0]}`));
    const login = async (email, password = PASSWORD) => {
      if (!page.url().endsWith('/login')) await page.goto(`${APP}/login`);
      await page.locator('input[type=email]').fill(email);
      await page.locator('input[type=password]').fill(password);
      for (;;) {
        const [res] = await Promise.all([
          page.waitForResponse((answer) => answer.url() === `${V1}/auth/login`),
          page.locator('button[type=submit]').click(),
        ]);
        if (res.status() !== 429) return (await res.json()).data?.accessToken ?? null;
        await sleep((Number(res.headers()['retry-after'] ?? 60) + 1) * 1000);
      }
    };
    const go = async (path) => {
      await page.evaluate((to) => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, path);
      await page.waitForLoadState('networkidle');
    };
    const sees = (text) =>
      page
        .getByText(text, { exact: false })
        .first()
        .waitFor({ timeout: 12_000 })
        .then(() => true)
        .catch(() => false);
    /** Takes the recorded problems that match, so an expected refusal does not fail the run. */
    const expected = (pattern) => {
      const at = problems.findIndex((line) => pattern.test(line));
      return at >= 0 && problems.splice(at, 1).length === 1;
    };
    return { context, page, calls, problems, login, go, sees, expected };
  }

  // ---- 1. sign-in ----
  const guest = await open();
  await guest.login('sahib.a@shoomla.az', 'yanlis-parol');
  check('1.1 a wrong password: the generic text', await guest.sees(t('auth.invalidCredentials')));
  const owner = callerOf(await guest.login('sahib.a@shoomla.az'));
  await guest.page.waitForURL((url) => !url.pathname.startsWith('/login'));
  check('1.2 the Sahib lands on the dashboard', new URL(guest.page.url()).pathname === '/', guest.page.url());
  await guest.page.reload();
  await guest.page.waitForLoadState('networkidle');
  check('1.3 a reload keeps the session', !guest.page.url().includes('/login'), guest.page.url());
  await guest.page.getByRole('button', { name: t('auth.logout') }).first().click();
  await guest.page.waitForURL(/\/login/);
  await guest.page.reload();
  await guest.page.waitForLoadState('networkidle');
  check('1.4 «Çıxış», then a reload: still signed out', guest.page.url().includes('/login'));
  check('1.5 no unexpected answer on the sign-in screens', guest.problems.length === 0, guest.problems);
  await guest.context.close();

  const farms = must(await owner('GET', '/farms?limit=100'), 'farms');
  const farm = farms.find((item) => item.name === 'Demo Bağı');
  const farm2 = farms.find((item) => item.name === 'Demo Bağı 2');

  // ---- 2. REFRESH_RETRY: a rotated cookie, its three grace answers spent, then the app starts with it ----
  {
    const cookieOf = (answer) => answer.headers.getSetCookie()[0].split(';')[0];
    await sleep(61_000); // a free throttle window: the seven calls must fall inside the 10 s grace
    const signed = await signIn('sahib.a@shoomla.az');
    const old = cookieOf(signed);
    const refresh = () => api('POST', '/auth/refresh', undefined, { Cookie: old });
    const app = await open(farm.id);
    const [name, value] = old.split(/=(.*)/s);
    const place = (cookie) => app.context.addCookies([{ name, value: cookie, domain: 'localhost', path: '/', httpOnly: true }]);
    const rotated = await refresh();
    const next = cookieOf(rotated).split(/=(.*)/s)[1];
    const grace = [await refresh(), await refresh(), await refresh()];
    check('2.1 one rotation and three grace answers without a cookie', grace.every((item) => item.status === 200 && item.headers.getSetCookie().length === 0), grace.map((item) => item.status));
    await place(value);
    const answers = [];
    app.page.on('response', async (res) => {
      if (res.url() !== `${V1}/auth/refresh`) return;
      answers.push({ at: Date.now(), status: res.status(), wait: Number(res.headers()['retry-after'] ?? 0) });
      // What the tab that rotated the cookie did: the browser now holds the successor.
      if (answers.length === 1) {
        await app.context.clearCookies();
        await place(next);
      }
    });
    await app.page.goto(`${APP}/orchards`);
    const signedIn = await app.page
      .getByRole('button', { name: t('auth.logout') })
      .first()
      .waitFor({ timeout: 30_000 })
      .then(() => true)
      .catch(() => false);
    const [first, second] = answers;
    check('2.2 the app gets 401 REFRESH_RETRY with Retry-After', first?.status === 401 && first.wait > 0, answers);
    check('2.3 it waits that long, refreshes again and is signed in', signedIn && second?.status === 200 && second.at - first.at >= first.wait * 1000 - 50, second && `${second.at - first.at} ms`);
    await app.context.close();
  }

  // ---- 3. roles ----
  const panel = await open(farm.id);
  const { page } = panel;
  await panel.login('sahib.a@shoomla.az');
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  const dialog = () => page.getByRole('dialog').last();
  // A dialog with a write in flight ignores Escape.
  const close = async () => {
    for (let tries = 0; tries < 20 && (await page.getByRole('dialog').count()) > 0; tries += 1) {
      await page.keyboard.press('Escape');
      await sleep(300);
    }
  };
  const toUsers = async () => {
    await panel.go('/registry/users');
    await page.getByRole('table', { name: t('registry.users.card') }).waitFor();
  };
  await toUsers();
  const roleName = `QA Rol ${RUN}`;
  await page.getByRole('button', { name: t('registry.roles.add'), exact: true }).click();
  await dialog().getByLabel(new RegExp(`^${t('registry.roles.nameLabel')}`)).fill(roleName);
  await dialog().getByRole('button', { name: /^(Yadda saxla|Əlavə et|Yarat)/ }).click();
  await page.getByRole('button', { name: `${t('registry.roles.edit')}: ${roleName}` }).waitFor();
  const custom = must(await owner('GET', '/roles'), 'roles').find((row) => row.customRole?.name === roleName);
  check('3.1 «Yeni rol» is on the server, base VIEWER', custom?.role === 'VIEWER', custom?.customRole);
  const roleId = custom.customRole.id;
  const roleRow = async () => must(await owner('GET', `/roles?farmId=${farm.id}`), 'matrix').find((row) => row.role === roleId);

  await page.getByRole('button', { name: `${t('registry.roles.edit')}: ${roleName}` }).click();
  const level = (module, key) =>
    dialog().getByRole('button', { name: `${t(`shell.nav.${module}`)}: ${t(`registry.roles.options.${key}`)}` });
  const flip = (module, key) => dialog().getByRole('switch', { name: `${t(`shell.nav.${module}`)}: ${t(`registry.roles.toggles.${key}`)}` });
  const written = (path) => page.waitForResponse((res) => res.request().method() === 'PUT' && res.url().endsWith(path));
  check('3.2 the Reyestr switches are locked at «Görmür»', await flip('registry', 'SET_SALARY').isDisabled());
  await level('finance', 'VIEW').click();
  check('3.3 Finance without money: refused in words', await panel.sees(t('registry.roles.errors.moneyOff')));
  await Promise.all([written('/toggles/SEE_MONEY'), flip('finance', 'SEE_MONEY').click()]);
  await Promise.all([written('/modules/finance'), level('finance', 'VIEW').click()]);
  await Promise.all([written('/modules/registry'), level('registry', 'VIEW').click()]);
  await Promise.all([written('/toggles/SET_SALARY'), flip('registry', 'SET_SALARY').click()]);
  await Promise.all([written('/modules/registry'), level('registry', 'NONE').click()]);
  await sleep(300);
  let row = await roleRow();
  const on = (key, module) => row.toggles.find((item) => item.key === key && item.module === module)?.on;
  check('3.4 levels and switches read back; Reyestr «Görmür» took the salary switch off', row.modules.finance === 'VIEW' && row.modules.registry === 'NONE' && on('SEE_MONEY', 'finance') === true && on('SET_SALARY', 'registry') === false, row.modules);
  await close();

  // ---- 4. users ----
  const openNew = () => page.getByRole('button', { name: t('registry.users.primary') }).click();
  const field = (key) => dialog().getByLabel(new RegExp(`^${t(`registry.users.form.${key}`).replace(/[()]/g, '\\$&')}`));
  const saveForm = () => dialog().getByRole('button', { name: /^(Yadda saxla|Əlavə et|Yarat)/ }).click();
  const userRow = async (id) => must(await owner('GET', `/users/${id}`), 'user');
  const staff = must(await owner('POST', '/employees', { clientUuid: randomUUID(), farmId: farm.id, name: `QA İşçi ${RUN}`, position: 'Bağban', gender: 'MALE', salary: 50_000 }), 'employee');
  await page.reload();
  await toUsers();

  const name = `QA İstifadəçi ${RUN}`;
  const email = `qa.${RUN}@shoomla.az`;
  await openNew();
  await field('name').fill(name);
  await field('email').fill(email);
  await dialog().getByRole('checkbox', { name: 'Demo Bağı', exact: true }).check();
  await dialog().getByRole('checkbox', { name: 'Demo Bağı 2', exact: true }).check();
  await dialog().getByLabel(/^Demo Bağı — rol/).selectOption(roleId);
  await dialog().getByLabel(/^Demo Bağı 2 — rol/).selectOption('OPERATOR');
  await dialog().getByLabel(/^İşçi/).selectOption(staff.id);
  await field('note').fill('canlı yoxlama');
  const [createdAnswer] = await Promise.all([
    page.waitForResponse((res) => res.request().method() === 'POST' && res.url() === `${V1}/users`),
    saveForm(),
  ]);
  const created = (await createdAnswer.json()).data;
  check('4.1 «Yeni istifadəçi» 201', createdAnswer.status() === 201, created?.id ?? (await createdAnswer.text()));
  const toast = created.inviteSentAt
    ? t('registry.users.toast.created', { name, email })
    : t('registry.users.toast.createdNoMail', { name });
  check(`4.2 the toast says the truth about the mail (inviteSentAt ${created.inviteSentAt})`, await panel.sees(toast));
  let user = await userRow(created.id);
  const roleAt = (id) => user.farmRoles?.find((item) => item.farmId === id)?.role;
  check('4.3 read back: roles per farm (a created role by its id), person, note', roleAt(farm.id) === roleId && roleAt(farm2.id) === 'OPERATOR' && user.employee?.id === staff.id && user.note === 'canlı yoxlama' && user.email === email, { role: user.role, farmRoles: user.farmRoles, employee: user.employee });

  await openNew();
  await field('name').fill(name.toUpperCase());
  await field('email').fill(`qa2.${RUN}@shoomla.az`);
  await dialog().getByRole('checkbox', { name: t('registry.users.allFarms') }).check();
  await field('role').selectOption('VIEWER');
  await saveForm();
  check('4.4 a taken name is refused under «Ad Soyad»', await panel.sees(t('registry.users.form.nameTaken')));
  await field('name').fill(`QA İkinci ${RUN}`);
  await field('email').fill(email);
  await saveForm();
  check('4.5 a taken e-mail: its text', (await panel.sees(t('registry.users.form.emailTaken'))) && panel.expected(/POST \/users 422 3\.2\.5-email/));
  await field('email').fill(`qa2.${RUN}@shoomla.az`);
  await dialog().getByLabel(/^İşçi/).selectOption(staff.id);
  await saveForm();
  check('4.6 a person linked to another account: under «İşçi»', (await panel.sees(t('registry.users.form.employeeRefused'))) && panel.expected(/POST \/users 422/));
  await dialog().getByLabel(/^İşçi/).selectOption('');
  await saveForm();
  await dialog().waitFor({ state: 'detached' });

  const edit = (who) => page.getByRole('button', { name: `${t('common.actions.edit')}: ${who}`, exact: true }).click();
  await edit(name);
  await field('note').fill('');
  await dialog().getByLabel(/^Demo Bağı 2 — rol/).selectOption('AGRONOMIST');
  await saveForm();
  await dialog().waitFor({ state: 'detached' });
  user = await userRow(created.id);
  check('4.7 the edit read back: the other role, the note cleared, the person kept', roleAt(farm2.id) === 'AGRONOMIST' && roleAt(farm.id) === roleId && user.note === null && user.employee?.id === staff.id, user.farmRoles);
  check('4.8 no edit on the own row', (await page.getByRole('button', { name: /^Redaktə: Sahib Əliyev$/ }).count()) === 0);

  await edit(name);
  await dialog().getByRole('button', { name: t('registry.users.form.resend') }).click();
  const resend = created.inviteSentAt
    ? t('common.errors.rateLimited')
    : t('registry.users.toast.inviteNotSent', { email });
  check('4.9 «Dəvəti yenidən göndər»: the real result on screen', await panel.sees(resend), resend);
  panel.expected(/resend-invite 429/);
  await close();

  await page.getByRole('button', { name: t('registry.userPermissions.actionLabel', { name }) }).click();
  check('4.10 «Fərdi icazələr»: says the server has none yet (BR-185)', (await panel.sees(t('registry.userPermissions.notAvailable'))) && panel.expected(/GET \/users\/[^ ]+\/permissions 404/));
  await close();

  // The role is held: not deletable.
  await page.getByRole('button', { name: `${t('registry.roles.edit')}: ${roleName}` }).click();
  check('4.11 a role with a user has no «Rolu sil»', (await dialog().getByRole('button', { name: t('registry.roles.delete') }).count()) === 0 && (await panel.sees('rol silinə bilməz')));
  await close();

  // ---- 5. password link: the platform route stands in for the mail ----
  const orgId = (await owner('GET', '/auth/me')).data.orgId;
  const linkOf = async (org, id) => must(await platform('POST', `/platform/organizations/${org}/users/${id}/invite-link`), 'invite link').url;
  const link = await linkOf(orgId, created.id);
  check('5.1 the link opens our route', new URL(link).pathname === '/parol-teyin-et', new URL(link).pathname);
  const visitor = await open(farm.id);
  const setPassword = async (password) => {
    await visitor.page.getByLabel(new RegExp(`^${t('auth.setPassword.newPassword')}`)).fill(password);
    await visitor.page.getByLabel(new RegExp(`^${t('auth.setPassword.confirmPassword')}`)).fill(password);
    await visitor.page.getByRole('button', { name: t('auth.setPassword.submit') }).click();
  };
  await visitor.page.goto(`${APP}/parol-teyin-et?token=${encodeURIComponent(tokenOf(link))}`);
  await setPassword('a1'.repeat(40));
  check('5.2 a password over 72 bytes: the policy text, the link not spent', await visitor.sees(t('auth.setPassword.ruleMaxBytes')));
  await setPassword(PASSWORD);
  check('5.3 the password is set', await visitor.sees(t('auth.setPassword.doneTitle')));
  await visitor.page.goto(`${APP}/parol-teyin-et?token=${encodeURIComponent(tokenOf(link))}`);
  await setPassword(PASSWORD);
  check('5.4 the used link: «Link etibarsızdır»', await visitor.sees(t('auth.setPassword.invalidTitle')));

  // ---- 6. the new user: a created role with Finance «Baxır», money on, then off (F3) ----
  await visitor.login(email);
  await visitor.page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await visitor.go('/finance?tab=opex');
  check('6.1 the created role opens Maliyyə', new URL(visitor.page.url()).pathname === '/finance', visitor.page.url());
  await visitor.go('/registry/users');
  await visitor.page.waitForURL((url) => !url.pathname.startsWith('/registry'), { timeout: 8_000 }).catch(() => undefined);
  check('6.2 no Reyestr for it: sent away', !visitor.page.url().includes('/registry'), `${visitor.page.url()} ${(await visitor.page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)}`);
  row = await roleRow();
  must(await owner('PUT', `/roles/${roleId}/modules/finance/toggles/SEE_MONEY`, { farmId: farm.id, on: false, updatedAt: row.updatedAt }), 'money off');
  visitor.problems.length = 0;
  await visitor.page.reload();
  await visitor.page.waitForLoadState('networkidle');
  for (const tab of ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs']) {
    await visitor.go(`/finance?tab=${tab}`);
    await sleep(600);
  }
  check('6.3 Finance open, money off: no page error on the eight tabs', !visitor.problems.some((line) => line.startsWith('pageerror')), visitor.problems.filter((line) => line.startsWith('pageerror')));
  // The finance slice's (track C): what this role's Finance answers, not judged here.
  for (const line of new Set(visitor.problems)) console.log(`NOTE finance, Finance «Baxır» + money off: ${line}`);
  await toUsers();
  await page.reload();
  await toUsers();
  await page.getByRole('button', { name: `${t('registry.roles.edit')}: ${roleName}` }).click();
  await Promise.all([written('/toggles/SEE_MONEY'), flip('finance', 'SEE_MONEY').click()]);
  row = await roleRow();
  check('6.4 the editor shows the money switch there and turns it on', on('SEE_MONEY', 'finance') === true);
  await close();

  // ---- 7. account actions ----
  await edit(name);
  await dialog().getByRole('button', { name: t('registry.users.form.reset') }).click();
  await sleep(1500);
  const reset = panel.calls.findLast((call) => call.path.endsWith('/reset-password'));
  check('7.1 «Reset linki göndər» on an active account', reset?.status === 200, reset?.error);
  await dialog().getByRole('button', { name: t('registry.users.form.reset') }).click();
  check('7.2 again inside a minute: the rate text', (await panel.sees(t('common.errors.rateLimited'))) && panel.expected(/reset-password 429 3\.2\.4-link-interval/));
  await close();

  must(await owner('PUT', `/users/${created.id}/cash-permission`, { farmId: farm.id, pay: true, receive: false }), 'cash');
  must(await owner('PUT', `/users/${created.id}/period-lock-delegate`, { enabled: true }), 'delegate');
  await page.reload();
  await toUsers();
  const line = page.getByRole('row', { name: new RegExp(name) });
  check('7.3 the kassa cell shows the grant', /pul verir|verir/i.test(await line.innerText()), (await line.innerText()).replace(/\s+/g, ' ').slice(0, 160));
  await line.getByRole('switch').first().click();
  await dialog().getByRole('button', { name: t('registry.deactivate.confirm') }).click();
  await panel.sees(t('registry.users.toast.deactivated', { name }));
  user = await userRow(created.id);
  check('7.4 deactivated: status, cash grants and delegate gone', user.status === 'INACTIVE' && !user.periodLockDelegate && (user.cash ?? []).every((item) => !item.canPayOut && !item.canReceive), user.status);
  const refused = await open();
  await refused.login(email);
  check('7.5 its sign-in: the deactivated text', await refused.sees(t('auth.deactivated')));
  await refused.context.close();
  // Reads younger than the app's staleTime come from memory: wait it out, so the next screen asks the server.
  await sleep(30000 + 2_000);
  await visitor.go('/finance?tab=cash');
  await visitor.page.waitForURL(/\/login/, { timeout: 15_000 }).catch(() => undefined);
  check('7.6 its open tab goes to sign-in', visitor.page.url().includes('/login'), visitor.page.url());
  await visitor.context.close();
  await line.getByRole('switch').first().click();
  await panel.sees(t('registry.users.toast.activated', { name }));
  check('7.7 activated again', (await userRow(created.id)).status === 'ACTIVE');

  // ---- 8. a read-only role ----
  const viewerToken = must(await signIn('baxis.a@shoomla.az'), 'viewer').accessToken;
  const denied = await callerOf(viewerToken)('GET', '/users');
  check('8.1 the Baxış reads no users: 403', denied.status === 403, denied.error?.code);
  const viewer = await open(farm.id);
  await viewer.login('baxis.a@shoomla.az');
  await viewer.page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await viewer.go('/registry/users');
  check('8.2 no «Yeni istifadəçi» / «Yeni rol» for the Baxış', (await viewer.page.getByRole('button', { name: /^Yeni (istifadəçi|rol)$/ }).count()) === 0, viewer.page.url());
  check('8.3 no unexpected answer for the Baxış', viewer.problems.length === 0, viewer.problems.slice(0, 5));
  // The money switch off for the Baxış on both farms, every screen that reads it, then on again.
  const money = async (value) => {
    for (const item of [farm, farm2]) {
      const now = must(await owner('GET', `/roles?farmId=${item.id}`), 'matrix').find((each) => each.role === 'VIEWER');
      must(await owner('PUT', '/roles/VIEWER/modules/finance/toggles/SEE_MONEY', { farmId: item.id, on: value, updatedAt: now.updatedAt }), 'viewer money');
    }
  };
  const walk = async () => {
    const seen = {};
    for (const path of ['/', '/orchards', '/materials', '/field-work', '/machinery', '/audit', '/alerts']) {
      viewer.problems.length = 0;
      await viewer.go(path);
      await sleep(1200);
      seen[path] = [...viewer.problems];
      seen[`${path} text`] = (await viewer.page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
    }
    return seen;
  };
  const withMoney = await walk();
  await money(false);
  try {
    await viewer.page.reload();
    await viewer.page.waitForLoadState('networkidle');
    const without = await walk();
    for (const path of ['/', '/orchards', '/materials', '/field-work', '/machinery', '/audit', '/alerts']) {
      const fresh = without[path].filter((line) => !withMoney[path].includes(line));
      if (path === '/') check('8.4 the dashboard without money: «Məbləğlər gizlidir», no manat figure', without['/ text'].includes('gizli') && !/\d ₼/.test(without['/ text']), without['/ text'].slice(0, 260));
      check(`8.5 ${path} without money: no new contract, API or page error`, fresh.length === 0, fresh);
    }
  } finally {
    await money(true);
  }
  await viewer.context.close();

  // ---- 9. a suspended customer: an organisation of this run ----
  const org = must(
    await platform('POST', '/platform/organizations', { clientUuid: randomUUID(), name: `QA A1 ${RUN}`, owner: { name: 'QA Sahib', email: `qa.sahib.${RUN}@shoomla.az` } }),
    'organisation',
  );
  const ownId = org.organization.id;
  const first = org.inviteLink?.url ?? (await linkOf(ownId, org.owner.id));
  must(await api('POST', '/auth/reset-password', { token: tokenOf(first), password: PASSWORD }), 'set password');
  const customer = await open();
  const customerToken = await customer.login(`qa.sahib.${RUN}@shoomla.az`);
  await customer.page.waitForURL((url) => !url.pathname.startsWith('/login'));
  const last = await callerOf(customerToken)('POST', `/users/${org.owner.id}/deactivate`);
  check('9.1 the last Sahib stays: 409 LAST_OWNER', last.status === 409 && last.error?.code === 'LAST_OWNER', last.error?.rule);
  const reason = `Canlı yoxlama ${RUN}`;
  must(await platform('PATCH', `/platform/organizations/${ownId}/status`, { status: 'SUSPENDED', reason }), 'suspend');
  await customer.go('/orchards');
  await customer.go('/plantings');
  await customer.page.waitForURL(/\/login/, { timeout: 15_000 }).catch(() => undefined);
  check('9.2 the running session goes to sign-in with the suspended text and the reason', customer.page.url().includes('/login') && (await customer.sees(t('auth.suspended.title'))) && (await customer.sees(reason)), customer.page.url());
  await customer.login(`qa.sahib.${RUN}@shoomla.az`);
  check('9.3 a new sign-in says the same', (await customer.sees(t('auth.suspended.title'))) && (await customer.sees(reason)));
  await customer.context.close();

  // Roles an interrupted run left behind (the organisation holds at most 20).
  for (const item of must(await owner('GET', '/roles'), 'roles'))
    if (item.customRole?.name.startsWith('QA Rol ') && item.customRole.id !== roleId) await owner('DELETE', `/custom-roles/${item.customRole.id}`);

  // ---- 10. clean up through the UI: the role is free once its users moved ----
  await edit(name);
  await dialog().getByLabel(/^Demo Bağı — rol/).selectOption('AGRONOMIST');
  await saveForm();
  await dialog().waitFor({ state: 'detached' });
  await page.getByRole('button', { name: `${t('registry.roles.edit')}: ${roleName}` }).click();
  await dialog().getByRole('button', { name: t('registry.roles.delete') }).click();
  await dialog().getByRole('button', { name: t('registry.roles.deleteConfirm') }).click();
  await panel.sees(t('registry.roles.deleted', { role: roleName }));
  check('10.1 «Rolu sil» once no user holds it', !must(await owner('GET', '/roles'), 'roles').some((item) => item.customRole?.id === roleId));
  // This run's users and those an interrupted run left.
  const mine = must(await owner('GET', '/users?limit=100'), 'mine');
  for (const item of mine) if (item.name.startsWith('QA ') && item.active) must(await owner('POST', `/users/${item.id}/deactivate`), 'tidy');
  check('10.2 no unexpected answer, contract or page error in the Sahib session', panel.problems.length === 0, panel.problems);
} catch (error) {
  check(`the run stopped: ${String(error).split('\n').slice(0, 4).join(' | ')}`, false);
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
