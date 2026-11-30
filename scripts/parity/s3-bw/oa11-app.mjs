// Phase OA slice OA11 (owner Q519 b = Q353 a, 2026-11-30): the user note is live, sent as `note` on the create / edit
// when it has text, `null` when an edit empties a stored note (pending BR-71). Measured on http://localhost:5173 (dev
// server: npx vite) as the Sahib, Reyestr › Sistem girişi & Rollar: the create dialog's note field, the POST / PATCH
// bodies, the row's note after each save, /v1 answers >= 400, console errors, page overflow (also with the dialog open).
// Usage: node scripts/parity/s3-bw/oa11-app.mjs [width] > scripts/parity/s3-bw/out/oa11-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const page = await openApp(browser, '/registry/users', width);
const errors = [];
const bad = [];
const bodies = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('request', (r) => {
  if (/\/v1\/users(\/[^/]+)?$/.test(new URL(r.url()).pathname) && ['POST', 'PATCH'].includes(r.method()))
    bodies.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData()}`);
});
page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${new URL(r.url()).pathname}`));
await page.waitForLoadState('networkidle');
const overflow = () =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
/** The note line of a person's «Ad» cell (the warning-coloured span under the e-mail), or null. */
const noteOf = (name) =>
  page.evaluate((who) => {
    const cell = [...document.querySelectorAll('td')].find((td) => td.querySelector('p')?.textContent === who);
    return cell?.querySelector('span.text-warning')?.textContent ?? null;
  }, name);

// Create with a note.
await page.getByRole('button', { name: 'Yeni istifadəçi' }).first().click();
let dialog = page.getByRole('dialog', { name: 'Yeni istifadəçi' });
await dialog.waitFor();
const note = dialog.getByLabel(/^Qeyd/);
show('create note field', {
  enabled: await note.isEnabled(),
  maxLength: await note.getAttribute('maxlength'),
  soonHint: await dialog.locator('[title="Tezliklə"]').count(),
});
show('overflow (dialog open)', await overflow());
await dialog.getByLabel(/^Ad Soyad/).fill('OA11 Qeydli');
await dialog.getByLabel(/^E-poçt/).fill(`oa11-${width}@shoomla.az`);
await dialog.getByLabel(/^Rol/).selectOption('ACCOUNTANT');
await note.fill('  Kassaya baxır, həftədə bir hesabat  ');
await dialog.getByRole('button', { name: 'Əlavə et' }).click();
await dialog.waitFor({ state: 'detached' });
await page.waitForTimeout(600);
show('row note after create', await noteOf('OA11 Qeydli'));

// Edit Elşən: change the note, then empty it.
const editElsen = async (value) => {
  await page.getByRole('button', { name: 'Redaktə et: Elşən Quliyev' }).first().click();
  dialog = page.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
  await dialog.waitFor();
  const field = dialog.getByLabel(/^Qeyd/);
  const before = await field.inputValue();
  await field.fill(value);
  await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
  await dialog.waitFor({ state: 'detached' });
  await page.waitForTimeout(600);
  return before;
};
show('edit 1 field before', await editElsen('Yalnız Quba kassası'));
show('row note after edit 1', await noteOf('Elşən Quliyev'));
show('edit 2 field before', await editElsen(''));
show('row note after edit 2 (cleared)', await noteOf('Elşən Quliyev'));

show('request bodies', bodies);
show('overflow', await overflow());
show('/v1 >= 400', [...new Set(bad)]);
show('console errors', errors);
await browser.close();
