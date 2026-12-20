// LT settings live check at 1280 / 390: the login page without its subtitle, the export drawer's count box «i» opens
// inside the viewport, no horizontal overflow.
// Usage: node scripts/parity/lt/settings-check.mjs   (app on http://localhost:5173, MSW). Writes PNGs to scripts/parity/lt/out.
import { fileURLToPath } from 'node:url';
import { APP_URL, chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    const login = await context.newPage();
    await login.goto(APP_URL + '/login');
    await login.getByLabel('E-poçt').waitFor();
    console.log(
      w,
      'login',
      JSON.stringify(
        await login.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          subtitle: document.body.innerText.includes('Hesabınıza giriş edin'),
        })),
      ),
    );
    await login.screenshot({ path: `${OUT}settings-login-${w}.png` });
    await context.close();

    const p = await openApp(browser, '/finance?tab=write-offs', w, h);
    await p.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir').click();
    const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
    await drawer.getByText(/ sətir\.$/).waitFor();
    await drawer.getByRole('button', { name: 'İzah' }).click();
    await p.waitForTimeout(300);
    console.log(
      w,
      'export',
      JSON.stringify(
        await p.evaluate(() => {
          const dialogs = [...document.querySelectorAll('[role="dialog"]')];
          const tip = dialogs.find((d) => !d.textContent.includes('Hesabat tipi'));
          const r = tip?.getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            tip: r && { x: Math.round(r.x), right: Math.round(r.right), vw: window.innerWidth },
            tipText: tip?.textContent,
            subtitle: document.body.innerText.includes('Sistem mövcud datadan'),
          };
        }),
      ),
    );
    await p.screenshot({ path: `${OUT}settings-export-${w}.png` });
    await p.context().close();
  }
} finally {
  await browser.close();
}
