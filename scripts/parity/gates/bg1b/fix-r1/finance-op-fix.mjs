// BG1b round 1 fixes G-28 / G-29: the Sahib opens Maliyyə «Baxır» for the Operator on Quba (money off, its default);
// operator@ opens Maliyyə: no 403, no refusal; «İxrac» on Məsrəf and on Ziyan offers no money file; baxis@ (money on
// by default) still gets them. Usage: node scripts/parity/gates/bg1b/fix-r1/finance-op-fix.mjs [width=1280]
import { dlg, launchLocked, pickFarm, show, start, wait } from './lib.mjs';
import { financeTab } from '../../../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
let bad = [];
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
async function signOutIn(page, email) {
  if (width < 768) { const b = page.getByRole('button', { name: 'Menyunu aç' }); if (await b.isVisible().catch(() => false)) { await b.click(); await wait(page, 400); } }
  await page.getByRole('button', { name: 'Çıxış' }).last().click();
  await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(page, 1800);
}
async function go(page, path) {
  await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(page, 1500);
}
const refusals = (page) => page.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => /icazəniz yoxdur|Yenidən cəhd|alınmadı/i.test(t)));
async function exportTypes(page, tag) {
  await page.getByRole('button', { name: 'İxrac' }).first().click(); await wait(page, 700);
  const types = await dlg(page).locator('select option, [role=radio], [role=option]').allInnerTexts();
  show(`${tag} export types`, types.map((t) => t.trim()).filter(Boolean));
  await page.keyboard.press('Escape'); await wait(page, 300);
  const open = await page.locator('[role=dialog]:visible').count();
  if (open) await dlg(page).getByRole('button', { name: /Bağla|Ləğv et/ }).first().click().catch(() => {});
  await wait(page, 300);
}

try {
  const page = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
  page.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
  await step('raise', async () => {
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
    const modal = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
    await modal.getByRole('button', { name: 'Maliyyə: Baxır' }).click(); await wait(page, 900);
    await modal.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  });
  await step('operator', async () => {
    await signOutIn(page, 'operator@shoomla.az');
    bad = [];
    await go(page, '/finance');
    show(`G-28 operator /finance @${width}`, { refusals: await refusals(page), bad: bad.splice(0) });
    await financeTab(page, width, 'Məsrəf'); await wait(page, 800);
    await exportTypes(page, 'G-29 operator Məsrəf');
    await financeTab(page, width, 'Ziyan'); await wait(page, 800);
    await exportTypes(page, 'G-29 operator Ziyan');
    show('G-28 operator 4xx during the tabs', bad.splice(0));
  });
  await step('baxis', async () => {
    await signOutIn(page, 'baxis@shoomla.az');
    await go(page, '/finance');
    await financeTab(page, width, 'Məsrəf'); await wait(page, 800);
    await exportTypes(page, 'G-29 baxis (money on) Məsrəf');
  });
} finally {
  await browser.close();
}
