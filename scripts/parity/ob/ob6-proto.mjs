// OB6 prototype check (docs/inventory/drafts/ob6-materials-agronomy.md): how the prototype closes one form of each
// module on Escape and an outside click, with the owner's data (SHOOMLA_OWNER_DATA): materials «Yeni tara növü»
// (ttOpen, P:6332-6334), agronomy «Yeni tövsiyə» (agAddOpen, P:3560-3562) and farm-scope «Yeni bağ» (farmAddOpen,
// P:6819-6821). The app follows owner Q717 a either way. Prototype server on :8090. Output: out/ob6-proto.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openProto } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });

async function goTo(page, module) {
  const nav = page.locator('.agri-nav', { hasText: module }).first();
  if (!(await nav.isVisible())) {
    await page.locator('header button').first().click();
    await page.waitForTimeout(500);
  }
  await nav.click();
  await page.waitForTimeout(700);
}

/** Escape and an outside click, typed and empty; `field` is the form's text field, `title` its heading. */
async function probe(page, lines, tag, title, field, text) {
  const shown = () => title.isVisible();
  lines.push(`${tag} open: title visible = ${await shown()}`);
  await field.fill(text);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  lines.push(`${tag} typed + Escape: form visible = ${await shown()}, text = ${JSON.stringify(await field.inputValue())}`);
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  lines.push(`${tag} typed + outside click: form visible = ${await shown()}`);
  await field.fill('');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  lines.push(`${tag} empty + Escape: form visible = ${await shown()}`);
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  lines.push(`${tag} empty + outside click: form visible = ${await shown()}`);
}

const browser = await chromium.launch();
try {
  const lines = [`owner data: ${process.env.SHOOMLA_OWNER_DATA ? 'yes' : 'no'}`];
  const mat = await openProto(browser, 1280, 900);
  lines.push(`nav: ${(await mat.locator('.agri-nav').allInnerTexts()).map((s) => s.trim()).join(' | ')}`);
  await goTo(mat, /Material/);
  await mat.locator('main button', { hasText: /^Tara$/ }).first().click();
  await mat.waitForTimeout(500);
  await mat.locator('main button', { hasText: /Tara növü/ }).first().click();
  await mat.waitForTimeout(500);
  const tt = mat.locator('.agri-modal-card').filter({ hasText: /tara növü/i }).first();
  await probe(mat, lines, 'taraType', tt, tt.locator('input').first(), 'Bidon');

  const ag = await openProto(browser, 1280, 900);
  await goTo(ag, /Aqronom/);
  // The opener is «+ Tövsiyə yaz» (P:2237, `agAddOpenFn` P:11918).
  await ag.locator('main button', { hasText: /Tövsiyə yaz/ }).first().click();
  await ag.waitForTimeout(500);
  const agCard = ag.locator('.agri-modal-card').filter({ hasText: 'Yeni tövsiyə' }).first();
  await probe(ag, lines, 'recommendation', agCard.getByText('Yeni tövsiyə', { exact: true }).first(), agCard.locator('textarea, input[type=text], input:not([type])').first(), 'qeyd');

  const fa = await openProto(browser, 1280, 900);
  await fa.locator('header').getByText(/Bağı|Bütün bağlar/).first().click();
  await fa.waitForTimeout(500);
  await fa.locator('.agri-row', { hasText: 'Yeni bağ' }).first().click();
  await fa.waitForTimeout(500);
  const faCard = fa.locator('.agri-modal-card').filter({ hasText: 'Yeni bağ' }).first();
  await probe(fa, lines, 'farm', faCard.getByText('Yeni bağ', { exact: true }).first(), faCard.locator('input').first(), 'Lənkəran Bağı');
  writeFileSync(join(OUT, 'ob6-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
