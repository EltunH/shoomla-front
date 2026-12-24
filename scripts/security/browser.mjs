// The app in a browser (Playwright's Chromium on this machine) against the local backend: where tokens end up, stored HTML on
// the screens, the way back after sign-in, two tabs and sign-out. Requests to any other host are cut off.
// Usage: node scripts/security/browser.mjs [track, default c]   (app at SHOOMLA_APP, default http://localhost:5193)
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';
import { APP, call, check, finish, makeUser, PASSWORD, platformToken, signIn } from './lib.mjs';

const track = process.argv[2] ?? 'c';
const owner = await signIn(`sahib.${track}@shoomla.az`);
const { orgId, farms } = (await call('GET', '/auth/me', { token: owner })).data;
const farmId = farms.find((farm) => farm.status === 'ACTIVE' && farm.name === 'Demo Bağı').id;
const run = Date.now().toString(36);
const user = await makeUser(owner, await platformToken(), orgId, {
  name: `BS6 <b>ui</b> ${run}`,
  email: `bs6.ui.${run}@shoomla.az`,
  role: 'MANAGER',
});
const HTML = `<img src=x onerror="window.__bs6=1"> ${run}`;
const party = await call('POST', '/parties', {
  token: owner,
  body: {
    clientUuid: randomUUID(),
    farmId,
    type: 'SUPPLIER',
    name: HTML,
    note: HTML,
    phone: 'javascript:window.__bs6=1',
  },
});
if (party.status >= 300) console.log(`note: party ${party.status} ${JSON.stringify(party.error)}`);
const partyId = party.data?.id;
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/;

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const outside = [];
  const referers = [];
  const logs = [];
  const errors = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (
      ['localhost', '127.0.0.1'].includes(url.hostname) ||
      ['data:', 'blob:'].includes(url.protocol)
    )
      return route.continue();
    outside.push(url.href);
    return route.abort();
  });
  context.on('request', async (request) =>
    referers.push((await request.allHeaders().catch(() => ({}))).referer ?? ''),
  );
  context.on('console', (message) => logs.push(message.text()));
  context.on('dialog', (dialog) => (logs.push(`DIALOG ${dialog.message()}`), dialog.dismiss()));
  const signInAt = async (page, address) => {
    await page.goto(address);
    await page.locator('input[type=password]').waitFor({ timeout: 60_000 });
    await page.locator('input[type=email]').fill(user.email);
    await page.locator('input[type=password]').fill(PASSWORD);
    await page.locator('button[type=submit]').click();
    await page
      .locator('input[type=password]')
      .waitFor({ state: 'detached', timeout: 20_000 })
      .catch(() => {});
    await page.waitForLoadState('networkidle');
  };
  const stored = (page) =>
    page.evaluate(
      () =>
        JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie + location.href,
    );

  // ---- 1. the way back after sign-in stays on this origin
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(String(error)));
  const other = APP.replace('localhost', '127.0.0.1');
  for (const path of [
    `//${new URL(other).host}/finance`,
    `/\\${new URL(other).host}/finance`,
    `/finance?tab=//${new URL(other).host}`,
  ]) {
    await context.clearCookies();
    await page.goto('about:blank');
    await signInAt(page, `${APP}${path}`);
    check(`return path ${path}: stays on the app`, new URL(page.url()).origin === APP, page.url());
  }

  // ---- 2. tokens
  check(
    'no token in storage, document.cookie or the address',
    !JWT.test(await stored(page)),
    Object.keys(
      JSON.parse(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))),
    ).join(),
  );
  const cookie = (await context.cookies(`${APP}/v1/auth/refresh`))[0];
  check(
    'the refresh cookie is HttpOnly and Strict in the browser',
    cookie?.httpOnly === true && cookie.sameSite === 'Strict',
    cookie && { path: cookie.path, sameSite: cookie.sameSite },
  );

  // ---- 3. stored HTML
  const go = async (path) => {
    await page.goto(`${APP}${path}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
  };
  const clean = () =>
    page.evaluate(
      () =>
        window.__bs6 === undefined &&
        document.querySelectorAll('img[src="x"]').length === 0 &&
        document.querySelectorAll('a[href^="javascript"]').length === 0,
    );
  for (const path of ['/registry/suppliers', '/audit', '/dashboard']) {
    await go(path);
    const box = page.getByRole('searchbox').or(page.locator('main input[type=text]')).first();
    if (path.includes('suppliers') && (await box.count()))
      await box.fill(run).then(() => page.waitForTimeout(1200));
    const shown = (await page.locator('body').innerText()).includes(run);
    check(
      `stored HTML on ${path} is text`,
      await clean(),
      shown ? 'the text is on the screen' : 'the record is not on the first screen',
    );
  }

  // ---- 3b. the import dialog: junk under an Excel name that is HTML, and a big text file
  await go('/registry/suppliers');
  await page
    .getByRole('button', { name: /İmport/ })
    .first()
    .click();
  const input = page.locator('input[type=file]');
  const before = (await page.getByRole('dialog').innerText()).split('\n');
  await input.setInputFiles({
    name: '<img src=x onerror="window.__bs6=1">.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('not a zip'),
  });
  await page.waitForTimeout(800);
  const said = (await page.locator('body').innerText())
    .split('\n')
    .filter((line) => line.trim() && !before.includes(line));
  const refusal = said.find((line) => /oxunmadı|açılmadı|alınmadı|xlsx|fayl/i.test(line));
  check(
    'import: junk as .xlsx is refused in words, its name is text',
    Boolean(refusal) && (await clean()) && !errors.length,
    refusal ?? { said: said.slice(0, 12), errors },
  );
  const started = performance.now();
  await input.setInputFiles({
    name: 'big.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Ad;Telefon\n' + 'Firma;+994501112233\n'.repeat(500_000)),
  });
  const alive = await Promise.race([
    page.waitForTimeout(500).then(() => page.evaluate(() => 1)),
    new Promise((resolve) => setTimeout(resolve, 60_000, 0)),
  ]);
  console.log(
    `INFO import: a 10 MB text file, the page answers ${alive ? `after ${Math.round(performance.now() - started)} ms` : 'not within 60 s'}`,
  );
  await go('/dashboard');

  // ---- 4. two tabs, sign-out, reload, Back
  const tab = await context.newPage();
  await tab.goto(`${APP}/dashboard`);
  await tab.waitForLoadState('networkidle');
  check(
    'a second tab is signed in by the cookie',
    !tab.url().includes('login') && (await tab.locator('input[type=password]').count()) === 0,
    tab.url(),
  );
  const out = page.getByRole('button', { name: /^Çıxış/ }).first();
  if (!(await out.isVisible().catch(() => false)))
    await page.locator('aside button, header button').last().click();
  const [answer] = await Promise.all([
    page.waitForResponse((res) => res.url().endsWith('/auth/logout')),
    out.click().then(async () => {
      const confirm = page.getByRole('dialog').getByRole('button', { name: /Çıx/ });
      if (await confirm.count()) await confirm.first().click();
    }),
  ]);
  check('sign-out is sent and answered', answer.status() === 200, answer.status());
  await tab
    .locator('input[type=password]')
    .waitFor({ timeout: 10_000 })
    .catch(() => {});
  check(
    'the other tab goes to sign-in',
    (await tab.locator('input[type=password]').count()) === 1,
    tab.url(),
  );
  await page.goBack().catch(() => {});
  await page.waitForLoadState('networkidle');
  check(
    'Back after sign-out shows sign-in',
    (await page.locator('input[type=password]').count()) === 1,
    page.url(),
  );
  await page.reload();
  await page.waitForLoadState('networkidle');
  check(
    'a reload after sign-out shows sign-in',
    (await page.locator('input[type=password]').count()) === 1,
    page.url(),
  );

  // ---- 5. the link page: its token must not travel in a Referer
  referers.length = 0;
  await page.goto(`${APP}/parol-teyin-et?token=BS6SECRETTOKEN`);
  await page.waitForLoadState('networkidle');
  const carried = referers.filter((value) => value.includes('BS6SECRETTOKEN')).length;
  console.log(
    `INFO link page: ${carried} of ${referers.length} requests carry the token in Referer (same origin; the policy is the server's header)`,
  );

  check('no request left this machine', outside.length === 0, outside.slice(0, 5));
  check(
    'no token and no dialog in the console',
    !logs.some((line) => JWT.test(line) || line.startsWith('DIALOG')),
    `${logs.length} lines`,
  );
} finally {
  await browser.close();
  if (partyId)
    console.log(
      `party removed: ${(await call('DELETE', `/parties/${partyId}?farmId=${farmId}`, { token: owner })).status}`,
    );
  await user.off();
}
finish();
