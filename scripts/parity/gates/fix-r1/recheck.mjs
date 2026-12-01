// Live re-check of the BG1a / BG4 round 1 fixes on the dev server (MSW mock; writes stay in the page).
// Usage: node scripts/parity/gates/fix-r1/recheck.mjs [width] > scripts/parity/gates/fix-r1/out/recheck-<width>.txt
import { chromium, openApp, APP_URL } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const failures = [];
const consoleErrors = [];

function watch(page, who) {
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      failures.push(`${who} ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(`${who} ${m.text().slice(0, 160)}`);
  });
}
async function as(email, path, farm = 'Quba Bağı') {
  const page = await openApp(browser, '/', width, 900, email);
  watch(page, email);
  if (farm) {
    try {
      await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
      await page.getByRole('menuitemradio', { name: new RegExp(`^${farm}`) }).click();
      await wait(page, 600);
    } catch {
      show(`${email} farm pick failed`, farm);
      await page.keyboard.press('Escape');
    }
  }
  await page.goto(`${APP_URL}${path}`);
  await wait(page, 1500);
  return page;
}
const dialogText = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 400)));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((t) => t.innerText.trim()));
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function step(tag, fn) {
  try {
    await fn();
  } catch (error) {
    show(`${tag} FAILED`, String(error).slice(0, 200));
  }
}

await step('BG1a G-1 units «Kiloqram» / «kq2»', async () => {
  const p = await as('sahib@shoomla.az', '/registry/units', null);
  await p.getByRole('button', { name: 'Yeni vahid' }).click();
  const d = p.getByRole('dialog', { name: 'Yeni vahid' });
  await d.getByLabel(/Vahid adı/).fill('Kiloqram');
  await d.getByLabel(/Qısaltma/).fill('kq2');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(p);
  show('G-1 dialog', await dialogText(p));
  await d.getByLabel(/Vahid adı/).fill('Ədəd.');
  await wait(p, 900);
  show('G-27 units «Ədəd.» dialog', await dialogText(p));
  show('overflow', await overflow(p));
  await p.close();
});

await step('BG1a G-3 yeni@ units write controls', async () => {
  const p = await as('yeni@shoomla.az', '/registry/units', null);
  show('G-3 «Yeni vahid» buttons', await p.getByRole('button', { name: 'Yeni vahid' }).count());
  show('G-3 switches', await p.getByRole('switch').count());
  await p.close();
});

await step('BG1a G-9 «Üzüm» category', async () => {
  const p = await as('sahib@shoomla.az', '/registry/products');
  const before = await p.locator('main tbody tr, main [data-card]').count();
  await p.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' }).click();
  const d = p.getByRole('dialog');
  await d.getByLabel(/Ad/).fill('Üzüm');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(p, 250);
  show('G-9 toast', await p.locator('body').evaluate((b) => b.innerText.match(/«Üzüm»[^\n]*/)?.[0] ?? null));
  await wait(p, 550);
  show('G-9 rows before / after', [before, await p.locator('main tbody tr, main [data-card]').count()]);
  show('G-9 pressed chips', await p.getByRole('group', { name: 'Kateqoriyalar' }).locator('[aria-pressed=true]').allInnerTexts());
  await p.close();
});

await step('BG1a G-15 / G-16 task norms', async () => {
  const p = await as('sahib@shoomla.az', '/registry/tasks');
  show('G-15 Dərmanlama placeholder', await p.getByRole('textbox', { name: 'Norma — adambaşı/gün: Dərmanlama' }).getAttribute('placeholder'));
  show('G-15 Budama placeholder', await p.getByRole('textbox', { name: 'Norma — adambaşı/gün: Budama' }).getAttribute('placeholder'));
  await p.getByRole('button', { name: 'Budama' }).first().click();
  await wait(p);
  show('G-16 detail', await dialogText(p));
  await p.close();
  const all = await as('sahib@shoomla.az', '/registry/tasks', 'Bütün bağlar');
  show('G-15 all-farms rows', await all.locator('main tbody tr').evaluateAll((rows) => rows.slice(0, 4).map((r) => r.innerText.replace(/\s+/g, ' '))));
  await all.close();
});

await step('BG1a G-18 yeni@ materials', async () => {
  const p = await as('yeni@shoomla.az', '/registry/materials', null);
  show('G-18 materials rows', await p.locator('main tbody tr, main [data-card]').count());
  show('G-18 subtitle', await p.locator('main').evaluate((m) => m.innerText.match(/Reyestr · \d+ qeyd/)?.[0] ?? null));
  await p.close();
});

await step('BG1a G-23 Məsrəf quick add «Kommunal.»', async () => {
  const p = await as('sahib@shoomla.az', '/finance?tab=opex');
  await p.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
  const d = p.getByRole('dialog').first();
  await d.getByRole('combobox', { name: /^Kateqoriya/ }).fill('Kommunal.');
  await d.getByRole('button', { name: '+ «Kommunal.» — yeni kateqoriya kimi əlavə et' }).click();
  await wait(p);
  show('G-23 note', await d.getByRole('status').allInnerTexts());
  show('overflow', await overflow(p));
  await p.close();
});

await step('BG4 G-1 lake volume line, G-2 «Sil / Arxiv»', async () => {
  const p = await as('sahib@shoomla.az', '/irrigation');
  await p.getByRole('tab', { name: 'Göllər' }).click();
  await wait(p);
  await p.getByRole('listitem').filter({ hasText: 'Göl №1' }).getByRole('button', { name: 'Redaktə' }).click();
  const d = p.getByRole('dialog', { name: 'Gölü redaktə et' });
  show('G-1 saved', await d.getByText(/^= .* m³$|en × uzunluq/).allInnerTexts());
  await d.getByRole('textbox', { name: 'dərinlik, m' }).fill('4');
  show('G-1 changed', await d.getByText(/^= .* m³$|en × uzunluq/).allInnerTexts());
  show('G-2 Sahib «Sil / Arxiv»', await d.getByRole('button', { name: 'Sil / Arxiv' }).count());
  await d.getByRole('button', { name: 'İmtina' }).click();
  // G-4: the Göllər tab survives a trip to Sahə işləri.
  await p.getByRole('link', { name: 'Sahə işləri' }).first().click();
  await wait(p, 1200);
  await p.getByRole('link', { name: /Suvarma/ }).first().click();
  await wait(p, 1200);
  show('G-4 selected tab after return', await p.locator('[role=tab][aria-selected=true]').allInnerTexts());
  show('overflow', await overflow(p));
  await p.close();
});

await step('BG4 G-17 cancel reason cap', async () => {
  const p = await as('sahib@shoomla.az', '/field-work');
  const clear = p.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await wait(p, 800);
  await p.getByRole('button', { name: /— səhər planını ləğv et$/ }).first().click();
  await wait(p);
  const box = p.getByRole('dialog').getByRole('textbox').first();
  await box.fill('x'.repeat(205));
  show('G-17 cancel reason length', (await box.inputValue()).length);
  await p.close();
});

show('failures (/v1 >= 400)', failures);
show('console errors', consoleErrors);
await browser.close();
