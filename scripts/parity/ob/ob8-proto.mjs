// OB8 prototype check (docs/inventory/drafts/ob8-finance-b.md): how the prototype closes one finance B form on Escape
// and an outside click, with the owner's data (SHOOMLA_OWNER_DATA): «Yeni saxlama lotu» (`lotFormOpen`, P:4266-4272;
// the header action «Yeni lot» of the «Saxlama lotları» tab, actionMap.maliyye P:8684, P:16641). The app follows owner
// Q717 a either way. Prototype server on :8090. Output: out/ob8-proto.txt.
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
  if (!(await shown())) return;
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
  const page = await openProto(browser, 1280, 900);
  await goTo(page, /Maliyyə/);
  const tab = page.getByText(/^Saxlama lotları$/).first();
  if (!(await tab.isVisible())) {
    // The extra tabs sit behind «Daha çox ▾» (P:16957-16959).
    await page.getByText(/^Daha çox/).first().click();
    await page.waitForTimeout(400);
  }
  await page.getByText(/^Saxlama lotları$/).first().click();
  await page.waitForTimeout(600);
  await page.locator('button', { hasText: /^\s*Yeni lot\s*$/ }).first().click();
  await page.waitForTimeout(600);
  const card = page.locator('.agri-modal-card').filter({ hasText: 'Yeni saxlama lotu' }).first();
  const field = card.locator('input[type=text], input:not([type]), textarea').last();
  await probe(page, lines, 'lotForm', card.getByText(/^Yeni saxlama lotu$/).first(), field, 'qeyd');
  writeFileSync(join(OUT, 'ob8-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
