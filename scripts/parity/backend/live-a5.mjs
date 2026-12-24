// Live run of slice A5 (docs/backend/sync-2026-12/a5.md) against the local real backend: the platform panel. Every write goes
// to an organisation this run creates. It never signs the administrator out: that ends every platform token and support
// session of the administrator, also those of the other tracks' runs.
// Usage: node scripts/parity/backend/live-a5.mjs [appUrl]
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5191';
const V1 = `${APP}/v1`;
const BACKEND_DIR = process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend';
const PASSWORD = 'demo1234';
const RUN = Date.now().toString(36).slice(-6);
const NAME = `QA A5 ${RUN}`;
const OWNER_MAIL = `qa.a5.${RUN}@shoomla.az`;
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

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  context.setDefaultTimeout(15_000);
  context.setDefaultNavigationTimeout(90_000);
  const page = await context.newPage();
  const problems = [];
  const calls = [];
  const logs = [];
  const expected = new Set();
  const watch = (target) => {
    target.on('response', async (res) => {
      if (!res.url().startsWith(V1)) return;
      const path = res.url().slice(V1.length);
      calls.push(`${res.request().method()} ${path}`);
      if (res.status() < 400 || path.startsWith('/auth/refresh')) return;
      const json = await res.json().catch(() => null);
      const line = `${res.status()} ${json?.error?.rule ?? json?.error?.code ?? ''}`;
      if (!expected.has(line)) problems.push(`${res.request().method()} ${path.split('?')[0]} ${line}`);
    });
    target.on('console', (msg) => {
      logs.push(msg.text());
      if (msg.text().includes('does not match the contract')) problems.push(`CONTRACT ${msg.text().slice(0, 300)}`);
    });
    target.on('pageerror', (error) => problems.push(`pageerror ${String(error).split('\n')[0]}`));
  };
  watch(page);
  const sees = (text, root = page) =>
    root
      .getByText(text)
      .first()
      .waitFor({ timeout: 12_000 })
      .then(() => true, () => false);
  const dialog = () => page.getByRole('dialog').first();
  const button = (name, root = page) => root.getByRole('button', { name, exact: true });
  // A click's request starts after the next render, a search's after its debounce: let it start, then wait for its end.
  const settle = async () => {
    await page.waitForTimeout(700);
    await page.waitForLoadState('networkidle');
  };
  const gone = () => dialog().waitFor({ state: 'detached' });
  const nav = async (key) => {
    await page.getByRole('link', { name: new RegExp(`^${t(`platform.nav.${key}`)}`) }).first().click();
    await settle();
  };
  const tab = async (key) => {
    await page.getByRole('tab', { name: t(`platform.profile.tabs.${key}`), exact: true }).click();
    await settle();
  };
  const signInPlatform = async () => {
    for (;;) {
      await page.locator('input[type=email]').fill(ADMIN.email);
      await page.locator('input[type=password]').fill(ADMIN.password);
      const [res] = await Promise.all([
        page.waitForResponse((answer) => answer.url() === `${V1}/platform/auth/login`),
        page.locator('button[type=submit]').click(),
      ]);
      if (res.status() !== 429) return;
      await sleep((Number(res.headers()['retry-after'] ?? 60) + 1) * 1000);
    }
  };

  // ---- 1. sign-in
  expected.add('401 UNAUTHORIZED').add('429 RATE_LIMITED');
  await page.goto(`${APP}/platform/login`);
  await page.locator('input[type=email]').fill(`nobody.${RUN}@shoomla.az`);
  await page.locator('input[type=password]').fill('wrong-pass-1');
  await page.locator('button[type=submit]').click();
  await page.getByRole('alert').waitFor();
  const refusal = await page.getByRole('alert').innerText();
  check('1.1 a wrong sign-in says so', [t('platform.login.invalid'), t('common.errors.rateLimited')].includes(refusal), refusal);
  await signInPlatform();
  check('1.2 the panel opens', await sees(t('platform.overview.alertsTitle')));
  await settle();
  const stats = await platform('GET', '/statistics');
  check('1.3 the customer count is the API’s', (await page.locator('body').innerText()).includes(String(stats.organizations.total)));

  // ---- 2. create, the one-time link
  await nav('customers');
  const fillCreate = async (phone) => {
    await button(t('platform.customers.newBtn')).click();
    const field = (key) => dialog().getByLabel(new RegExp(`^${t(`platform.customers.create.${key}`)}`));
    await field('name').fill(NAME);
    await field('ownerName').fill('QA Sahib');
    await field('ownerEmail').fill(OWNER_MAIL);
    await field('phone').fill(phone);
    await field('region').fill('Quba');
    await button(t('platform.customers.create.submit'), dialog()).click();
  };
  await fillCreate('+');
  check('2.1 a phone without a digit is refused in words', await sees(t('platform.profile.editModal.phoneInvalid'), dialog()));
  await dialog().getByLabel(new RegExp(`^${t('platform.customers.create.phone')}`)).fill('+994 50 111 22 33');
  await button(t('platform.customers.create.submit'), dialog()).click();
  const linkInput = dialog().getByLabel(t('platform.customers.create.inviteHeading'));
  await linkInput.waitFor();
  const link = await linkInput.inputValue();
  const secret = new URL(link).searchParams.get('token');
  check('2.2 the one-time link is shown', Boolean(secret));
  await button(t('platform.common.close'), dialog()).last().click();
  await page.getByRole('button', { name: 'Bəli, bağla' }).click();
  await gone();
  await settle();
  const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, window.location.href, document.body.innerHTML]));
  check('2.3 the link is not kept: storage, URL, page, console', !stored.includes(secret) && !logs.some((line) => line.includes(secret)));
  const listed = await api('GET', `/platform/organizations?q=${encodeURIComponent(NAME)}`, undefined, adminToken);
  const orgId = listed.data[0].id;
  const detail = () => platform('GET', `/organizations/${orgId}`);
  const made = await detail();
  same('2.4 read back', [made.name, made.phone, made.region, made.owner?.name, made.owner?.email, made.status], [NAME, '+994 50 111 22 33', 'Quba', 'QA Sahib', OWNER_MAIL, 'ACTIVE']);

  // An accepted address is «in use»: set the password first (the invitation alone holds it only inside its customer).
  must(await api('POST', '/auth/reset-password', { token: secret, password: PASSWORD }), 'set password');
  expected.add('422 platform-owner-email');
  await fillCreate('');
  check('2.5 an address in use: the backend’s reason in words', await sees(t('platform.customers.create.emailTaken'), dialog()));
  await button(t('platform.common.cancel'), dialog()).click();
  await page.getByRole('button', { name: 'Bəli, bağla' }).click();
  await gone();

  const ownerToken = must(await api('POST', '/auth/login', { email: OWNER_MAIL, password: PASSWORD }), 'owner login').accessToken;
  const owner = (method, path, body) => api(method, path, body, ownerToken);
  const farm = must(await owner('POST', '/farms', { clientUuid: randomUUID(), name: `Bağ ${RUN}` }), 'farm without a region');
  const overLimit = await owner('POST', '/farms', { clientUuid: randomUUID(), name: `Bağ 2 ${RUN}` });
  same('2.6 the farm limit holds in the customer’s app', [overLimit.status, overLimit.error?.rule, overLimit.error?.details?.farmLimit], [422, 'R-51', 1]);
  must(
    await owner('POST', '/users', { clientUuid: randomUUID(), name: 'QA Menecer', email: `qa.a5m.${RUN}@shoomla.az`, role: 'MANAGER', scope: { allFarms: false, farmIds: [farm.id] } }),
    'invited user',
  );

  // ---- 3. the profile and its tabs
  const search = page.getByRole('searchbox');
  await search.fill(NAME);
  await settle();
  await sees(NAME);
  await page.getByText(NAME).first().click();
  await page.waitForURL(`**/platform/customers/${orgId}`);
  await settle();
  check('3.1 the profile opens with a farm that has no region', await sees(t('platform.profile.tabs.summary')));
  await tab('farms');
  const farmRow = await page.getByRole('row', { name: new RegExp(`Bağ ${RUN}`) }).innerText();
  check('3.2 the farm’s missing region is «—»', farmRow.includes('—'), farmRow);
  await tab('users');
  const waiting = await page.getByText(t('platform.profile.users.pending'), { exact: true }).count();
  check('3.3 the invited user waits, the owner does not', waiting === 1, await page.locator('tbody').innerText());
  const [renewed] = await Promise.all([
    page.waitForResponse((res) => res.url().endsWith('/invite-link')),
    button(t('platform.profile.users.resendInvite')).click(),
  ]);
  const { url: newLink } = (await renewed.json()).data;
  check('3.4 the renewed link is shown', await sees(newLink));
  await page.locator('main').getByRole('link', { name: t('platform.profile.backToList') }).click();
  await button(t('platform.customers.newBtn')).waitFor();
  await page.goBack();
  await settle();
  await tab('users');
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, window.location.href]));
  same('3.5 the renewed link: shown again, in the console, kept', [await page.getByText(newLink).count(), logs.filter((line) => line.includes(newLink)).length, kept.includes(newLink)], [0, 0, false]);

  // ---- 4. edit
  await button(t('platform.profile.actions.edit')).click();
  await dialog().getByLabel(new RegExp(`^${t('platform.customers.create.phone')}`)).fill('055 200 30 40');
  await dialog().getByLabel(new RegExp(`^${t('platform.customers.create.region')}`)).fill('');
  await button(t('platform.common.save'), dialog()).click();
  await gone();
  let now = await detail();
  same('4.1 phone changed, region cleared', [now.name, now.phone, now.region], [NAME, '055 200 30 40', null]);

  // ---- 5. payments: qəpik, dates, void, second page
  const pay = async (paidOn, amount, paidUntil, reference) => {
    await dialog().getByLabel(new RegExp(`^${t('platform.profile.payment.paidOn')}`)).fill(paidOn);
    await dialog().getByLabel(new RegExp(`^${t('platform.profile.payment.amount')}`)).fill(amount);
    await dialog().getByLabel(t('platform.profile.licence.paidUntil'), { exact: false }).fill(paidUntil);
    await dialog().getByLabel(t('platform.profile.payment.reference')).fill(reference);
    await button(t('platform.common.save'), dialog()).click();
  };
  const payments = async () => (await api('GET', `/platform/organizations/${orgId}/payments?limit=100`, undefined, adminToken)).data;
  await tab('licence');
  await button(t('platform.profile.licence.recordPayment')).first().click();
  await pay(day(1), '250,50', day(30), '');
  check('5.1 a transfer after today is refused', await sees(t('platform.profile.payment.paidOnFuture'), dialog()));
  same('5.2 nothing was written', (await payments()).length, 0);
  await pay(day(0), '250,50', day(30), `QA-${RUN}`);
  await gone();
  await settle();
  const [paid] = await payments();
  same('5.3 the payment read back', [paid.amount, paid.paidOn, paid.paidUntil, paid.reference, paid.voidedAt], [25050, day(0), day(30), `QA-${RUN}`, null]);
  now = await detail();
  same('5.4 the licence', now.licence, { paidUntil: day(30), daysLeft: 30, lastPaidOn: day(0) });
  check('5.5 the history says the payment', await sees(new RegExp(`Ödəniş 250,50.₼ · ödənilib: — → ${dmy(day(30))} · qəbz: QA-${RUN}`)));
  await button(t('platform.profile.licence.voidAction')).first().click();
  await dialog().getByRole('textbox').fill('Səhv köçürmə yazılıb');
  await dialog().getByRole('button').last().click();
  await gone().catch(() => undefined);
  await settle();
  const [voided] = await payments();
  same('5.6 the void read back', [voided.amount, voided.voidReason, voided.voidedAt !== null], [25050, 'Səhv köçürmə yazılıb', true]);
  same('5.7 the licence falls back', (await detail()).licence, { paidUntil: null, daysLeft: null, lastPaidOn: null });
  for (let i = 0; i < 26; i += 1)
    await platform('POST', `/organizations/${orgId}/payments`, { clientUuid: randomUUID(), paidOn: day(-i), amount: 1000 + i, paidUntil: day(5), reference: `S-${String(i).padStart(2, '0')}` });
  await tab('summary');
  await page.reload();
  await page.waitForURL('**/platform/login');
  check('5.8 a reload asks to sign in again, without a refresh call', !calls.some((call) => call.includes('/platform/auth/refresh')));
  await signInPlatform();
  await page.waitForURL(`**/platform/customers/${orgId}`);
  await settle();
  await tab('licence');
  await button(t('platform.common.next')).first().click();
  check('5.9 the second page of payments', await sees('S-25'));

  // ---- 6. the farm limit
  const limit = async (value, reason) => {
    await button(t('platform.profile.licence.changeLimit')).click();
    await dialog().locator('input[type=number]').fill(String(value));
    await dialog().getByLabel(new RegExp(`^${t('platform.profile.reason')}`)).fill(reason);
    await button(t('platform.common.save'), dialog()).click();
  };
  await limit(3, 'İki əlavə bağ');
  await gone();
  same('6.1 the limit read back', (await detail()).farmLimit, 3);
  must(await owner('POST', '/farms', { clientUuid: randomUUID(), name: `Bağ 2 ${RUN}`, location: 'Qusar' }), 'second farm');
  expected.add('422 R-51');
  await limit(1, 'Limiti azaldırıq');
  check('6.2 below the active farms: R-51 with the backend’s count', await sees(t('platform.profile.licence.r51Error', { count: 2 }), dialog()));
  same('6.3 the limit stands', (await detail()).farmLimit, 3);
  await button(t('platform.common.cancel'), dialog()).click();
  await page.getByRole('button', { name: 'Bəli, bağla' }).click();
  await gone();

  // ---- 7. status: trial, suspended, active
  const status = async (open, next, reason, until) => {
    await button(t(`platform.profile.actions.${open}`)).click();
    await dialog().getByRole('combobox').selectOption(next);
    if (until) await dialog().locator('input[type=date]').fill(until);
    await dialog().getByLabel(new RegExp(`^${t('platform.profile.reason')}`)).fill(reason);
    await dialog().locator('button[type=submit]').click();
  };
  const statusNow = async () => {
    const org = await detail();
    return [org.status, org.statusReason, org.trialUntil, org.trialDaysLeft];
  };
  await status('suspend', 'TRIAL', 'Sınaq müddəti verilir', day(20));
  await gone();
  same('7.1 the trial read back', await statusNow(), ['TRIAL', 'Sınaq müddəti verilir', day(20), 20]);
  await nav('licences');
  let trialRow = page.getByRole('row', { name: new RegExp(NAME) });
  for (let i = 0; i < 20 && (await trialRow.count()) === 0; i += 1) {
    const next = button(t('platform.common.next'));
    if (await next.isDisabled()) break;
    await next.click();
    await settle();
  }
  const trialText = await trialRow.first().innerText();
  check('7.2 «Lisenziya» shows the trial’s days', trialText.includes(t('platform.licences.daysLeft', { days: 20 })), trialText);
  await trialRow.first().getByRole('link').click();
  await settle();
  const why = `Ödəniş yoxdur ${RUN}`;
  await status('suspend', 'SUSPENDED', why);
  await gone();
  same('7.3 the suspension read back', (await statusNow()).slice(0, 3), ['SUSPENDED', why, null]);
  same('7.4 the running session is refused', (await owner('GET', '/auth/me')).status, 401);
  const refused = await api('POST', '/auth/login', { email: OWNER_MAIL, password: PASSWORD });
  same('7.5 a new sign-in names the reason', [refused.status, refused.error?.rule, refused.error?.details?.reason], [403, '3.1-suspended', why]);
  await status('activate', 'ACTIVE', 'Ödəniş alındı');
  await gone();
  same('7.6 active again', (await statusNow()).slice(0, 3), ['ACTIVE', 'Ödəniş alındı', null]);
  const again = must(await api('POST', '/auth/login', { email: OWNER_MAIL, password: PASSWORD }), 'owner login again').accessToken;

  // ---- 8. notes
  await tab('notes');
  await page.getByLabel(t('platform.profile.notes.newLabel')).fill(`Qeyd ${RUN}`);
  await button(t('platform.profile.notes.addBtn')).click();
  await sees(t('platform.profile.notes.added'));
  same('8.1 the note read back', (await platform('GET', `/organizations/${orgId}/notes`)).map((note) => note.text), [`Qeyd ${RUN}`]);

  // ---- 9. the customer's own session in the same browser, then the support session
  const customer = await context.newPage();
  watch(customer);
  await customer.goto(`${APP}/login`);
  await customer.locator('input[type=email]').fill(OWNER_MAIL);
  await customer.locator('input[type=password]').fill(PASSWORD);
  await customer.locator('button[type=submit]').click();
  await customer.waitForURL((url) => !url.pathname.startsWith('/login'));
  await customer.waitForLoadState('networkidle');
  await nav('customers');
  check('9.1 a farm sign-in leaves the platform session as it was', page.url().endsWith('/platform/customers'), page.url());
  const { session: busy } = await platform('GET', '/session');
  if (busy) check(`9.2 skipped: another live support session of the administrator (${busy.orgName})`, false);
  else {
    await search.fill(NAME);
    await settle();
    await page.getByText(NAME).first().click();
    await page.waitForURL(`**/platform/customers/${orgId}`);
    const [started] = await Promise.all([
      page.waitForResponse((res) => res.url().endsWith(`/organizations/${orgId}/session`) && res.request().method() === 'POST'),
      button(t('platform.profile.actions.enter')).click(),
    ]);
    const { accessToken: entry } = (await started.json()).data;
    check('9.2 the support bar shows in the customer’s app', await sees(/Shoomla dəstək ·/));
    await customer.reload();
    await customer.waitForLoadState('networkidle');
    check('9.3 the customer’s own tab keeps its session, without the support bar', !customer.url().includes('/login') && (await customer.getByText(/Shoomla dəstək ·/).count()) === 0, customer.url());
    const current = must(await api('GET', `/farms/${farm.id}`, undefined, entry), 'farm in the session');
    const change = await api('PATCH', `/farms/${farm.id}`, { location: 'Şəki', updatedAt: current.updatedAt }, entry);
    same('9.4 a silent change is taken', [change.status, change.data?.location], [200, 'Şəki']);
    const own = await platform('GET', `/organizations/${orgId}/audit-entries?limit=100`);
    check('9.5 the customer’s journal does not have it', !own.some((row) => row.sourceEntityId === farm.id && row.diff.some((part) => part.new === 'Şəki')));
    const adminName = (await platform('GET', '/me')).name;
    const go = async (path) => {
      await page.evaluate((to) => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, path);
      await settle();
    };
    /** The chosen value of «Məsul şəxs» and its options. */
    const people = () =>
      dialog()
        .getByRole('combobox', { name: /Məsul şəxs/ })
        .evaluate((select) => [select.value, [...select.options].map((option) => option.textContent)]);
    // One in each farm: the page opens on either.
    const staff = `QA İşçi ${RUN}`;
    for (const { id } of must(await api('GET', '/farms', undefined, entry), 'farms'))
      must(
        await api('POST', '/employees', { clientUuid: randomUUID(), farmId: id, name: staff, position: 'Bağban', gender: 'MALE', salary: 60000 }, entry),
        'employee',
      );
    await go('/irrigation');
    await page.getByRole('tab', { name: 'Jurnal' }).click();
    await button(t('irrigation.log.add')).first().click();
    await settle();
    same('9.10 the irrigation log offers the staff, not the administrator', await people(), ['', ['—', staff]]);
    check('9.11 the administrator is nowhere in the form', !(await dialog().innerText()).includes(adminName));
    await page.keyboard.press('Escape');
    await gone();
    await page.getByRole('button', { name: t('platform.session.end') }).click();
    await page.getByRole('dialog').getByRole('button', { name: t('platform.session.end') }).click();
    await page.waitForURL('**/platform');
    same('9.6 the session is over', (await platform('GET', '/session')).session, null);
    same('9.7 its token is refused', (await api('GET', '/auth/me', undefined, entry)).status, 401);
  }
  same('9.8 the customer’s token still works', (await api('GET', '/auth/me', undefined, again)).status, 200);

  // ---- 10. journals and files
  await nav('audit');
  await search.fill(NAME);
  await settle();
  const journal = await api('GET', `/platform/audit?limit=25&q=${encodeURIComponent(NAME)}`, undefined, adminToken);
  check('10.1 the journal search shows the API’s rows', (await page.locator('tbody tr').count()) === journal.data.length, [await page.locator('tbody tr').count(), journal.meta]);
  await button(t('platform.common.next')).click();
  await settle();
  check('10.2 the second page', (await page.locator('tbody tr').count()) === Math.min(25, journal.meta.total - 25), journal.meta);
  const file = async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), button(t('platform.common.csvExport')).click()]);
    return { name: download.suggestedFilename(), text: readFileSync(await download.path(), 'utf8') };
  };
  const audit = await file();
  same('10.3 the journal file', [audit.name, audit.text.charCodeAt(0), audit.text.split('\r\n').length], ['shoomla-platforma-auditi.csv', 0xfeff, journal.meta.total + 1]);
  await nav('customers');
  await search.fill(NAME);
  await settle();
  const customers = await file();
  check('10.4 the customers’ file: the header and this customer', customers.text.startsWith('\uFEFF"Ad";"Status"') && customers.text.split('\r\n').length === 2 && customers.text.includes(OWNER_MAIL), customers.text.slice(0, 200));
  await page.getByText(NAME).first().click();
  await tab('activity');
  check('10.5 the customer’s journal names the vendor', await sees(/^Shoomla dəstək \(/));
  await tab('history');
  check('10.6 the platform history opens', await sees(t('platform.audit.actions.lic')));
  await nav('sessions');
  check('10.7 «Sessiyalar» opens', await sees(t('platform.sessions.historyTitle')));
  check('10.8 no unexpected answer, contract or page error', problems.length === 0, [...new Set(problems)]);
} catch (error) {
  check(`the run stopped: ${String(error).split('\n').slice(0, 5).join(' | ')}`, false);
} finally {
  await browser.close();
  // A run that stopped inside its support session would keep the administrator's one session busy for the others.
  const { session } = await platform('GET', '/session');
  if (session?.orgName.startsWith('QA A5 '))
    await platform('POST', `/organizations/${session.orgId}/sessions/${session.sessionId}/end`);
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
