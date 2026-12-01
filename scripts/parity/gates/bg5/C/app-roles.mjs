// Gate BG5 round 1, checker C: the Tara tab per role (B11e, BW8h4 H4-16, BW8h5 H5-17) on http://localhost:5173 (MSW
// mock): which write controls each role sees, prices / deposits («—» without the money right, Q88 a), the read-only note,
// overflow; then the Sahib switches «Materiallar & Anbar: Silə bilər» off for Menecer (owner Q580 a, 5bddf3bc) and the
// Menecer's tara trash is checked before / after.
// Usage: node scripts/parity/gates/bg5/C/app-roles.mjs [width] > <scratchpad>/app-roles-<width>.txt
import { flush, go, open, overflow, show, switcher, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const clean = (t) => t.replace(/\s+/g, ' ').trim();
const sectionOf = (page, title) => page.locator('section', { has: page.getByRole('heading', { name: title }) });

async function taraState(page, tag) {
  if (!new URL(page.url()).pathname.startsWith('/materials')) {
    show(`${tag} landed`, new URL(page.url()).pathname);
    return;
  }
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 2500);
  const main = page.locator('main');
  const count = (name) => main.getByRole('button', { name, exact: true }).count();
  const types = sectionOf(page, /^Tara növləri/);
  show(`${tag}`, {
    farm: clean(await switcher(page).first().innerText().catch(() => '?')),
    head: clean(await main.innerText()).slice(0, 300),
    newReceipt: await page.getByRole('button', { name: 'Yeni tara qəbzi' }).count(),
    count: await count('Sayım'),
    newType: await count('Tara növü'),
    toggles: await types.getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).count(),
    pencils: await types.getByRole('button', { name: /^Redaktə/ }).count(),
    trash: await types.getByRole('button', { name: /^Sil \(/ }).count(),
    qaytar: await main.getByRole('button', { name: 'Qaytar' }).count(),
    typeRows: (await types.getByRole('listitem').allInnerTexts()).map(clean).slice(0, 5),
    balance: (await sectionOf(page, 'Balans — kimdə nə var').count()) ? (await sectionOf(page, 'Balans — kimdə nə var').getByRole('listitem').allInnerTexts()).map(clean).slice(0, 4) : 'none',
    transfers: (await sectionOf(page, 'Bağlararası köçürmə').count()) ? (await sectionOf(page, 'Bağlararası köçürmə').getByRole('listitem').allInnerTexts()).map(clean) : 'none',
    journal: (await sectionOf(page, 'Qəbz jurnalı').locator('tbody tr').allInnerTexts()).map(clean).slice(0, 3),
    counter: clean(await sectionOf(page, 'Qəbz jurnalı').getByText(/ qəbz$/).innerText().catch(() => '—')),
    overflow: await overflow(page),
  });
}

const browser = await launch();
try {
  for (const email of ['sahib', 'menecer', 'muhasib', 'operator', 'baxis', 'aqronom', 'teskilat', 'bos', 'sezon', 'sezonbaxis', 'yeni']) {
    const s = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
    try {
      await taraState(s.page, email);
      flush(email, s.log);
    } catch (e) {
      show(`${email} FAILED`, String(e).split('\n')[0]);
    }
    await s.context.close();
  }

  // «Silə bilər» off for Menecer on Materiallar (owner Q580 a): the Sahib switches it, then the Menecer signs in.
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/registry/users', width });
  const signOutIn = async (email) => {
    if (width < 768) {
      const b = page.getByRole('button', { name: 'Menyunu aç' });
      if (await b.isVisible().catch(() => false)) { await b.click(); await wait(page, 400); }
    }
    await page.getByRole('button', { name: 'Çıxış' }).last().click();
    await page.getByLabel('E-poçt').waitFor({ timeout: 8000 });
    await page.getByLabel('E-poçt').fill(email);
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(page, 1800);
  };
  try {
    await signOutIn('menecer@shoomla.az');
    await go(page, '/materials');
    await taraState(page, 'menecer before toggle');
    await signOutIn('sahib@shoomla.az');
    await go(page, '/registry/users');
    await wait(page, 1200);
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Menecer' }).click();
    const modal = page.getByRole('dialog', { name: 'Rol icazələri — Menecer' });
    const sw = modal.getByRole('switch', { name: 'Materiallar & Anbar: Silə bilər' });
    await sw.click();
    await wait(page, 900);
    show('toggle state', await sw.getAttribute('aria-checked'));
    await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
    await wait(page, 400);
    await signOutIn('menecer@shoomla.az');
    await go(page, '/materials');
    await taraState(page, 'menecer after toggle off');
    flush('toggle', log);
  } catch (e) {
    show('toggle FAILED', String(e).split('\n')[0]);
  }
} finally {
  await browser.close();
}
