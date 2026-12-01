// Gate BG1a checker E: a writer who does not cover every farm (sezon@, Owner of two named orchards) and the units
// (openapi /v1/units writes «a caller who covers every farm (D20)»; owner Q495 a). Saves one unit in the MSW page.
// Usage: node scripts/parity/gates/bg1a/E-unitscope.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/units', width, 900, 'sezon@shoomla.az');
  page.on('response', (r) => {
    if (r.url().includes('/v1/units') && r.request().method() !== 'GET')
      show('HTTP', `${r.status()} ${r.request().method()} ${r.url()}`);
  });
  await page.waitForTimeout(1200);
  const btn = page.getByRole('button', { name: 'Yeni vahid' });
  show('units «Yeni vahid» buttons', await btn.count());
  show('units switches', await page.getByRole('switch').count());
  if (await btn.count()) {
    await btn.first().click();
    await page.waitForTimeout(800);
    const d = page.getByRole('dialog').last();
    await d.getByLabel(/Vahid adı/).fill('Kisə');
    const short = d.getByLabel(/Qısa/);
    if (await short.count()) await short.first().fill('ks');
    await d.getByRole('button', { name: /Yadda saxla|Əlavə et|Saxla/ }).first().click();
    await page.waitForTimeout(1200);
    show('toasts', await page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.trim())));
    show('dialog open', await page.getByRole('dialog').count());
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
  await page.evaluate(() => {
    window.history.pushState({}, '', '/registry/tasks');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.waitForTimeout(1300);
  await page.getByRole('button', { name: 'Yeni əməliyyat' }).first().click();
  await page.waitForTimeout(900);
  show(
    'task form unit options',
    await page.getByRole('dialog').last().getByRole('combobox', { name: /Vahid/ }).first().locator('option').allInnerTexts(),
  );
} finally {
  await browser.close();
}
