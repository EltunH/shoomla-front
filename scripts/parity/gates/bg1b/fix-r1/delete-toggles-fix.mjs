// BG1b round 1 fix G-31 (owner Q580 a): the four «Silə bilər» toggles take effect. Before / after the Sahib switches
// them off on Quba (Menecer: Bağlar & Torpaq, Əkmələr, Materiallar; Mühasib: Maliyyə), the delete / void controls the
// role sees: kvartal «Sil», planting «Sil», tara type trash, Maliyyə ×. Usage: node …/delete-toggles-fix.mjs [width=1280]
import { launchLocked, pickFarm, show, start, wait } from './lib.mjs';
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
  await wait(page, 1600);
}
/** Delete / void controls in main: their names. */
const deletes = (page) => page.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.getClientRects().length).map((b) => (b.getAttribute('aria-label') || b.getAttribute('title') || b.innerText).trim()).filter((n) => /^Sil\b|Sil \(|ləğv|Ləğv|silinsin|Sil ·/.test(n)));

async function managerView(page, tag) {
  await go(page, '/orchards/f1k4');
  show(`${tag} kvartal f1k4`, await deletes(page));
  await go(page, '/plantings?parcel=f1k4');
  const variety = page.locator('main').getByRole('button', { name: /Cresthaven/ }).first();
  if (await variety.count()) { await variety.click(); await wait(page, 600); }
  show(`${tag} planting panel`, await deletes(page));
  await go(page, '/materials');
  await page.getByRole('button', { name: 'Tara', exact: true }).first().click(); await wait(page, 1200);
  show(`${tag} tara types`, (await deletes(page)).length);
}
async function accountantView(page, tag) {
  await go(page, '/finance?tab=cash');
  show(`${tag} kassa ×`, (await deletes(page)).length);
  await financeTab(page, width, 'Ziyan'); await wait(page, 1000);
  show(`${tag} Ziyan ×`, (await deletes(page)).length);
  await financeTab(page, width, 'Məsrəf'); await wait(page, 1000);
  show(`${tag} Məsrəf ×`, (await deletes(page)).length);
}

try {
  const page = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
  page.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
  await step('before', async () => {
    await signOutIn(page, 'menecer@shoomla.az'); await managerView(page, `before menecer @${width}`);
    await signOutIn(page, 'muhasib@shoomla.az'); await accountantView(page, 'before muhasib');
  });
  await step('switch off', async () => {
    await signOutIn(page, 'sahib@shoomla.az');
    await go(page, '/registry/users');
    await pickFarm(page, 'Quba Bağı');
    for (const [role, names] of [['Menecer', ['Bağlar & Torpaq: Silə bilər', 'Əkmələr & Mövsümlər: Silə bilər', 'Materiallar & Anbar: Silə bilər']], ['Mühasib', ['Maliyyə: Silə bilər']]]) {
      await page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${role}` }).click();
      const modal = page.getByRole('dialog', { name: `Rol icazələri — ${role}` });
      for (const name of names) { await modal.getByRole('switch', { name }).click(); await wait(page, 800); show(`${role} ${name}`, await modal.getByRole('switch', { name }).getAttribute('aria-checked')); }
      await modal.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 400);
    }
  });
  await step('after', async () => {
    await signOutIn(page, 'menecer@shoomla.az'); await managerView(page, 'after menecer');
    await signOutIn(page, 'muhasib@shoomla.az'); await accountantView(page, 'after muhasib');
  });
  show('4xx seen', bad);
} finally {
  await browser.close();
}
