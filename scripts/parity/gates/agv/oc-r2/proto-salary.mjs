// AGV gate OC round 2: prototype salary dialog month switch (P:12051-12053) with the owner's data.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/agv/oc-r2/proto-salary.mjs [1280|390].
// Out: ./out/proto-salary-<w>.json (gitignored). Own browser, closed in finally.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, openProto } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const log = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
try {
  const page = await openProto(browser, width, height);
  const click = async (text) => {
    if (!(await page.getByText(text, { exact: true }).first().isVisible().catch(() => false))) {
      const menu = page.locator('button[title*="Menyu"], button[aria-label*="enu"]').first();
      if (await menu.count()) await menu.click().catch(() => {});
      await wait(400);
    }
    await page.getByText(text, { exact: true }).first().click();
    await wait(1200);
  };
  await click('Maliyyə');
  await click('Məsrəf').catch((e) => (log.mesref = String(e).slice(0, 160)));
  const openSalary = async () => {
    await page.getByText(/Maaş hesabla/).first().click();
    await wait(1000);
  };
  await page.getByText(/Maaş hesabla/).first().click({ timeout: 8000 }).catch((e) => (log.open = String(e).slice(0, 160)));
  await wait(1000);
  const month =page.locator('input[type="month"]').first();
  log.startMonth = await month.inputValue().catch((e) => String(e).slice(0, 160));
  const amounts = page.locator('input[type="number"], input[inputmode="decimal"]');
  log.amountInputs = await amounts.count();
  log.firstAmount = await amounts.first().inputValue().catch(() => 'n/a');
  await amounts.first().fill('123').catch((e) => (log.fill = String(e).slice(0, 160)));
  await wait(300);
  log.typed = await amounts.first().inputValue().catch(() => 'n/a');
  await month.fill('2026-10').catch((e) => (log.monthFill = String(e).slice(0, 160)));
  await wait(900);
  log.afterMonth = {
    month: await month.inputValue().catch(() => 'n/a'),
    amount: await amounts.first().inputValue().catch(() => 'n/a'),
    confirmText: await page.getByText(/yadda saxlanmayıb|Bağlansın/).count(),
  };
  await page.keyboard.press('Escape');
  await wait(600);
  log.escape = { monthInputs: await page.locator('input[type="month"]').count() };
  if (log.escape.monthInputs) {
    // The overlay itself (the prototype closes the card on a backdrop click).
    log.overlay = await page.locator('[data-dc-tpl="4625"]').first().innerText().then((t) => t.slice(0, 200)).catch(() => 'n/a');
    await page.mouse.click(3, 3);
    await wait(600);
    // P:4099 «İmtina» (salaryClose P:12052).
    if (await page.locator('input[type="month"]').count()) {
      await page.getByText('İmtina', { exact: true }).last().click({ timeout: 5000 }).catch((e) => (log.imtina = String(e).slice(0, 160)));
      await wait(600);
    }
    log.afterBackdrop = { monthInputs: await page.locator('input[type="month"]').count() };
  }
  await page.getByText(/Maaş hesabla/).first().click({ timeout: 5000 }).catch((e) => (log.reopen = String(e).slice(0, 160)));
  await wait(1000);
  log.reopenMonth = await page.locator('input[type="month"]').first().inputValue({ timeout: 3000 }).catch(() => 'n/a');
  await page.context().close();
} finally {
  await browser.close();
}
writeFileSync(new URL(`proto-salary-${width}.json`, outDir), JSON.stringify(log, null, 2));
console.log(JSON.stringify(log, null, 1));
