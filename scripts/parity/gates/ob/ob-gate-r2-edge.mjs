// OB group gate round 2, one edge (R2-1): the attendance staff list open on a clean dialog, the focus moved out of the
// list box with Shift+Tab (the list stays open), Escape. Mock app on :5173. Output: out/ob-gate-r2-edge.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const lines = [];
const log = (line) => {
  lines.push(line);
  console.log(line);
};

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/field-work', 1280, 900);
  const ask = page.getByRole('dialog', { name: ASK });
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
  const form = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
  await form.waitFor();
  await page.waitForTimeout(400);
  await form.getByLabel(/^işçi axtar/).click();
  await page.waitForTimeout(300);
  const list = form.locator('.shadow-dropdown');
  await page.keyboard.press('Shift+Tab');
  await page.waitForTimeout(200);
  const focus = await page.evaluate(() => {
    const el = document.activeElement;
    return `${el?.tagName} «${(el?.textContent ?? '').trim().slice(0, 20)}» inBox=${Boolean(el?.closest('[data-open-list]'))}`;
  });
  log(`E1 clean attendance, list open, Shift+Tab: focus = ${focus}, list = ${await list.count()}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  log(`E1   Escape: dialog = ${await form.count()}, ask = ${await ask.count()}`);
  await page.context().close();
} finally {
  writeFileSync(join(OUT, 'ob-gate-r2-edge.txt'), lines.join('\n') + '\n');
  await browser.close();
}
