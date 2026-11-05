// A3-PD re-check of other screens that use the changed shared SearchSelect / Drawer (gate rule: re-run every control
// that reads a changed helper): in each drawer, the first search picker filters by its visible name, a pick closes the
// list, a click on the field opens it again with no row marked, Escape in the open list keeps the drawer.
// Usage: node scripts/parity/a3-pd/shared-pickers.mjs
import { chromium } from '../a3-pl/gate/h.mjs';
import { openApp } from '../proto.mjs';

const SCREENS = [
  ['/field-work', /Yeni iş qeydi|İş planı|\+ Yeni/],
  ['/materials', /Material əlavə et|Yeni|Alış/],
  ['/finance?tab=expense', /Yeni|Məsrəf/],
];
const browser = await chromium.launch();
try {
  for (const [path, button] of SCREENS) {
    const p = await openApp(browser, path);
    await p.waitForTimeout(800);
    const open = p.locator('main button, header button').filter({ hasText: button }).first();
    if (!(await open.count())) { console.log(path, 'no create button found'); await p.context().close(); continue; }
    await open.click();
    await p.waitForTimeout(700);
    const box = p.getByRole('dialog').locator('input[role="combobox"]:not([disabled])').first();
    if (!(await box.count())) { console.log(path, 'no search picker in the drawer'); await p.context().close(); continue; }
    await box.click();
    const first = (await p.locator('[role="listbox"] [role="option"]').allInnerTexts())[0] ?? '';
    await box.fill(first.slice(0, 3));
    const filtered = await p.locator('[role="listbox"] [role="option"]').allInnerTexts();
    await p.keyboard.press('Escape');
    const afterEsc = await p.getByRole('dialog').count();
    await box.click();
    await p.locator('[role="listbox"] [role="option"]').first().click();
    const closed = await p.locator('[role="listbox"]').count();
    await box.click();
    const reopened = await p.locator('[role="listbox"] [role="option"]').count();
    const marked = await box.getAttribute('aria-activedescendant');
    console.log(path, JSON.stringify({ first, filtered: filtered.slice(0, 4), dialogAfterEsc: afterEsc, listAfterPick: closed, reopenedRows: reopened, marked }));
    await p.context().close();
  }
} finally {
  await browser.close();
}
