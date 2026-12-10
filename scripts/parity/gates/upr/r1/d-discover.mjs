// Discovery for the readers run: header farm switcher, the role card / role modal, the user form, sign-out.
import { join } from 'node:path';
import { chromium, newPage, OUT, save, signIn } from './lib.mjs';

const browser = await chromium.launch();
const R = {};
try {
  const { context, page } = await newPage(browser, 1280, 900, 'f1');
  await signIn(page, 'sahib@shoomla.az');
  const card = page.locator('section, div').filter({ has: page.getByRole('heading', { name: 'Rol – icazə matrisi' }) }).last();
  R.roleCardButtons = await card.getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.innerText.trim()).slice(0, 40));
  R.headerButtons = await page.locator('header').getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.innerText.trim()));
  R.headerCombos = await page.locator('header').getByRole('combobox').evaluateAll((bs) => bs.map((b) => b.outerHTML.slice(0, 200)));
  // The user form of Səbuhi.
  await page.getByRole('button', { name: 'Redaktə et: Səbuhi Nəsirov' }).click();
  await page.waitForTimeout(800);
  const form = page.getByRole('dialog');
  R.formText = (await form.innerText()).split('\n').filter(Boolean);
  R.formControls = await form.locator('input, select, button, [role=combobox], [role=radio], [role=checkbox], [role=switch]').evaluateAll((els) =>
    els.map((e) => ({ tag: e.tagName, type: e.type, role: e.getAttribute('role'), label: e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText?.trim().slice(0, 40), value: e.value, checked: e.checked ?? e.getAttribute('aria-checked') })),
  );
  await page.screenshot({ path: join(OUT, 'd-form.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  // The farm switcher.
  const farmBtn = page.locator('header').getByRole('button', { name: /Quba Bağı/ }).first();
  if (await farmBtn.count()) {
    await farmBtn.click();
    await page.waitForTimeout(500);
    R.farmMenu = await page.locator('[role=menu], [role=listbox], [role=dialog]').first().innerText().catch(() => null);
    R.farmOptions = await page.locator('[role=menuitem], [role=option], [role=menuitemradio]').allInnerTexts();
    await page.keyboard.press('Escape');
  }
  save('d-discover.json', R);
  await context.close();
} finally {
  save('d-discover.json', R);
  await browser.close();
}
