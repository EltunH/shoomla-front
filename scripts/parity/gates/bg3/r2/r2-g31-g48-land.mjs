// Gate BG3 round 2, BG1b fixes on the land / plantings screens only.
// G-31 (5bddf3bc, owner Q580 a): Bağlar & Torpaq «Silə bilər» hides the kvartal «Sil» (delete / archive) and the mock
// refuses the archive; Əkmələr «Silə bilər» hides the planting «Sil» and the loss void (kvartal detail and Əkmələr
// panel) and the mock refuses both. Menecer before / after the Sahib switches the two toggles off on Quba; the write
// controls that stay (counted) and the Sahib's own view after (always allowed).
// G-48 (6ff01ae7, eb7ce3cb, owner Q463 b): a user sort «R2 Sort» planted on Şamaxı f2k4 rows 1-2 with a loss, then
// renamed «R2 Sort Yeni»: the land row, the kvartal detail (Sortlar, rows, row detail, loss lines), «Sort tapıcı» and
// Əkmələr keep the written «R2 Sort».
// Usage: node scripts/parity/gates/bg3/r2/r2-g31-g48-land.mjs <width> > scripts/parity/gates/bg3/r2/out/r2-g31-g48-<width>.txt
import { api, go, launch, lines, open, overflow, pickFarm, relogin, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';
/** Visible buttons in main: the delete ones by name, the void trash count, and the total. */
const controls = (page) =>
  page.evaluate((trash) => {
    const shown = [...document.querySelectorAll('main button')].filter((b) => b.getClientRects().length);
    const name = (b) => (b.getAttribute('aria-label') || b.innerText || b.getAttribute('title') || '').trim().replace(/\s+/g, ' ');
    return {
      sil: shown.map(name).filter((n) => /^Sil\b/.test(n)),
      voidTrash: shown.filter((b) => b.getAttribute('aria-label') === trash).length,
      writes: shown.map(name).filter((n) => /İtki|itki yaz|Yenidən əkin|Redaktə|əlavə et|Köçür|Yeni əkmə/i.test(n)).slice(0, 8),
      total: shown.length,
    };
  }, TRASH);
async function expandHistory(page) {
  for (const b of await page.locator('main button[aria-expanded=false]').all()) {
    const n = (await b.innerText().catch(() => '')).trim();
    if (/Tarixçə|itki|İtki/.test(n) && !/hadisə/.test(n)) await b.click().catch(() => {});
  }
  await wait(page, 500);
}
async function managerView(page, tag) {
  await go(page, '/orchards/f1k4');
  show(`${tag} kvartal f1k4`, await controls(page));
  await go(page, '/orchards/f1k1');
  await expandHistory(page);
  show(`${tag} kvartal f1k1`, await controls(page));
  await go(page, '/plantings?parcel=f1k1');
  await wait(page, 800);
  await expandHistory(page);
  show(`${tag} Əkmələr panel f1k1`, await controls(page));
}

try {
  await step('G-31', async () => {
    const { page, log } = await open(browser, '/orchards', width, 'menecer@shoomla.az');
    await managerView(page, 'before menecer');
    await relogin(page, width, 'sahib@shoomla.az');
    await go(page, '/registry/users');
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Menecer' }).click();
    const modal = page.getByRole('dialog', { name: 'Rol icazələri — Menecer' });
    for (const name of ['Bağlar & Torpaq: Silə bilər', 'Əkmələr & Mövsümlər: Silə bilər']) {
      await modal.getByRole('switch', { name }).click();
      await wait(page, 800);
      show(`switch ${name}`, await modal.getByRole('switch', { name }).getAttribute('aria-checked'));
    }
    await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
    await wait(page, 400);
    await relogin(page, width, 'menecer@shoomla.az');
    await managerView(page, 'after menecer');
    const parcel = await api(page, log.auth, 'GET', '/parcels/f1k4?farmId=f1');
    const archive = await api(page, log.auth, 'PATCH', '/parcels/f1k4', { farmId: 'f1', status: 'ARCHIVED', archiveReason: 'r2 gate', updatedAt: parcel.json?.data?.updatedAt });
    const del = await api(page, log.auth, 'DELETE', '/plantings/e2?farmId=f1');
    const voided = await api(page, log.auth, 'DELETE', '/plantings/e2/losses/ls-e2-1?farmId=f1', { reason: 'r2 gate' });
    show('after menecer API archive / planting delete / loss void', [archive.status, del.status, voided.status]);
    show('after menecer overflow', await overflow(page));
    await relogin(page, width, 'sahib@shoomla.az');
    await managerView(page, 'after sahib');
    show('/v1 >= 400 (403 expected on the three API calls)', log.bad);
    show('console', log.errors.filter((e) => !/403/.test(e)));
    await page.context().close();
  });

  await step('G-48', async () => {
    const { page, log } = await open(browser, '/orchards', width);
    const parcels = await api(page, log.auth, 'GET', '/parcels?farmId=f2&limit=100');
    const productId = parcels.json?.data?.find((item) => item.id === 'f2k4')?.productId;
    const sort = await api(page, log.auth, 'POST', '/varieties', { clientUuid: crypto.randomUUID(), farmId: 'f2', productId, name: 'R2 Sort' });
    const sortId = sort.json?.data?.id;
    const planted = await api(page, log.auth, 'POST', '/plantings', { clientUuid: crypto.randomUUID(), farmId: 'f2', parcelId: 'f2k4', varietyId: sortId, sectionIndex: null, rowRanges: [{ fromRow: 1, toRow: 2 }], plantDate: '2024-03-15', treeAge: 1, lifespanYears: null, mode: 'RETROSPECTIVE' });
    const plantingId = planted.json?.data?.id;
    const loss = await api(page, log.auth, 'POST', `/plantings/${plantingId}/losses`, { clientUuid: crypto.randomUUID(), farmId: 'f2', qty: 2, reason: 'Quruma', lossDate: '2026-10-01', fromRow: 1, toRow: 1 });
    const renamed = await api(page, log.auth, 'PATCH', `/varieties/${sortId}`, { farmId: 'f2', updatedAt: sort.json?.data?.updatedAt, name: 'R2 Sort Yeni' });
    show('sort / planting / loss / rename', [sort.status, planted.status, loss.status, renamed.status]);
    if (loss.status >= 400) show('loss answer', loss.json);
    await pickFarm(page, 'Şamaxı');
    await go(page, '/orchards');
    show('land lines with R2 Sort', lines(await page.locator('main').innerText()).filter((t) => /R2 Sort/.test(t)).slice(0, 6));
    const finder = page.locator('main').getByRole('button', { name: /^R2 Sort/ });
    if (await finder.count()) {
      await finder.first().click();
      await wait(page, 1200);
      show('Sort tapıcı after a click on the R2 chip', lines(await page.locator('main').innerText()).filter((t) => /R2 Sort|cərgə \d/.test(t)).slice(0, 6));
    } else show('Sort tapıcı chip «R2 Sort…»', 'none in main');
    await go(page, '/orchards/f2k4');
    await expandHistory(page);
    const detail = lines(await page.locator('main').innerText());
    show('detail lines with R2 Sort (line before | line)', detail.flatMap((t, i) => (/R2 Sort/.test(t) ? [`${detail[i - 1]} | ${t}`] : [])).slice(0, 10));
    const row1 = page.locator('main').getByRole('button', { name: /^Cərgə 1\b/ });
    if (await row1.count()) {
      await row1.first().click();
      await wait(page, 1000);
      const dialog = page.getByRole('dialog');
      const box = (await dialog.count()) ? dialog.last() : page.locator('main');
      show('row 1 detail lines with R2 Sort', lines(await box.innerText()).filter((t) => /R2 Sort/.test(t)).slice(0, 6));
      await page.keyboard.press('Escape');
    } else show('row 1 button', 'none');
    await go(page, '/plantings');
    await expandHistory(page);
    show('Əkmələr lines with R2 Sort', lines(await page.locator('main').innerText()).filter((t) => /R2 Sort/.test(t)).slice(0, 8));
    show('overflow', await overflow(page));
    show('/v1 >= 400', log.bad);
    show('console', log.errors);
    await page.context().close();
  });
} finally {
  await browser.close();
}
