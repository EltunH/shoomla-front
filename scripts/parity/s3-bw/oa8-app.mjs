// Phase OA slice OA8 (owner Q494 re-decided, 2026-11-30): the hand norm of a task type is a live input again (row and
// form), Q236 a validation, sent on the pending path BR-29 `PUT /v1/task-types/{id}/norm {farmId, normMilli | null}`.
// Measured on http://localhost:5173 (dev server: npx vite), Reyestr › Əməliyyatlar: the Sahib's inputs (values, a
// save, an invalid text, a clear), the form (a new task with a norm), the detail, the Mühasib's read texts, the en
// label and error; the PUT / POST bodies, /v1 answers >= 400, console errors, page overflow.
// Usage: node scripts/parity/s3-bw/oa8-app.mjs [width] > scripts/parity/s3-bw/out/oa8-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

function watch(page) {
  const seen = { errors: [], bad: [], bodies: [] };
  page.on('console', (m) => m.type() === 'error' && seen.errors.push(m.text()));
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (/\/v1\/task-types(\/[^/]+(\/norm)?)?$/.test(path) && ['POST', 'PATCH', 'PUT'].includes(r.method()))
      seen.bodies.push(`${r.method()} ${path.replace(/task-types\/[^/]+/, 'task-types/{id}')} ${r.postData()}`);
  });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  return seen;
}
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
/** The «Norma» cell (5th) of the row whose first cell is `name`. */
const normCell = (page, name) =>
  page.evaluate((who) => {
    const row = [...document.querySelectorAll('table tbody tr')].find(
      (tr) => tr.querySelector('td')?.textContent.trim() === who,
    );
    const cell = row?.querySelectorAll('td')[4];
    const input = cell?.querySelector('input');
    return input ? `input[${input.value}] placeholder=${input.placeholder}` : (cell?.textContent ?? null);
  }, name);
const saved = (page) => page.getByText('Yadda saxlanıldı').first().waitFor({ timeout: 5000 }).then(() => true, () => false);

// The Sahib (writer) on his orchard.
{
  const page = await openApp(browser, '/registry/tasks', width);
  const seen = watch(page);
  await page.waitForLoadState('networkidle');
  console.log(`== sahib@ az @${width}`);
  for (const name of ['Kölgələmə toru', 'Budama', 'Baxış işi']) show(`cell ${name}`, await normCell(page, name));
  const budama = page.getByRole('textbox', { name: 'Norma — adambaşı/gün: Budama' });
  await budama.fill('1,5');
  await budama.press('Enter');
  show('Budama 1,5 + Enter saved toast', await saved(page));
  await page.waitForTimeout(600);
  show('cell Budama after', await normCell(page, 'Budama'));
  const tie = page.getByRole('textbox', { name: 'Norma — adambaşı/gün: İplə bağlama' });
  await tie.fill('12abc');
  await tie.blur();
  await page.waitForTimeout(300);
  show('İplə bağlama «12abc» error', await page.getByRole('alert').allTextContents());
  await tie.press('Escape');
  const again = page.getByRole('textbox', { name: 'Norma — adambaşı/gün: Budama' });
  await again.fill('');
  await again.blur();
  await page.waitForTimeout(800);
  show('cell Budama after clear', await normCell(page, 'Budama'));
  show('overflow', await overflow(page));

  // The form: a new task with a norm.
  await page.getByRole('button', { name: 'Yeni əməliyyat' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
  await dialog.waitFor();
  const norm = dialog.getByLabel(/^Norma — adambaşı\/gün \(bu bağ üçün\)/);
  show('form norm field', { enabled: await norm.isEnabled(), placeholder: await norm.getAttribute('placeholder'), soon: await dialog.locator('[title="Tezliklə"]').count() });
  show('overflow (form open)', await overflow(page));
  await dialog.getByLabel(/^Ad/).first().fill(`OA8 iş ${width}`);
  await norm.fill('2,5');
  await dialog.getByRole('button', { name: 'Əlavə et' }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.waitForTimeout(800);
  show(`cell OA8 iş ${width}`, await normCell(page, `OA8 iş ${width}`));

  // The detail.
  await page.getByRole('button', { name: 'Kölgələmə toru', exact: true }).first().click();
  const detail = page.getByRole('dialog', { name: 'Kölgələmə toru' });
  await detail.waitFor();
  show('detail norm row', await detail.evaluate((root) =>
    [...root.querySelectorAll('dl > div')].map((row) => [...row.children].map((part) => part.textContent).join(' | ')).find((text) => text.startsWith('Norma'))));
  await page.keyboard.press('Escape');

  show('request bodies', seen.bodies);
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
  await page.context().close();
}

// The Mühasib (reader).
{
  const page = await openApp(browser, '/registry/tasks', width, 900, 'muhasib@shoomla.az');
  const seen = watch(page);
  await page.waitForLoadState('networkidle');
  console.log(`== muhasib@ az @${width}`);
  for (const name of ['Kölgələmə toru', 'Budama']) show(`cell ${name}`, await normCell(page, name));
  show('inputs in the table', await page.locator('table input[type="text"]').count());
  show('overflow', await overflow(page));
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
  await page.context().close();
}

// The Sahib in English: the label and the error.
{
  const page = await openApp(browser, '/registry/tasks', width);
  const seen = watch(page);
  await page.evaluate(() => {
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 }));
  });
  await page.reload();
  await page.waitForLoadState('networkidle');
  console.log(`== sahib@ en @${width}`);
  const input = page.getByRole('textbox', { name: /^Norm — per person\/day: / }).first();
  show('first en label', await input.getAttribute('aria-label'));
  show('first en placeholder', await input.getAttribute('placeholder'));
  await input.fill('0');
  await input.blur();
  await page.waitForTimeout(300);
  show('en error', await page.getByRole('alert').allTextContents());
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
  await page.context().close();
}
await browser.close();
