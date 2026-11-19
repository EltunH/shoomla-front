// S3 group AU slice AU4, app side (docs/inventory/drafts/auth-forgot-refusals-au4.md P-1 .. P-8, L-1 .. L-8, B-1 ..
// B-12): the forgot form filled from the login e-mail and given back (P:16739), «Yenidən göndər» in place (owner
// Q428 a), the refusals: a deactivated account after a correct password its own text in the red box (OQ-7 a, Q429 a),
// every other refusal the one generic text (Q430 a), the demo logins. http://localhost:5173 (MSW mock), signed out.
// Usage: node scripts/parity/s3-au/au4-app.mjs [width]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const fresh = async () => {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  await p.goto(`${APP_URL}/login`);
  await wait(p, 900);
  return p;
};
const screenOf = (p) => p.evaluate(() => {
  const box = [...document.querySelectorAll('main div, form div')].find((d) => /border-danger/.test(d.className) && d.offsetParent);
  return {
    path: location.pathname,
    title: document.querySelector('h1')?.innerText ?? null,
    box: box ? { text: box.innerText.trim(), border: getComputedStyle(box).borderColor } : null,
    email: document.querySelector('input[type=email]')?.value ?? null,
    toasts: (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean),
  };
});
const signIn = async (p, email, password) => {
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill(password);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};

try {
  await step('P forgot', async () => {
    const p = await fresh();
    await p.getByLabel('E-poçt').fill('qa@shoomla.az');
    await p.getByRole('link', { name: 'Parolu unutmusunuz?' }).click();
    await wait(p, 600);
    show('P-1 forgot from «qa@shoomla.az»', await screenOf(p));
    await p.getByLabel('E-poçt').fill('');
    await p.getByRole('link', { name: 'Girişə qayıt' }).click();
    await wait(p, 600);
    show('P-2 back to login', await screenOf(p));
    await p.getByRole('link', { name: 'Parolu unutmusunuz?' }).click();
    await wait(p, 600);
    show('P-2 forgot again', await screenOf(p));
    let posts = 0;
    p.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/auth/forgot-password')) posts += 1; });
    await p.getByRole('button', { name: 'Bərpa linki göndər' }).dblclick();
    await wait(p, 900);
    show('P-8 sent (double click)', { posts, ...(await screenOf(p)), text: (await p.locator('main, body').first().innerText()).split('\n').filter((t) => /göndərildi/.test(t)) });
    await p.getByRole('button', { name: 'Yenidən göndər' }).click();
    await wait(p, 900);
    show('P-3 resend (Q428 a)', { posts, title: (await screenOf(p)).title });
    await p.getByRole('link', { name: 'Girişə qayıt' }).click();
    await wait(p, 600);
    show('P-7 back from sent', await screenOf(p));
    await p.context().close();
  });
  for (const [tag, email, password] of [
    ['L-3 deactivated, right password', 'sebuhi@shoomla.az', 'demo1234'],
    ['L-5 deactivated, wrong password', 'sebuhi@shoomla.az', 'yanlis'],
    ['L-1 unknown e-mail', 'yox@shoomla.az', 'demo1234'],
    ['L-2 wrong password', 'sahib@shoomla.az', 'yanlis'],
    ['L-6 locked, right password', 'elsen@shoomla.az', 'demo1234'],
    ['L-7 invite pending', 'aysel@shoomla.az', 'demo1234'],
  ]) {
    await step(tag, async () => {
      const p = await fresh();
      await signIn(p, email, password);
      show(tag, await screenOf(p));
      await p.context().close();
    });
  }
  for (const email of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni', 'sezon', 'sezonbaxis', 'teskilat', 'bos']) {
    await step(`D ${email}@`, async () => {
      const p = await fresh();
      await signIn(p, `${email}@shoomla.az`, 'demo1234');
      show(`D ${email}@`, { path: new URL(p.url()).pathname, h1: await p.locator('h1').first().innerText().catch(() => null) });
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
