import { chromium, openProto, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';
export { chromium, openProto, openApp };
export const flat = (s) => s.replace(/\n+/g, ' | ');
export const st = (el, props) => el.evaluate((e, props) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const p of props) o[p] = c[p]; return o; }, props);
export const btnInfo = (els) => els.filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim() || e.title || e.getAttribute('aria-label'), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.borderTopColor, c.fontSize, c.fontWeight, c.cursor]; });
export async function protoNav(p, w, label = 'Əkmələr & Mövsümlər') {
  // The prototype is a phone only below 820 (P:8519); at 820-959 the first button is the desktop sidebar toggle.
  if (w < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: label }).click();
  await p.waitForTimeout(800);
}
/** Prototype farm switcher: click the header farm button, then the option. */
export async function protoFarm(p, name) {
  await p.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|QA-/ }).first().click();
  await p.waitForTimeout(400);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(800);
}
export const PLIST = '[data-screen-label="Kvartallar"]';
export const PPANEL = '[data-screen-label="Kvartal detalı"]';
