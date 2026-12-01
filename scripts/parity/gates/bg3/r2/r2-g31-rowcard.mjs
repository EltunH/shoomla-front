// Gate BG3 round 2, G-31 (5bddf3bc) on the kvartal detail: the loss void sits in the row card's loss list
// (`ParcelRowCard.tsx:130-139`, `ParcelPage.tsx` onVoid needs Əkmələr «Silə bilər»). Menecer opens the first f1k1 row
// that carries a loss, before / after the Sahib switches Əkmələr «Silə bilər» off on Quba, then the Sahib; counts the
// void trash and the «Yenidən əkin» buttons (the write that stays).
// Usage: node scripts/parity/gates/bg3/r2/r2-g31-rowcard.mjs <width> > scripts/parity/gates/bg3/r2/out/r2-g31-rowcard-<width>.txt
import { go, launch, lines, open, overflow, pickFarm, relogin, show, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';
async function rowCard(page, tag) {
  await go(page, '/orchards/f1k1');
  const row = page.locator('main button', { hasText: /itki/ }).first();
  show(`${tag} row button`, (await row.count()) ? (await row.innerText()).replace(/\s+/g, ' ').trim() : null);
  if (!(await row.count())) return;
  await row.click();
  await wait(page, 1500);
  const dialog = page.getByRole('dialog');
  const box = (await dialog.count()) ? dialog.last() : page.locator('main');
  show(`${tag} loss lines`, lines(await box.innerText()).filter((t) => /itki|Quruma|Şaxta/.test(t)).slice(0, 4));
  show(`${tag} void trash`, await box.locator(`button[aria-label="${TRASH}"]`).count());
  show(`${tag} replant`, await box.locator('button', { hasText: 'Yenidən əkin' }).count());
  show(`${tag} overflow`, await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 400);
}

try {
  const { page, log } = await open(browser, '/orchards', width, 'menecer@shoomla.az');
  await rowCard(page, 'before menecer');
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
  await rowCard(page, 'after menecer');
  await relogin(page, width, 'sahib@shoomla.az');
  await rowCard(page, 'after sahib');
  show('/v1 >= 400', log.bad);
  show('console', log.errors);
} finally {
  await browser.close();
}
