// A3-PD D1 gate round 1, app only: which place-field errors a save shows with everything else empty (the typed sort name
// is checked by an object refine), and the visible label texts (required marks) of the place fields.
// Usage: node scripts/parity/a3-pd/gate/app-errors.mjs
import { chromium, openPlantings, pick, show } from '../h.mjs';

const browser = await chromium.launch();
const d = (p) => p.getByRole('dialog');
try {
  const p = await openPlantings(browser, 'app');
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  show('L labels', await d(p).locator('label').evaluateAll((a) => a.map((l) => l.innerText.trim())));
  await pick(p, 'app', 'sort axtar…', 'Digər sort…');
  await d(p).getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(600);
  show('E1 empty name + empty rows: alerts', await d(p).locator('[role="alert"]').allInnerTexts());
  const inputs = d(p).locator('fieldset input');
  await inputs.nth(0).fill('1');
  await inputs.nth(1).fill('2');
  await d(p).getByRole('button', { name: 'Əkməni yarat' }).click();
  await p.waitForTimeout(600);
  show('E2 empty name + rows 1-2: alerts', await d(p).locator('[role="alert"]').allInnerTexts());
  show('E2 focus', await p.evaluate(() => document.activeElement?.getAttribute('placeholder') ?? document.activeElement?.tagName));
} finally {
  await browser.close();
}
