// OB7 prototype check (docs/inventory/drafts/ob7-finance-a.md): how the prototype closes one finance drawer and one
// finance modal on Escape and an outside click, with the owner's data (SHOOMLA_OWNER_DATA): the «Yeni gəlir» drawer
// (`drawerOpen`, P:4975-4977, title map P:16619) and «Kassa sayımı» (`kcOpen`, P:6673-6675). The app follows owner
// Q717 a either way. Prototype server on :8090. Output: out/ob7-proto.txt.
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
  const fin = await openProto(browser, 1280, 900);
  await goTo(fin, /Maliyyə/);
  lines.push(`finance buttons: ${(await fin.locator('button:visible').allInnerTexts()).map((s) => s.trim()).filter(Boolean).slice(0, 30).join(' | ')}`);
  console.log(lines.at(-1));
  // The finance page opens on «Gəlir»; its header action is «Yeni gəlir» (actionMap.maliyye, P:8684).
  await fin.locator('button', { hasText: /Yeni gəlir/ }).first().click();
  await fin.waitForTimeout(600);
  const drawerTitle = fin.locator('.agri-drawer-head').getByText('Yeni gəlir', { exact: true }).first();
  const drawerField = fin.locator('.agri-drawer-body input[type=text], .agri-drawer-body input:not([type]), .agri-drawer-body textarea').first();
  await probe(fin, lines, 'incomeDrawer', drawerTitle, drawerField, '15');

  const kas = await openProto(browser, 1280, 900);
  await goTo(kas, /Maliyyə/);
  await kas.getByText(/^Kassa$/).first().click();
  await kas.waitForTimeout(500);
  await kas.locator('main button', { hasText: /Kassanı say/ }).first().click();
  await kas.waitForTimeout(500);
  const card = kas.locator('.agri-modal-card').filter({ hasText: 'Kassa sayımı' }).first();
  await probe(kas, lines, 'cashCount', card.getByText(/^Kassa sayımı/).first(), card.locator('input').first(), '100');
  writeFileSync(join(OUT, 'ob7-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
