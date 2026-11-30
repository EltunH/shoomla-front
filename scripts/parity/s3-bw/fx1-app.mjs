// Fix slice FX1 (docs/inventory/drafts/fx1-me-permissions.md): `/me` accepts today's backend row ({subject, actions}[]
// + customRole) next to the per-farm shape. Measured on http://localhost:5173 (dev server: npx vite): every demo role
// signs in with the mock's default (per-farm) `/me` and with its backend-shape switch (sessionStorage
// `shoomla.mock.meShape` = backend); prints the /me shape seen, the main nav modules, the landing path, /v1 answers
// >= 400 and console errors.
// Usage: node scripts/parity/s3-bw/fx1-app.mjs [width] > scripts/parity/s3-bw/out/fx1-app-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const emails = ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis'].map((name) => `${name}@shoomla.az`);

for (const shape of ['per-farm', 'backend']) {
  for (const email of emails) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    if (shape === 'backend') {
      await context.addInitScript(() => sessionStorage.setItem('shoomla.mock.meShape', 'backend'));
    }
    const page = await context.newPage();
    const errors = [];
    const bad = [];
    let meShape = null;
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    page.on('response', async (r) => {
      if (!r.url().includes('/v1/')) return;
      if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
      if (new URL(r.url()).pathname === '/v1/auth/me' && r.ok()) {
        const json = await r.json().catch(() => null);
        const first = json?.data?.permissions?.[0];
        meShape = first ? Object.keys(first).join(',') : 'none';
      }
    });
    await page.goto(APP_URL + '/');
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);
    const navLinks = async () =>
      page.evaluate(() =>
        [...document.querySelectorAll('nav[aria-label="Əsas menyu"] a')]
          .filter((a) => a.offsetParent !== null)
          .map((a) => a.getAttribute('aria-label') ?? a.textContent.trim()),
      );
    let nav = await navLinks();
    if (nav.length === 0) {
      const menu = page.getByRole('button', { name: 'Menyunu aç' });
      if (await menu.count()) {
        await menu.first().click();
        await page.waitForTimeout(500);
        nav = await navLinks();
        await page.keyboard.press('Escape');
      }
    }
    console.log(`== ${email} ${shape} @${width}`);
    show('/me permissions[0] keys', meShape);
    show('landing path', new URL(page.url()).pathname);
    show('nav', nav);
    show('/v1 >= 400', bad);
    show('console errors', errors);
    await context.close();
  }
}
await browser.close();
