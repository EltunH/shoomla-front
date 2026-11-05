// A3-PD D1 gate round 2, app only: the arrow mark after a list closed by a keyboard pick or by Escape (side of the G-5
// fix: does a list reopened by ArrowDown start from the old mark?).
// Usage: node scripts/parity/a3-pd/gate/r2-keys.mjs
import { chromium, drawerState, neutralClick, openPlantings, pick, show } from '../h.mjs';

const browser = await chromium.launch();
const d = (p) => p.getByRole('dialog');
const mark = (p) =>
  p.evaluate(() => {
    const box = document.querySelector('[role="dialog"] input[placeholder="kvartal axtar…"]');
    const id = box?.getAttribute('aria-activedescendant');
    return { open: document.querySelectorAll('[role="listbox"]').length, marked: id ? document.getElementById(id)?.innerText : null };
  });
try {
  const p = await openPlantings(browser, 'app');
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await p.waitForTimeout(700);
  const kv = d(p).getByPlaceholder('kvartal axtar…');
  await kv.focus();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  show('R1 focus, ArrowDown x2', await mark(p));
  await p.keyboard.press('Enter');
  await p.waitForTimeout(200);
  show('R1 Enter: kvartal', (await drawerState(p, 'app')).fields.Kvartal?.value);
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(200);
  show('R2 ArrowDown on the closed field after the pick', await mark(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  show('R3 Escape: dialog', await d(p).count());
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(200);
  show('R3 ArrowDown after Escape', await mark(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  // The round 1 app-keys.mjs K3-K5 tail, which assumed the K2b Escape closed the drawer (fixed by G-5): blur first so
  // the focus opens the list again.
  await neutralClick(p, 'app');
  await kv.focus();
  await p.waitForTimeout(200);
  show('K3 focus: list open', (await mark(p)).open);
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
  const s = await drawerState(p, 'app');
  show('K5 reopen', { kv: s.fields.Kvartal?.value, so: s.fields.Sort?.value, custom: s.custom?.value });
} finally {
  await browser.close();
}
