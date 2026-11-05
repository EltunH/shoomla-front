// Gate D5 (round 1): a future base date together with a range's own future date, then the save (P:13464 checks the
// base date first and stops with the toast), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/future.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);

const state = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    return {
      open: [...document.querySelectorAll('button')].some((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim())),
      toasts: [...new Set([...document.querySelectorAll('body *')].filter((e) => vis(e) && /^[✓!]\n/.test(e.innerText?.trim() ?? '') && e.innerText.trim().split('\n').length <= 3).map((e) => e.innerText.replace(/\s+/g, ' ').trim()))],
      marks: [...document.querySelectorAll('p, div, span')].filter((e) => vis(e) && e.children.length === 0 && /gələcəkdə/.test(e.innerText) && !/^[✓!]/.test(e.parentElement?.innerText ?? '')).map((e) => e.innerText.trim()),
    };
  });

try {
  const p = await openPlantings(browser, side, Number(process.argv[3] ?? 1280));
  await openHeaderCreate(p, side);
  if (side === 'app') {
    await d(p).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(800);
    await pick(p, side, 'kvartal axtar…', 'Alma bağı · 2-ci parsel');
  } else await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
  const [a, b] = side === 'app' ? ['1', '2'] : ['52', '53'];
  await d(p).getByPlaceholder('başlanğıc').first().fill(a);
  await d(p).getByPlaceholder('son').first().fill(b);
  await p.waitForTimeout(600);
  await d(p).locator('button').filter({ hasText: /sort\/tarix fərqləndir/ }).first().click();
  await p.waitForTimeout(500);
  const dates = d(p).locator('input[type="date"]');
  show('F0 date inputs', await dates.evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.title || '(base)')));
  // The range's own date (has a title) and the base date, both in the future.
  await d(p).locator('input[type="date"][title]').first().fill('2099-01-01');
  await d(p).locator('input[type="date"]:not([title])').first().fill('2099-01-01');
  await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
  await p.waitForTimeout(900);
  show('F1 both future, save', await state(p));
} finally {
  await browser.close();
}
