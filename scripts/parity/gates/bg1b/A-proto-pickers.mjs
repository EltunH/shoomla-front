// Gate BG1b checker A: prototype salary dialog person pickers (P:4092-4093, selSalT / selSalO P:16183-16184) and the
// storage lot «Alış» pickers (P:4312-4313, selLfT / selLfO P:16172-16173): do they end with «+ Yeni işçi əlavə et…
// (tam forma)» (`_wOpt`, P:16157)? Owner data, Sahib, Quba Bağı.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg1b/A-proto-pickers.mjs [width=1280]
import { openAs, nav, show, wait, topModal } from '../../s3-rs/rs-h.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const fullRows = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.children.length === 0 && /Yeni işçi əlavə et/.test(d.innerText) && d.getBoundingClientRect().width > 0).map((d) => `${d.innerText.trim()}|${getComputedStyle(d).color}|${getComputedStyle(d).fontWeight}`));

try {
  const p = await openAs(browser, width, 'sahib@agroshefa.az', false);
  await nav(p, width, 'Maliyyə');
  await p.locator('main div').filter({ hasText: /^Məsrəf$/ }).first().click().catch(() => {}); await wait(p, 700);
  await p.locator('main button', { hasText: /^Maaş hesabla$/ }).first().click(); await wait(p, 900);
  const m = await topModal(p);
  show('S dialog text', m?.text.slice(0, 20));
  // Tick the first person so the «Tapşırıq verən» / «Ödəyən» pickers show (P:4092 inside the picked block).
  const boxes = p.locator('div[style*="position: fixed"] input[type=checkbox]');
  show('S checkboxes', await boxes.count());
  show('S checkboxes checked', await boxes.evaluateAll((a) => a.map((b) => b.checked)));
  const inputs = p.locator('div[style*="position: fixed"] input[placeholder="işçi axtar…"]');
  show('S picker inputs', await inputs.count());
  for (let i = 0; i < Math.min(await inputs.count(), 2); i += 1) {
    await inputs.nth(i).click(); await wait(p, 400);
    show(`S picker ${i} full-form rows`, await fullRows(p));
    show(`S picker ${i} selbox text`, await inputs.nth(i).evaluate((e) => e.closest('[data-selbox]')?.innerText.split('\n').filter(Boolean).slice(-4)));
    await p.keyboard.press('Escape'); await wait(p, 200);
  }
  await p.context().close();
} finally {
  await browser.close();
}
