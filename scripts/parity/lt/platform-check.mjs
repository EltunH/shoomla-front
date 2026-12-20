// LT platform live check at 1280 / 390: İcmal, Lisenziya, Sessiyalar, Platforma auditi as admin@: no overflow, every
// «i» opens inside the viewport, the KPI cards of a row are even.
// Usage: node scripts/parity/lt/platform-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { APP_URL, chromium } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await context.newPage();
    await p.goto(APP_URL + '/platform/login');
    await p.getByLabel(/E-poçt/i).fill('admin@shoomla.az');
    await p.getByLabel(/Şifrə/i).fill('demo1234');
    await p.getByRole('button', { name: /Daxil ol/i }).click();
    await p.getByText('Elçin Rəhimov').first().waitFor({ state: 'attached' });
    for (const [name, path] of [
      ['overview', '/platform'],
      ['licences', '/platform/licences'],
      ['sessions', '/platform/sessions'],
      ['audit', '/platform/audit'],
    ]) {
      await p.goto(APP_URL + path);
      await p.getByRole('heading', { level: 1 }).waitFor();
      await p.waitForTimeout(1200);
      const facts = await p.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        sub: document.querySelector('h1')?.parentElement?.parentElement?.querySelector('p')?.textContent ?? null,
      }));
      console.log(w, name, JSON.stringify(facts));
      await p.screenshot({ path: `${OUT}platform-${name}-${w}.png`, fullPage: true });
      const tips = p.locator('main button[aria-label="İzah"]');
      const count = await tips.count();
      for (let i = 0; i < count; i++) {
        await tips.nth(i).scrollIntoViewIfNeeded();
        await tips.nth(i).click();
        await p.waitForTimeout(250);
        const box = await p.evaluate(() => {
          const d = document.querySelector('[role="dialog"]');
          if (!d) return null;
          const r = d.getBoundingClientRect();
          return { x: Math.round(r.x), right: Math.round(r.right), vw: window.innerWidth, text: d.textContent.slice(0, 50) };
        });
        console.log(w, name, 'tip', i, JSON.stringify(box));
        await p.keyboard.press('Escape');
        await p.waitForTimeout(150);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
