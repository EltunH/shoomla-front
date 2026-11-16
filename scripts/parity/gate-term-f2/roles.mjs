// Gate term-f2 round 1, roles: each demo role on a «Parsel» orchard (Şamaxı f2; sezonbaxis@ on Böyük Bağ f5) opens the
// group's screens; every visible text / placeholder / title / aria-label with a literal «kvartal» / «seksiya» word is
// listed (server names «… Kvartal 1» / «… n-ci kvartal» are AN-193 and marked as such). Nothing is saved.
// Usage: node scripts/parity/gate-term-f2/roles.mjs <width>
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);
const ROUTES = ['/plantings', '/field-work', '/materials', '/finance?tab=cost-price', '/finance?tab=opex', '/finance?tab=write-offs'];
const USERS = [
  ['sahib@shoomla.az', 'f2'], ['muhasib@shoomla.az', 'f2'], ['menecer@shoomla.az', 'f2'], ['aqronom@shoomla.az', 'f2'],
  ['baxis@shoomla.az', 'f2'], ['sezonbaxis@shoomla.az', 'f5'], ['teskilat@shoomla.az', 'f5'],
];

for (const [email, selection] of USERS) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((selection) => {
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
  }, selection);
  const page = await context.newPage();
  await page.goto(`${APP_URL}/`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.locator('main h1').first().waitFor();
  for (const route of ROUTES) {
    await page.goto(APP_URL + route);
    await page.locator('main h1').first().waitFor({ timeout: 15_000 }).catch(() => {});
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});
    const found = await page.evaluate(() => {
      const hits = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!e.getClientRects().length) continue;
        const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ');
        const attrs = ['placeholder', 'title', 'aria-label'].map((a) => e.getAttribute(a) ?? '').join(' ');
        for (const m of `${own} ${attrs}`.matchAll(/[^\s«»]*(kvartal|seksiya)[^\s«»,.]*/gi)) {
          const ctx = `${own} ${attrs}`.replace(/\s+/g, ' ').trim().slice(0, 90);
          const server = /Kvartal \d|\d-(ci|cı|cu|cü) kvartal/.test(ctx);
          hits.push(`${server ? '[server AN-193] ' : ''}${m[0]} :: ${ctx}`);
        }
      }
      return [...new Set(hits)];
    });
    const h1 = await page.locator('main h1').first().textContent().catch(() => null);
    say(`${email} ${selection} ${route} (h1 ${h1})`, found.slice(0, 12));
  }
  await context.close();
}
await browser.close();
