// AGV OC closeout R2-3: the salary dialog reopens on the last chosen month (P:12051, P:11962), a month change alone
// still closes without the ask (OC G-5 / N-4), and the month is not kept after leaving the page. MSW mock :5173, own
// browser closed in finally. Usage: node scripts/parity/gates/agv/closeout/oc-r2-3.mjs [1280|390].
// Out: ./out/oc-r2-3-<w>.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const log = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

async function openSalary(page) {
  await page.getByRole('button', { name: /^(Məsrəf)$/ }).first().click();
  await wait(1200);
  await page.getByRole('button', { name: /Maaş hesabla/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 8000 });
  await wait(1000);
  return dialog;
}
const month = (dialog) => dialog.getByLabel('Ay', { exact: true });
const state = async (page) => ({
  dialogs: await page.getByRole('dialog').count(),
  ask: await page.getByText(ASK).count(),
});

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/finance', width, height);
  await wait(1500);
  let dialog = await openSalary(page);
  log.first = await month(dialog).inputValue();
  await month(dialog).fill('2026-10');
  await wait(1200);
  await page.keyboard.press('Escape');
  await wait(600);
  log.monthOnlyEscape = await state(page);
  dialog = await openSalary(page);
  log.reopenAfterEscape = await month(dialog).inputValue();
  // Outside click after another month: closes, no ask; reopen on that month.
  await month(dialog).fill('2026-09');
  await wait(1200);
  await page.mouse.click(3, height - 3);
  await wait(600);
  log.monthOnlyOutside = await state(page);
  if (log.monthOnlyOutside.dialogs) await page.keyboard.press('Escape');
  dialog = await openSalary(page);
  log.reopenAfterOutside = await month(dialog).inputValue();
  // Same month again: still the chosen one, no change; cleared input ignored.
  await month(dialog).fill('');
  await wait(600);
  log.clearedValue = await month(dialog).inputValue();
  await page.keyboard.press('Escape');
  await wait(600);
  dialog = await openSalary(page);
  log.reopenAfterCleared = await month(dialog).inputValue();
  await page.keyboard.press('Escape');
  await wait(600);
  // Leave the page and come back: the page's own month again (not persisted beyond the page).
  await page.locator('a:visible', { hasText: /^İdarə paneli$|^Panel$/ }).first().click().catch(() => {});
  await wait(1200);
  log.leftTo = page.url();
  await page.locator('a:visible', { hasText: /^Maliyyə$/ }).first().click().catch(() => {});
  await wait(1500);
  log.backTo = page.url();
  dialog = await openSalary(page);
  log.reopenAfterLeaving = await month(dialog).inputValue();
  log.overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
} finally {
  await browser.close();
  writeFileSync(new URL(`oc-r2-3-${width}.json`, outDir), JSON.stringify(log, null, 2));
}
console.log('saved', `oc-r2-3-${width}.json`);
