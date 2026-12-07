// OB5 prototype check (docs/inventory/drafts/ob5-machinery-irrigation.md): how the prototype closes one form of each
// module on Escape and an outside click, with the owner's data (SHOOMLA_OWNER_DATA): machinery «Yeni çən / depo»
// (fuTankOpen, P:3781-3797) and irrigation «Suvarma yaz» (irLogOpen, P:2430-2444). The app follows owner Q717 a either
// way. Prototype server on :8090. Output: scripts/parity/ob/out/ob5-proto.txt.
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
  const page = await openProto(browser, 1280, 900);
  const lines = [`owner data: ${process.env.SHOOMLA_OWNER_DATA ? 'yes' : 'no'}`];
  await goTo(page, 'Texnika');
  await page.locator('main button', { hasText: /^Yanacaq$/ }).first().click();
  await page.waitForTimeout(500);
  await page.locator('main button', { hasText: /^Çən$/ }).first().click();
  await page.waitForTimeout(500);
  const tankCard = page.locator('.agri-modal-card').filter({ hasText: 'Yeni çən / depo' });
  await probe(page, lines, 'tank', tankCard.getByText('Yeni çən / depo', { exact: true }), tankCard.locator('input').first(), 'Qutu');

  const irr = await openProto(browser, 1280, 900);
  await goTo(irr, 'Suvarma & Göllər');
  await irr.locator('main button', { hasText: /^Jurnal$/ }).first().click();
  await irr.waitForTimeout(500);
  await irr.locator('main button', { hasText: /^Suvarma yaz$/ }).first().click();
  await irr.waitForTimeout(500);
  const log = irr.locator('div[style*="z-index: 80"]');
  await probe(irr, lines, 'log', log.getByText('Suvarma yaz', { exact: true }), log.locator('input[inputmode=decimal]').first(), '2');
  writeFileSync(join(OUT, 'ob5-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
