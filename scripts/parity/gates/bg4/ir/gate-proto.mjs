// BG4 gate, irrigation: prototype measurements the builder's ir*-proto scripts do not take (control heights in the
// panel and the dialogs, the button cursors), on the owner's data. Fresh context; writes stay in it.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg4/ir/gate-proto.mjs [width] > .../out/gate-proto-<width>.txt
import { chromium, openProto } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const heights = (loc) => loc.evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => [e.innerText?.trim() || e.tagName + ':' + (e.type || ''), Math.round(e.getBoundingClientRect().height), getComputedStyle(e).cursor]));

try {
  const p = await openProto(browser, width);
  const nav = p.locator('.agri-nav', { hasText: 'Suvarma & Göllər' }).first();
  if (!(await nav.isVisible())) { await p.locator('header button').first().click(); await wait(p, 500); }
  await nav.click(); await wait(p, 700);
  await p.locator('main button', { hasText: /^Yeni qrafik$/ }).click(); await wait(p);
  const panel = p.locator('main div', { hasText: /^Yeni suvarma qrafiki$/ }).last().locator('xpath=..');
  show('plan panel controls', await heights(panel.locator('input,select,button')));
  await panel.locator('button', { hasText: /^Ləğv et$/ }).click(); await wait(p);
  await p.locator('main button', { hasText: /^Jurnal$/ }).first().click(); await wait(p, 500);
  await p.locator('main button', { hasText: /^Suvarma yaz$/ }).click(); await wait(p);
  const fixed = p.locator('div[style*="position: fixed"][style*="z-index: 80"]');
  show('log dialog controls', await heights(fixed.locator('input,select,button')));
  await fixed.locator('button', { hasText: /^Bağla$/ }).click(); await wait(p);
  await p.locator('main button', { hasText: /^Göllər$/ }).first().click(); await wait(p, 500);
  await p.locator('main button', { hasText: /^Yeni göl$/ }).click(); await wait(p);
  show('lake dialog buttons', await heights(p.locator('.agri-modal-card button')));
} finally {
  await browser.close();
}
