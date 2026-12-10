// AGV R1 fixes, OC part: live re-run of the controls that read the changed data (MSW mock, :5173).
// Usage: node scripts/parity/gates/agv/oc-saa/fix-oc.mjs [1280|390]. Out: ./out/fix-oc-<w>.json
// G-1 salary rows «N gün gəlib · M iş günü» (Dec, Oct), G-5 month switch + Escape, the ask still on a typed amount,
// G-2 «Rol adı» placeholder accepted (one POST, toast) and a system name still refused.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const log = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function openSalary(page) {
  await page.getByRole('button', { name: /^(Məsrəf)$/ }).first().click();
  await wait(1200);
  await page.getByRole('button', { name: /Maaş hesabla/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 8000 });
  await wait(900);
  return dialog;
}

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/finance', width, height);
  await wait(1500);
  let dialog = await openSalary(page);
  log.december = await dialog.getByText(/gün gəlib/).allInnerTexts();
  await dialog.getByLabel('Ay', { exact: true }).fill('2026-10');
  await wait(1300);
  log.october = await dialog.getByText(/gün gəlib/).allInnerTexts();
  await page.keyboard.press('Escape');
  await wait(600);
  log.monthOnlyEscape = {
    dialogs: await page.getByRole('dialog').count(),
    ask: await page.getByText('Yazdıqlarınız yadda saxlanmayıb. Bağlansın?').count(),
  };
  dialog = await openSalary(page);
  const amount = dialog.locator('input[inputmode="decimal"]').first();
  log.amountInputs = await dialog.locator('input[inputmode="decimal"]').count();
  if (log.amountInputs) {
    await amount.fill('123');
    await page.keyboard.press('Escape');
    await wait(500);
    log.typedEscape = {
      ask: await page.getByText('Yazdıqlarınız yadda saxlanmayıb. Bağlansın?').count(),
    };
    await page.getByRole('button', { name: 'Bəli, bağla' }).click().catch(() => {});
    await wait(500);
  }
  log.docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.context().close();

  const roles = await openApp(browser, '/registry/users', width, height);
  await wait(1500);
  const posts = [];
  roles.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/custom-roles')) posts.push(r.url());
  });
  await roles.getByRole('button', { name: 'Yeni rol' }).click();
  const roleDialog = roles.getByRole('dialog');
  await roleDialog.waitFor();
  const input = roleDialog.getByRole('textbox').first();
  log.placeholder = await input.getAttribute('placeholder');
  await input.fill('Mühasib');
  await roleDialog.getByRole('button', { name: /Əlavə et/ }).click();
  await wait(500);
  log.systemName = { error: await roleDialog.getByText(/adlı rol artıq var/).allInnerTexts(), posts: posts.length };
  await input.fill((log.placeholder ?? '').replace(/^məs\.\s*/, ''));
  await roleDialog.getByRole('button', { name: /Əlavə et/ }).click();
  await wait(1200);
  log.example = {
    posts: posts.length,
    dialogs: await roles.getByRole('dialog').count(),
    toast: await roles.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim())),
  };
  await roles.context().close();
} finally {
  await browser.close();
}
writeFileSync(new URL(`fix-oc-${width}.json`, outDir), JSON.stringify(log, null, 2));
console.log(JSON.stringify(log, null, 1));
