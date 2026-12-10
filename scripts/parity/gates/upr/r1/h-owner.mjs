// B1 for an OWNER user: Tural made Sahib through the user form; his row keeps the pencil and loses «Fərdi icazələr»;
// the mock refuses his row (403) and lists no farmOverrides. Also the PUT for the Sahib's own user (BR-185 «Done when»).
import { api, chromium, newPage, save, signIn, toasts } from './lib.mjs';

const R = { errors: {} };
const browser = await chromium.launch();
try {
  const { context, page } = await newPage(browser, 1280, 900, 'f1');
  await signIn(page, 'sahib@shoomla.az');
  const table = page.getByRole('table', { name: 'İstifadəçilər' });
  await table.waitFor();
  const row = table.getByRole('row').filter({ hasText: 'menecer@shoomla.az' });
  try {
    R.before = await row.getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')));
    await row.getByRole('button', { name: 'Redaktə et: Tural Quliyev' }).click();
    const form = page.getByRole('dialog', { name: /Redaktə — istifadəçi/ });
    await form.waitFor();
    R.formSelects = await form.locator('select').evaluateAll((s) => s.map((x) => [x.labels?.[0]?.innerText, x.value]));
    const roleSelect = form.locator('select').first();
    await roleSelect.selectOption('OWNER');
    await form.getByRole('button', { name: 'Yadda saxla' }).click();
    R.toasts = await toasts(page, 1500);
    await page.waitForTimeout(800);
    R.after = await row.getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')));
    const users = (await api(page, 'GET', '/users')).body.data;
    R.turalOverrides = users.find((u) => u.id === 'u-man')?.farmOverrides;
    R.turalGet = (await api(page, 'GET', '/users/u-man/permissions?farmId=f1')).status;
    R.ownGet = (await api(page, 'GET', '/users/u-owner/permissions?farmId=f1')).status;
    R.ownPut = (await api(page, 'PUT', '/users/u-owner/permissions', { farmId: 'f1', modules: {}, toggles: [], updatedAt: null })).status;
    R.noFarm = (await api(page, 'GET', '/users/u-agr/permissions')).body;
  } catch (error) {
    R.errors.main = String(error).slice(0, 400);
  }
  await context.close();
} finally {
  save('h-owner.json', R);
  await browser.close();
}
