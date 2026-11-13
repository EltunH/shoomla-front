// Gate S3 B13b round 2, I-26 / B-21: the entries into the kvartal detail from other modules under «Bütün bağlar»,
// app only. (1) Əkmələr: the parcel panel, tab «rowMap», link «Bağlar & Torpaqda cərgə-cərgə aç ›» (opened through the
// panel URL the screen itself writes, `?farm=&parcel=&tab=rowMap`). (2) Maliyyə › Silinmələr: a row with a parcel,
// its detail dialog, «Kvartal/cərgə detalına keç».
// Usage: node gate2-b13b-entries.mjs [width] [login]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const head = async (p, n = 14) => (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n).join(' | ').slice(0, 360);
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((u) => !u.pathname.startsWith('/login'));
  await p.waitForTimeout(1200);
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).first().click();
  await p.waitForTimeout(1000);

  // (1) Əkmələr panel under «Bütün bağlar»: a row click first (as a user), then the rowMap tab.
  await go(p, '/plantings');
  await p.waitForTimeout(2000);
  const rowHit = p.locator('main').getByText(/^1-ci (kvartal|parsel)$/).locator('visible=true');
  console.log('P0 plantings rows «1-ci kvartal/parsel» visible', await rowHit.count(), '| url', new URL(p.url()).pathname + new URL(p.url()).search);
  if (await rowHit.count()) { await rowHit.first().click(); await p.waitForTimeout(1500); }
  console.log('P1 after row click url', new URL(p.url()).pathname + new URL(p.url()).search);
  const tab = p.getByRole('tab', { name: /Cərgə xəritəsi/ }).or(p.locator('main button', { hasText: /^Cərgə xəritəsi$/ }));
  console.log('P2 rowMap tab count', await tab.count());
  if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(1200); }
  const link = p.locator('main a', { hasText: 'Bağlar & Torpaqda cərgə-cərgə aç' });
  console.log('P3 link count', await link.count(), '| url', new URL(p.url()).pathname + new URL(p.url()).search);
  if (await link.count()) {
    console.log('P3 href', await link.first().getAttribute('href'));
    await link.first().click();
    await p.waitForTimeout(2000);
    console.log('P4 landed', new URL(p.url()).pathname, '|', await head(p));
  }

  // (2) Maliyyə › Silinmələr under «Bütün bağlar».
  await go(p, '/finance?tab=write-offs');
  await p.waitForTimeout(2500);
  console.log('Z0 write-offs', await head(p, 30));
  // Each row is an overlay button «{object} — ətraflı» (WriteOffsView row).
  const rows = p.locator('main button[aria-label$="— ətraflı"]');
  const n = Math.min(await rows.count(), 12);
  let found = false;
  for (let i = 0; i < n && !found; i += 1) {
    await rows.nth(i).click().catch(() => {});
    await p.waitForTimeout(700);
    const btn = p.getByRole('dialog').getByRole('button', { name: /Kvartal\/cərgə detalına keç/ });
    if (await btn.count()) {
      found = true;
      console.log('Z1 dialog of row', i, (await p.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 200));
      await btn.first().click();
      await p.waitForTimeout(2000);
      console.log('Z2 landed', new URL(p.url()).pathname, '|', await head(p));
    } else {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
    }
  }
  if (!found) console.log('Z1 no write-off detail with a parcel button reached among', n, 'clickables');
} finally {
  await browser.close();
}
