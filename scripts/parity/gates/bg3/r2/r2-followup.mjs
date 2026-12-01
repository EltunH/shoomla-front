// Gate BG3 round 2, follow-up of r2-g31-g48-land.mjs and r2-g26-harvest-readers.mjs (their selectors missed three
// states): (1) G-31 the loss void trash, read on the «Tarixçə» tab (aria-pressed) of the kvartal detail f1k1 and of the
// Əkmələr panel f1k1, Menecer before / after the Sahib switches Əkmələr «Silə bilər» off on Quba, then the Sahib;
// (2) G-48 «Sort tapıcı» («Filtr») on Şamaxı after the R2 sort rename; (3) G-26 the Sahə işləri journal with «from»
// 01.08.2026 (the default range is one month, `journalView.ts:23`): counter and the Sİ-035 / Sİ-036 lines.
// Usage: node scripts/parity/gates/bg3/r2/r2-followup.mjs <width> > scripts/parity/gates/bg3/r2/out/r2-followup-<width>.txt
import { api, go, launch, lines, open, overflow, pickFarm, relogin, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
async function historyTab(page, tag) {
  const tab = page.locator('main button[aria-pressed]', { hasText: /^Tarixçə$/ });
  show(`${tag} «Tarixçə» tabs`, await tab.count());
  if (await tab.count()) await tab.first().click();
  await wait(page, 1200);
  const losses = lines(await page.locator('main').innerText()).filter((t) => /^−\d+|itki|Quruma/.test(t)).slice(0, 4);
  show(`${tag} loss lines`, losses);
  show(`${tag} void trash`, await page.locator(`main button[aria-label="${TRASH}"]`).count());
  show(`${tag} replant buttons`, await page.locator('main button', { hasText: /Yenidən əkin|yenidən ək/i }).count());
}
async function voidView(page, tag) {
  await go(page, '/orchards/f1k1');
  await historyTab(page, `${tag} kvartal f1k1`);
  await go(page, '/plantings?parcel=f1k1');
  await historyTab(page, `${tag} Əkmələr panel f1k1`);
}

try {
  await step('G-31 void', async () => {
    const { page, log } = await open(browser, '/orchards', width, 'menecer@shoomla.az');
    await voidView(page, 'before menecer');
    await relogin(page, width, 'sahib@shoomla.az');
    await go(page, '/registry/users');
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Menecer' }).click();
    const modal = page.getByRole('dialog', { name: 'Rol icazələri — Menecer' });
    const name = 'Əkmələr & Mövsümlər: Silə bilər';
    await modal.getByRole('switch', { name }).click();
    await wait(page, 800);
    show(`switch ${name}`, await modal.getByRole('switch', { name }).getAttribute('aria-checked'));
    await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
    await wait(page, 400);
    await relogin(page, width, 'menecer@shoomla.az');
    await voidView(page, 'after menecer');
    await relogin(page, width, 'sahib@shoomla.az');
    await voidView(page, 'after sahib');
    show('G-31 overflow', await overflow(page));
    show('G-31 /v1 >= 400', log.bad);
    await page.context().close();
  });

  await step('G-48 finder', async () => {
    const { page, log } = await open(browser, '/orchards', width);
    const parcels = await api(page, log.auth, 'GET', '/parcels?farmId=f2&limit=100');
    const productId = parcels.json?.data?.find((item) => item.id === 'f2k4')?.productId;
    const sort = await api(page, log.auth, 'POST', '/varieties', { clientUuid: crypto.randomUUID(), farmId: 'f2', productId, name: 'R2 Sort' });
    const planted = await api(page, log.auth, 'POST', '/plantings', { clientUuid: crypto.randomUUID(), farmId: 'f2', parcelId: 'f2k4', varietyId: sort.json?.data?.id, sectionIndex: null, rowRanges: [{ fromRow: 1, toRow: 2 }], plantDate: '2024-03-15', treeAge: 1, lifespanYears: null, mode: 'RETROSPECTIVE' });
    const renamed = await api(page, log.auth, 'PATCH', `/varieties/${sort.json?.data?.id}`, { farmId: 'f2', updatedAt: sort.json?.data?.updatedAt, name: 'R2 Sort Yeni' });
    show('sort / planting / rename', [sort.status, planted.status, renamed.status]);
    await pickFarm(page, 'Şamaxı');
    await go(page, '/orchards');
    await page.locator('main').getByRole('button', { name: /^Filtr/ }).first().click();
    await wait(page, 1200);
    const finder = page.getByRole('region', { name: 'Sort tapıcı' });
    const box = (await finder.count()) ? finder : page.locator('main');
    show('finder chips', (await box.locator('button').allInnerTexts()).map((t) => t.trim()).filter(Boolean).slice(0, 14));
    const chip = box.getByRole('button', { name: /^R2 Sort/ });
    if (await chip.count()) {
      await chip.first().click();
      await wait(page, 1200);
      show('finder hits', lines(await box.innerText()).filter((t) => /cərgə|bağı/.test(t)).slice(0, 6));
    }
    show('G-48 overflow', await overflow(page));
    show('G-48 /v1 >= 400', log.bad);
    await page.context().close();
  });

  await step('G-26 journal range', async () => {
    const { page, log } = await open(browser, '/field-work', width);
    await go(page, '/field-work');
    const from = page.locator('main input[type=date]').first();
    show('date inputs', await page.locator('main input[type=date]').count());
    await from.fill('2026-08-01');
    await from.blur();
    await wait(page, 1500);
    show('counter from 01.08.2026', lines(await page.locator('main').innerText()).filter((t) => /\d+ \/ \d+ qeyd/.test(t)));
    const search = page.getByPlaceholder(/axtar: sənəd/);
    for (const q of ['Sİ-035', 'Sİ-036']) {
      await search.fill(q);
      await wait(page, 1200);
      show(`search ${q}`, lines(await page.locator('main').innerText()).filter((t) => /\d+ \/ \d+ qeyd|Sİ-03[56]|Golden|Redhaven|kq|\bt\b/.test(t)).slice(0, 8));
    }
    show('G-26 overflow', await overflow(page));
    show('G-26 /v1 >= 400', log.bad);
    await page.context().close();
  });
} finally {
  await browser.close();
}
