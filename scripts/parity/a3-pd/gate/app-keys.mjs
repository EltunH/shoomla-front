// A3-PD D1 gate round 1, app only: keyboard in the pickers (I-50 arrows + Enter, I-51 Enter in a closed picker / the
// name field submits), Escape in the name field.
// Usage: node scripts/parity/a3-pd/gate/app-keys.mjs
import { chromium, drawerState, openPlantings, pick, show } from '../h.mjs';

const browser = await chromium.launch();
const d = (p) => p.getByRole('dialog');
try {
  const p = await openPlantings(browser, 'app');
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  const kv = d(p).getByPlaceholder('kvartal axtar…');
  await kv.focus();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  let s = await drawerState(p, 'app');
  show('K1 focus, ArrowDown x2, Enter', { kv: s.fields.Kvartal?.value, so: s.fields.Sort?.value, open: await p.locator('[role="listbox"]').count() });
  await kv.click();
  await p.waitForTimeout(200);
  show('K2a reopened by a click: marked row (aria-activedescendant)', await kv.getAttribute('aria-activedescendant'));
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  show('K2 Enter in an open list with no row marked: dialog / alerts', [await d(p).count(), await d(p).locator('[role="alert"]').allInnerTexts()]);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  show('K2b dialog after one Escape in the open list', await d(p).count());
  if (!(await d(p).count())) await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(600);
  await kv.focus();
  await p.keyboard.press('Escape');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(400);
  show('K3 Enter in the closed picker: alerts (form submitted)', await d(p).locator('[role="alert"]').allInnerTexts());
  await pick(p, 'app', 'sort axtar…', 'Digər sort…');
  await d(p).getByPlaceholder(/Sortun adını yazın/).fill('X');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('K4 Escape in the name field: dialog', await d(p).count());
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  s = await drawerState(p, 'app');
  show('K5 reopen', { kv: s.fields.Kvartal?.value, so: s.fields.Sort?.value, custom: s.custom?.value });
} finally {
  await browser.close();
}
