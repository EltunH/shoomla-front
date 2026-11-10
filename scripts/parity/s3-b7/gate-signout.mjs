// S3 B7 gate round 1, app side: an archive view does not survive a sign-out and another sign-in in the same tab
// (I-20, owner Q66 b), and a view stays when the user leaves Maliyyə and comes back inside the app.
// Usage: node scripts/parity/s3-b7/gate-signout.mjs [width]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const chips = (p) => p.evaluate(() => [...document.querySelectorAll('[role="group"]')].filter((e) => /ARXİV/.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' ')));

try {
  const p = await login(browser, { width, path: '/finance?tab=cost-price' });
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await p.getByRole('button', { name: /Arxiv: 1 bağlı sezon/ }).first().click();
  await p.getByRole('link', { name: 'Mayaya bax' }).first().click();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(800);
  show('S0 viewed', await chips(p));
  // Other Maliyyə tab and back: the view is still there (session state, P:7277).
  await p.getByRole('button', { name: 'Gəlir' }).first().click().catch(() => p.getByRole('tab', { name: 'Gəlir' }).click());
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Maya' }).first().click().catch(() => p.getByRole('tab', { name: 'Maya' }).click());
  await p.waitForTimeout(1000);
  show('S1 after Gəlir and back', await chips(p));
  await p.getByRole('button', { name: 'Çıxış' }).click();
  await p.waitForTimeout(1200);
  show('S2 url after sign-out', p.url());
  await p.getByLabel('E-poçt').fill('menecer@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  show('S3 url after sign-in', p.url());
  await p.getByRole('link', { name: /Maliyyə/ }).first().click();
  await p.waitForTimeout(1000);
  await p.getByRole('button', { name: 'Maya' }).first().click().catch(() => p.getByRole('tab', { name: 'Maya' }).click());
  await p.waitForTimeout(1500);
  show('S3 other user, in-app (no reload)', { url: p.url(), chips: await chips(p), h: await p.getByRole('heading', { name: /Maya dəyəri/ }).count() });
  await p.context().close();
} finally {
  await browser.close();
}
