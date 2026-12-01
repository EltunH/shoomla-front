// Gate BG2 checker B: sign-in refusals, forgot prefill / resend (AU4), the password-set page (BW6), deep link + sign-out
// (AU pre-gate R4). App only. Usage: node scripts/parity/gates/bg2/B-auth-app.mjs [width]
import { APP_URL, box, chromium, open, overflow, show, toasts, tr, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const callout = (p) => p.evaluate(() => {
  const el = [...document.querySelectorAll('[role=alert], [class*="danger"], [class*="red"]')].find((e) => e.textContent.trim() && e.getClientRects().length);
  return el ? `${el.textContent.trim()} | border ${getComputedStyle(el).borderColor}` : null;
});
const fieldErrors = (p) => p.evaluate(() => [...document.querySelectorAll('[id$="-error"], p[role=alert], [aria-live] p')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()).filter(Boolean));

try {
  console.log(`== AU4 refusals @${width}`);
  const cases = [
    ['yox@shoomla.az', 'demo1234', 'unknown e-mail'],
    ['sahib@shoomla.az', 'yanlis123', 'wrong password'],
    ['sebuhi@shoomla.az', 'demo1234', 'deactivated, right password'],
    ['sebuhi@shoomla.az', 'yanlis123', 'deactivated, wrong password'],
    ['elsen@shoomla.az', 'demo1234', 'locked, right password'],
    ['aysel@shoomla.az', 'demo1234', 'invite pending'],
    ['SAHIB@shoomla.az', 'demo1234', 'upper-case e-mail'],
    [' sahib@shoomla.az ', 'demo1234', 'spaces around e-mail'],
  ];
  for (const [email, pw, tag] of cases) {
    const { context, page, log } = await open(browser, { path: '/login', width });
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill(pw);
    const submit = page.getByRole('button', { name: 'Daxil ol' });
    await submit.dblclick();
    await page.waitForLoadState('networkidle');
    await wait(page, 600);
    const posts = log.reqs.filter((r) => r.startsWith('POST /v1/auth/login')).length;
    show(`${tag}`, { url: new URL(page.url()).pathname, posts, callout: await callout(page), fieldErrors: await fieldErrors(page), toasts: await toasts(page), bad: log.bad });
    await context.close();
  }

  console.log(`== AU4 empty / invalid login @${width}`);
  {
    const { context, page, log } = await open(browser, { path: '/login', width });
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(page, 400);
    show('empty submit', { errors: await fieldErrors(page), reqs: log.reqs.filter((r) => r.includes('/auth/login')).length });
    await page.getByLabel('E-poçt').fill('abc');
    await page.getByLabel('Parol').fill('x');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(page, 400);
    show('invalid e-mail «abc»', { errors: await fieldErrors(page), reqs: log.reqs.filter((r) => r.includes('/auth/login')).length });
    await context.close();
  }

  console.log(`== AU4 forgot prefill / resend @${width}`);
  {
    const { context, page, log } = await open(browser, { path: '/login', width });
    await page.getByLabel('E-poçt').fill('qa@shoomla.az');
    await page.getByRole('link', { name: tr('auth.forgotLink') }).click();
    await wait(page, 500);
    const input = page.getByLabel('E-poçt');
    show('forgot prefill', { url: new URL(page.url()).pathname, value: await input.inputValue(), placeholder: await input.getAttribute('placeholder') });
    await input.fill('');
    await page.getByRole('link', { name: tr('auth.backToLogin') }).click();
    await wait(page, 400);
    show('back to login, e-mail', await page.getByLabel('E-poçt').inputValue());
    await page.getByRole('link', { name: tr('auth.forgotLink') }).click();
    await wait(page, 400);
    show('forgot again', await page.getByLabel('E-poçt').inputValue());
    // empty / invalid
    await page.getByLabel('E-poçt').fill('');
    await page.getByRole('button', { name: tr('auth.sendLink') }).click();
    await wait(page, 300);
    show('forgot empty send', { errors: await fieldErrors(page), posts: log.reqs.filter((r) => r.includes('forgot')).length });
    await page.getByLabel('E-poçt').fill('yox@');
    await page.getByRole('button', { name: tr('auth.sendLink') }).click();
    await wait(page, 300);
    show('forgot «yox@» send', { errors: await fieldErrors(page), posts: log.reqs.filter((r) => r.includes('forgot')).length });
    await page.getByLabel('E-poçt').fill(' qa@shoomla.az ');
    await page.getByRole('button', { name: tr('auth.sendLink') }).dblclick();
    await page.waitForLoadState('networkidle');
    await wait(page, 500);
    const h1 = await page.locator('h1').innerText();
    show('sent screen', { h1, text: (await page.locator('main, form, body').first().innerText()).replace(/\n+/g, ' | ').slice(0, 300), posts: log.reqs.filter((r) => r.includes('forgot')).length, body: log.writes.filter((w) => w.includes('forgot')) });
    const resend = page.getByRole('button', { name: tr('auth.resend') });
    await resend.dblclick();
    await page.waitForLoadState('networkidle');
    await wait(page, 500);
    show('after resend double click', { h1: await page.locator('h1').innerText(), posts: log.reqs.filter((r) => r.includes('forgot')).length });
    await page.getByRole('link', { name: tr('auth.backToLogin') }).first().click();
    await wait(page, 400);
    show('back from sent: login e-mail', await page.getByLabel('E-poçt').inputValue());
    show('overflow', await overflow(page));
    show('bad', log.bad);
    await context.close();
  }

  console.log(`== R4 deep link /finance signed out -> forgot -> back -> sign in @${width}`);
  {
    const { context, page } = await open(browser, { path: '/finance', width });
    show('url', new URL(page.url()).pathname);
    await page.getByLabel('E-poçt').fill('muhasib@shoomla.az');
    await page.getByRole('link', { name: tr('auth.forgotLink') }).click();
    await wait(page, 300);
    await page.getByRole('link', { name: tr('auth.backToLogin') }).click();
    await wait(page, 300);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
    show('after sign-in', new URL(page.url()).pathname);
    // sign-out
    if (width < 768) { await page.getByRole('button', { name: tr('shell.openMenu') }).click(); await wait(page, 400); }
    const out = page.getByRole('button', { name: tr('auth.logout') });
    show('logout buttons', await out.count());
    if (await out.count()) {
      await out.first().click();
      await page.waitForLoadState('networkidle');
      await wait(page, 800);
      show('after logout', { url: new URL(page.url()).pathname, email: await page.getByLabel('E-poçt').inputValue().catch(() => 'n/a') });
      await page.goBack();
      await wait(page, 800);
      show('Back after logout', new URL(page.url()).pathname);
    }
    await context.close();
  }

  console.log(`== BW6 set-password @${width}`);
  const sp = (t) => `/parol-teyin-et${t === undefined ? '' : `?token=${t}`}`;
  const pwField = (p) => p.getByLabel(tr('auth.setPassword.newPassword'), { exact: true });
  const cfField = (p) => p.getByLabel(tr('auth.setPassword.confirmPassword'), { exact: true });
  const submitBtn = (p) => p.getByRole('button', { name: tr('auth.setPassword.submit') });
  const state = async (p) => ({ h1: await p.locator('h1').first().innerText().catch(() => null), errors: await fieldErrors(p), callout: await callout(p) });
  for (const t of [undefined, '']) {
    const { context, page, log } = await open(browser, { path: sp(t), width });
    await wait(page, 500);
    show(`P-2 token ${JSON.stringify(t)}`, { ...(await state(page)), form: await pwField(page).count(), links: await page.getByRole('link').allInnerTexts(), reqs: log.reqs });
    await context.close();
  }
  {
    const { context, page, log } = await open(browser, { path: sp('demo-invite-aysel'), width });
    await wait(page, 500);
    show('P-1 open', { ...(await state(page)), text: (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 400), reqs: log.reqs });
    show('P-21 attrs', { pw: [await pwField(page).getAttribute('type'), await pwField(page).getAttribute('autocomplete')], cf: [await cfField(page).getAttribute('type'), await cfField(page).getAttribute('autocomplete')] });
    show('button box', await box(submitBtn(page)));
    await pwField(page).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await wait(page, 200);
    show('P-4 tab without typing', await fieldErrors(page));
    await submitBtn(page).click();
    await wait(page, 300);
    show('P-3 empty submit', { errors: await fieldErrors(page), posts: log.writes.length });
    await pwField(page).fill('abc1234');
    await cfField(page).fill('abc1234');
    await submitBtn(page).click();
    await wait(page, 300);
    show('P-5 7 chars', { errors: await fieldErrors(page), posts: log.writes.length });
    log.writes.length = 0; log.bad.length = 0;
    await pwField(page).fill('bagbag2026');
    await cfField(page).fill('bagbag2025');
    await submitBtn(page).click();
    await wait(page, 300);
    show('P-6 mismatch', { errors: await fieldErrors(page), posts: log.writes.length });
    const long = 'ə'.repeat(37);
    await pwField(page).fill(long);
    await cfField(page).fill(long);
    await submitBtn(page).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 500);
    show('P-15 37×ə (74 bytes)', { errors: await fieldErrors(page), callout: await callout(page), bad: log.bad, values: [await pwField(page).inputValue().then((v) => v.length)] });
    log.writes.length = 0; log.bad.length = 0;
    // P-19 language
    await pwField(page).fill('bagbag2026');
    await cfField(page).fill('bagbag2026');
    const en = page.getByRole('button', { name: /^EN$|Dili dəyiş/ }).first();
    if (await en.count()) {
      await en.click();
      await wait(page, 400);
      show('P-19 EN', { h1: await page.locator('h1').first().innerText(), url: page.url().replace(APP_URL, ''), pw: await page.locator('input[type=password]').first().inputValue() });
      await page.getByRole('button', { name: /^AZ$|Change language|Switch language/ }).first().click().catch(() => {});
      await wait(page, 300);
    }
    await submitBtn(page).dblclick();
    await page.keyboard.press('Enter');
    await page.waitForLoadState('networkidle');
    await wait(page, 600);
    show('P-7 / P-8 / P-9', { ...(await state(page)), writes: log.writes, reqs: log.reqs.filter((r) => /refresh|logout/.test(r)), text: (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 300) });
    await page.getByRole('link', { name: 'Daxil ol' }).or(page.getByRole('button', { name: 'Daxil ol' })).first().click();
    await wait(page, 500);
    show('after «Daxil ol»', { url: new URL(page.url()).pathname, email: await page.getByLabel('E-poçt').inputValue() });
    page.on('load', () => console.log(`RELOAD (run void): ${page.url()}`));
    // P-10: sign in with the new password (same document = same mock)
    await page.getByLabel('E-poçt').fill('aysel@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 500);
    show('P-10 old password', { url: new URL(page.url()).pathname, callout: await callout(page) });
    await page.getByLabel('Parol').fill('bagbag2026');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 800);
    show('P-10 new password', { url: new URL(page.url()).pathname, callout: await callout(page) });
    // P-11 the used link while signed in as aysel (also P-20 signed-in visitor)
    await page.evaluate(() => { window.history.pushState({}, '', '/parol-teyin-et?token=demo-invite-aysel'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await wait(page, 700);
    show('P-20 signed-in visitor', { url: page.url().replace(APP_URL, ''), h1: await page.locator('h1').first().innerText().catch(() => null) });
    if (await pwField(page).count()) {
      log.reqs.length = 0;
      await pwField(page).fill('bagbag2027');
      await cfField(page).fill('bagbag2027');
      await submitBtn(page).click();
      await page.waitForLoadState('networkidle');
      await wait(page, 600);
      show('P-11 used link', { ...(await state(page)), links: await page.getByRole('link').allInnerTexts(), reqs: log.reqs.filter((r) => /refresh|logout/.test(r)), bad: log.bad });
    }
    show('overflow', await overflow(page));
    await context.close();
  }
  for (const [t, pw] of [['demo-expired', 'bagbag2026'], ['abc', 'bagbag2026'], [' demo-reset-sahib', 'bagbag2026'], ['demo-reset-sahib', '        ']]) {
    const { context, page, log } = await open(browser, { path: sp(t), width });
    await wait(page, 400);
    await pwField(page).fill(pw);
    await cfField(page).fill(pw);
    await submitBtn(page).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 600);
    show(`token ${JSON.stringify(t)}`, { ...(await state(page)), body: log.writes.map((w) => w.slice(0, 120)), refresh: log.reqs.filter((r) => /refresh|logout/.test(r)), overflow: await overflow(page) });
    await context.close();
  }
} finally {
  await browser.close();
}
