// Gate BG1b round 1, checker D: follow-up of D-app-effects «effect»: which reads fail (403) per page for operator@ before
// and after the Sahib opens Maliyyə «Baxır» on Quba, what the finance page shows, and the amounts on Sahə işləri.
// Usage: node scripts/parity/gates/bg1b/D-app-effects2.mjs [width]
import { openApp } from '../../proto.mjs';
import { start, show, wait, pickFarm } from './D-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await start();
let bad = [];
async function go(page, path) {
  await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await wait(page, 1500);
}
async function signOutIn(page, email) {
  if (width < 768) { const b = page.getByRole('button', { name: 'Menyunu aç' }); if (await b.isVisible().catch(() => false)) { await b.click(); await wait(page, 400); } }
  await page.getByRole('button', { name: 'Çıxış' }).last().click();
  await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await wait(page, 1800);
}
const snap = async (page, tag) => {
  const s = await page.evaluate(() => {
    const main = document.querySelector('main');
    const lines = (main?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean);
    return { path: location.pathname, head: lines.slice(0, 6), money: lines.filter((t) => /₼/.test(t)).slice(0, 6), errors: lines.filter((t) => /xəta|alınmadı|oxunmadı|icazəniz|Yenidən cəhd/i.test(t)).slice(0, 4) };
  });
  show(tag, { ...s, bad403: bad.splice(0) });
};
try {
  const page = await openApp(browser, '/registry/users', width);
  page.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`); });
  await signOutIn(page, 'operator@shoomla.az');
  bad = [];
  await go(page, '/field-work'); await snap(page, 'F0 operator baseline /field-work');
  await go(page, '/materials'); await snap(page, 'F0 operator baseline /materials');
  await signOutIn(page, 'sahib@shoomla.az');
  await go(page, '/registry/users');
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
  const modal = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
  await modal.getByRole('button', { name: 'Maliyyə: Baxır' }).click(); await wait(page, 900);
  await modal.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  await signOutIn(page, 'operator@shoomla.az');
  bad = [];
  await go(page, '/finance'); await snap(page, 'F1 operator Maliyyə Baxır /finance');
  await go(page, '/field-work'); await snap(page, 'F1 operator /field-work');
  await go(page, '/materials'); await snap(page, 'F1 operator /materials');
  // same check for a seed role that sees Maliyyə by default: muhasib@ (Maliyyə Tam) and baxis@ (Baxır everywhere)
  for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
    await signOutIn(page, email);
    bad = [];
    await go(page, '/finance'); await snap(page, `F2 ${email} /finance`);
    await go(page, '/field-work'); await snap(page, `F2 ${email} /field-work`);
  }
} finally {
  await browser.close();
}
