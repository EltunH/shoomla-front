// Wage record detail own run, app: the detail of MS-021 (auto wage) and MS-002 (manual) from the Məsrəf list.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/wage-detail.mjs [width]
import { chromium, openApp, show } from '../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/finance');
  await p.getByRole('tab', { name: /Məsrəf/ }).or(p.getByRole('button', { name: /^Məsrəf/ })).first().click();
  await p.waitForTimeout(1500);
  for (const doc of ['MS-021', 'MS-002']) {
    await p.getByRole('button', { name: `${doc} — ətraflı bax` }).first().click();
    const d = p.getByRole('dialog');
    await d.waitFor();
    await p.waitForTimeout(600);
    show(`${doc} detail`, (await d.innerText()).replace(/\n+/g, ' | ').slice(0, 900));
    await d.getByRole('button', { name: 'Bağla' }).last().click();
    await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
