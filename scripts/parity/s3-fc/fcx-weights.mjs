// Group FC pre-gate reader check, item 4 (FC4 `formatWeight` default callers, sahib@, Quba Bağı): the weight strings of
// the callers that pass no `exactKg` (field-work fact lines, Əkmələr KPIs and seasons, the kassa movement detail, the
// party balance detail): whole kq below 1 000 kq, tons from it (`formatKg` / `formatTons`, unchanged since 0d1e61d^).
// Usage: node scripts/parity/s3-fc/fcx-weights.mjs [width=1280] > <outside the repo>
import { chromium, dlg, financeTab, navTo, show, start, step, wait } from './fcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const W = /\d[\s ]kq\b|\d[\s ]t\b/;
const mainLines = (p) => p.locator('main').innerText().then((t) => [...new Set(t.split('\n').map((x) => x.trim()).filter((x) => W.test(x)))].slice(0, 10));

try {
  const p = await start(browser, '/field-work', width);
  await step('G-1 field-work journal', async () => {
    const jt = p.locator('main').getByRole('tab', { name: 'Jurnal', exact: true });
    await ((await jt.count()) ? jt : p.locator('main').getByRole('button', { name: 'Jurnal', exact: true })).first().click();
    await wait(p, 1500);
    show('G-1 journal', await mainLines(p));
  });
  await step('G-2 plantings', async () => {
    await navTo(p, width, '/plantings');
    await wait(p, 1200);
    show('G-2 plantings', await mainLines(p));
  });
  // A receipt that names a sale reads «{product} — {qty} × {price}» (`linkContent`, MovementDialog.tsx).
  await step('G-3 kassa movement ÖD-001 (receipt of GS-002)', async () => {
    await financeTab(p, width, 'Kassa');
    await p.locator('main tr, main li').filter({ hasText: 'ÖD-001' }).first().click();
    await wait(p, 900);
    show('G-3 movement', (await dlg(p).innerText()).split('\n').map((x) => x.trim()).filter((x) => W.test(x)));
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  await step('G-4 party balance Aaf Meyvə MMC', async () => {
    await p.locator('main button', { hasText: 'Alacaq — kənar' }).first().click();
    await wait(p, 900);
    await p.getByRole('button', { name: 'Aaf Meyvə MMC — detallar' }).first().click();
    await wait(p, 900);
    show('G-4 party', (await dlg(p).innerText()).split('\n').map((x) => x.trim()).filter((x) => W.test(x)));
    await p.keyboard.press('Escape');
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
