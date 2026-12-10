// Usage: node scripts/parity/gates/agv/oc/salary-app.mjs [width] - salary dialog sub-line «{n} gün gəlib · {m} iş günü»
// (OC-1, OC-1a) in az and en, plus the Gəlir head at this width.
import { box, openApp, save, withBrowser } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const log = [];
async function openSalary(page) {
  await page.getByRole('button', { name: /^(Məsrəf|Expenses?)$/ }).first().click();
  await page.waitForTimeout(1200);
  const button = page.getByRole('button', { name: /Maaş hesabla|Calculate salar/ });
  log.push({ salaryButton: await button.count(), disabled: await button.first().isDisabled().catch(() => 'n/a') });
  await button.first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 8000 });
  await page.waitForTimeout(800);
  return dialog;
}
await withBrowser(async (browser) => {
  const page = await openApp(browser, '/finance', width, height);
  await page.waitForTimeout(1500);
  const head = page.getByRole('heading', { name: 'Satış xülasəsi' });
  const card = page.locator('section', { has: head });
  log.push({ head: await card.locator('p').first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), text: el.textContent, overflow: el.scrollWidth > el.clientWidth };
  }) });
  log.push({ docOverflow: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) });
  let dialog = await openSalary(page);
  const lines = dialog.getByText(/gün gəlib/);
  log.push({ az: await lines.allInnerTexts() });
  if (await lines.count()) log.push({ azBox: await box(lines.first()) });
  // October 2026: the mock seed has attendance days of emp-f1-1 / emp-f1-2 (src/mocks/attendance.ts:106-110).
  await dialog.getByLabel('Ay', { exact: true }).fill('2026-10');
  await page.waitForTimeout(1200);
  log.push({ october: await dialog.getByText(/gün gəlib/).allInnerTexts(), rows: (await dialog.innerText()).slice(0, 900) });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  if (await page.getByRole('dialog').count()) {
    log.push({ afterEsc: await page.getByRole('dialog').innerText().then((t) => t.slice(0, 200)) });
    await page.getByRole('button', { name: 'Bəli, bağla' }).click();
    await page.waitForTimeout(500);
  }
  await page.getByRole('button', { name: 'Dili dəyiş' }).click().catch(() => log.push('no EN'));
  await page.waitForTimeout(1000);
  dialog = await openSalary(page).catch((e) => (log.push({ enOpen: String(e).slice(0, 200) }), null));
  if (dialog) log.push({ en: await dialog.getByText(/attended/).allInnerTexts() });
  await page.screenshot({ path: new URL(`./out/salary-${width}.png`, import.meta.url).pathname.slice(1) });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Change language' }).click().catch(() => {});
  await page.context().close();
});
save(`salary-app-${width}.json`, log);
console.log(JSON.stringify(log, null, 1).slice(0, 5000));
