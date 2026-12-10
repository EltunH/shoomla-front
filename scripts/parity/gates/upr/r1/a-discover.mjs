// Discovery: users table rows, buttons, the header farm control, the role card, the dialog markup (f1 and «all»).
import { chromium, newPage, save, signIn, OUT } from './lib.mjs';
import { join } from 'node:path';

const browser = await chromium.launch();
try {
  const result = {};
  for (const selection of ['f1', 'all']) {
    const { context, page } = await newPage(browser, 1280, 900, selection);
    await signIn(page, 'sahib@shoomla.az');
    const table = page.getByRole('table', { name: 'İstifadəçilər' });
    await table.waitFor();
    result[selection] = {
      url: page.url(),
      header: (await page.locator('header').first().innerText()).slice(0, 300),
      rows: await table.getByRole('row').evaluateAll((rows) =>
        rows.map((row) => ({
          text: row.innerText.replace(/\s+/g, ' ').slice(0, 220),
          buttons: [...row.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText),
        })),
      ),
    };
    if (selection === 'f1') {
      result.headings = await page.getByRole('heading').allInnerTexts();
      result.allButtons = (await page.getByRole('button').evaluateAll((bs) =>
        bs.map((b) => b.getAttribute('aria-label') || b.innerText.trim()))).filter(Boolean).slice(0, 120);
      const btn = page.getByRole('button', { name: 'Fərdi icazələr: Zaur Əliyev' });
      await btn.click();
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('group', { name: 'Maliyyə' }).waitFor();
      await page.waitForTimeout(500);
      result.dialogText = await dialog.innerText();
      result.dialogSwitches = await dialog.getByRole('switch').evaluateAll((s) =>
        s.map((x) => [x.getAttribute('aria-label'), x.getAttribute('aria-checked'), x.disabled]));
      await page.screenshot({ path: join(OUT, 'a-dialog-1280.png') });
    }
    await context.close();
  }
  save('a-discover.json', result);
} finally {
  await browser.close();
}
