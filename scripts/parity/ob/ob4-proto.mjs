// OB4 prototype check (docs/inventory/drafts/ob4-registry.md): how the prototype's registry add form «Yeni vahid»
// (catAdd, P:4226-4264) closes on Escape and an outside click, with the owner's data (SHOOMLA_OWNER_DATA). The app follows
// owner Q717 a either way. Prototype server on :8090. Output: scripts/parity/ob/out/ob4-proto.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openProto } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await openProto(browser, 1280, 900);
  const lines = [`owner data: ${process.env.SHOOMLA_OWNER_DATA ? 'yes' : 'no'}`];
  await page.getByText('Reyestr', { exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.getByText('Vahidlər', { exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Yeni vahid' }).first().click();
  await page.waitForTimeout(600);
  const field = page.getByPlaceholder('məs. Litr');
  lines.push(`open: form field visible = ${await field.isVisible()}`);
  await field.fill('Qutu');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  lines.push(`typed + Escape: form visible = ${await field.isVisible()}, text = ${JSON.stringify(await field.inputValue())}`);
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  lines.push(`typed + outside click: form visible = ${await field.isVisible()}`);
  await field.fill('');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  lines.push(`empty + Escape: form visible = ${await field.isVisible()}`);
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  lines.push(`empty + outside click: form visible = ${await field.isVisible()}`);
  writeFileSync(join(OUT, 'ob4-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
