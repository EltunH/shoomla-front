// Gate BG1a round 1, checker A: the «Ziyan» (write-off) drawer's unit picker reads «Vahidlər» under its own query key
// (financeKeys.units). One page as the Sahib: open the drawer (cache the units), then in «Vahidlər» switch QA-Qutu off
// and add «Qutu9», then open the drawer again at once (inside the 30 s stale time) and after 31 s.
// Usage: node scripts/parity/gates/bg1a/A-units-writeoff.mjs [width=1280]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const go = async (p, to) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, to);
  await wait(p, 1500);
};
const unitOptions = (p) =>
  p.locator('[role=dialog]').last().evaluate((d) =>
    [...d.querySelectorAll('select')].map((s) => [...s.options].map((o) => o.text)).find((o) => o.some((t) => /^(kq|əd|metr)$/.test(t))) ?? null,
  );
const openDrawer = async (p) => {
  await go(p, '/finance?tab=write-offs');
  await p.getByRole('button', { name: 'Yeni', exact: true }).first().click(); await wait(p, 1200);
  return unitOptions(p);
};
try {
  const p = await openApp(browser, '/finance?tab=write-offs', width);
  await wait(p, 1200);
  show('before', await openDrawer(p));
  await p.keyboard.press('Escape'); await wait(p);
  await go(p, '/registry/units');
  const sw = p.locator('main tr, main ul > li', { has: p.getByText('QA-Qutu', { exact: true }) }).locator('[role=switch]').locator('visible=true').first();
  await sw.click(); await wait(p, 500);
  await p.locator('[role=alertdialog],[role=dialog]').last().getByRole('button', { name: 'Deaktiv et' }).click(); await wait(p, 900);
  await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 400);
  const d = p.locator('[role=dialog]').last();
  await d.locator('input').nth(0).fill('Qutu9'); await d.locator('input').nth(1).fill('q9');
  await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 1000);
  show('at once', await openDrawer(p));
  await p.keyboard.press('Escape'); await wait(p);
  await wait(p, 31_000);
  show('after 31 s', await openDrawer(p));
} finally {
  await browser.close();
}
