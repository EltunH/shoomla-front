// LT gate round 1: which demo roles reach the dashboard, their «i» count / texts and the money-hidden states.
// Usage: node scripts/parity/gates/lt/r1-roles.mjs   (app on http://localhost:5173, MSW). Prints JSON lines.
import { chromium, openApp } from '../../proto.mjs';

const browser = await chromium.launch();
try {
  for (const who of ['menecer', 'muhasib', 'aqronom', 'operator', 'sezonbaxis', 'teskilat']) {
    const r = await openApp(browser, '/', 1280, 1000, `${who}@shoomla.az`);
    await r.goto('http://localhost:5173/');
    await r.waitForLoadState('networkidle');
    await r.waitForTimeout(800);
    const tb = r.locator('main button[aria-label="İzah"]');
    const texts = [];
    for (let i = 0; i < (await tb.count()); i++) {
      await tb.nth(i).click();
      texts.push((await r.getByRole('dialog').innerText()).trim().replace(/\n/g, ' / '));
      await r.keyboard.press('Escape');
      await r.waitForTimeout(150);
    }
    const main = (await r.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 500);
    console.log(who, JSON.stringify({ url: new URL(r.url()).pathname, tips: texts, main }));
  }
} finally {
  await browser.close();
}
