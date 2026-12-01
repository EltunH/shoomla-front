// Gate BG1a round 1, checker C: OA8 S8-8 .. S8-10 and S8-18 on the app with the norm route stubbed (404 = the real
// backend without BR-29, 500, a slow answer): the inline refusal by name, blur again sends nothing, the generic toast,
// the read-only busy input with one PUT, and the form's refusal toast after the task's own save.
// Usage: node scripts/parity/gates/bg1a/C-norm-refusal-app.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/tasks', width);
  await page.waitForTimeout(1200);
  let mode = 404; let puts = 0;
  await page.route(/\/v1\/task-types\/[^/]+\/norm$/, async (route) => {
    puts += 1;
    if (mode === 'slow') { await new Promise((r) => setTimeout(r, 2500)); return route.continue(); }
    return route.fulfill({ status: mode, contentType: 'application/json', body: JSON.stringify({ error: { code: mode === 404 ? 'NOT_FOUND' : 'INTERNAL', message: 'stub' } }) });
  });
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const box = page.getByRole('textbox', { name: 'Norma — adambaşı/gün: Budama' });
  await box.fill('5'); await box.blur(); await page.waitForTimeout(900);
  show('404', { puts, alerts: await page.getByRole('alert').allInnerTexts(), value: await box.inputValue() });
  await box.focus(); await box.blur(); await page.waitForTimeout(600);
  show('404 blur again', { puts });
  mode = 500;
  await box.fill('6'); await box.blur(); await page.waitForTimeout(900);
  show('500', { puts, alerts: await page.getByRole('alert').allInnerTexts(), toasts: await toasts(), value: await box.inputValue() });
  mode = 'slow';
  await box.fill('7'); await box.blur(); await page.waitForTimeout(300);
  show('slow while pending', { puts, readOnly: await box.evaluate((i) => i.readOnly), busy: await box.getAttribute('aria-busy') });
  await box.press('Enter'); await page.waitForTimeout(3200);
  show('slow after', { puts, value: await box.inputValue(), toasts: await toasts() });
  mode = 404;
  const before = puts;
  await page.locator('main').getByRole('button', { name: 'Yeni əməliyyat', exact: true }).click();
  const d = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
  await d.getByLabel(/^Ad/).fill('Gate C 404');
  await d.getByLabel(/^Norma/).fill('3');
  await d.getByRole('button', { name: 'Əlavə et' }).click(); await page.waitForTimeout(1500);
  show('form 404', { puts: puts - before, toasts: await toasts(), open: await d.isVisible().catch(() => false), row: await page.locator('table tbody tr').filter({ hasText: 'Gate C 404' }).count() });
} finally {
  await browser.close();
}
