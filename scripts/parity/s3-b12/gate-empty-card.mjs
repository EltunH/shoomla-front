// Gate F-B12-1 round 1: the empty-orchard card button, prototype (owner data, «Test», owner) or app (yeni@, Test Bağı):
// computed style of the button and its icon, hover background, keyboard focus (Tab until the button), then the edge
// set: double click (how many wizards open, step text), Escape, a second open and an outside click on the overlay.
// Read-only (nothing is saved: the wizard is closed without a write).
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-empty-card.mjs proto|app [width] [login]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const show = (tag, v) => console.log(`${side} ${width} ${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const btnStyle = (b) =>
  b.evaluate((e) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const svg = e.querySelector('svg');
    const s = svg?.getBoundingClientRect();
    return {
      box: [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100],
      bg: c.backgroundColor, color: c.color, radius: c.borderRadius, pad: c.padding, mt: c.marginTop, gap: c.gap,
      font: `${c.fontSize}/${c.fontWeight} ${c.fontFamily.split(',')[0]}`, cursor: c.cursor, border: c.borderTopWidth,
      icon: s ? [Math.round(s.width * 10) / 10, Math.round(s.height * 10) / 10, getComputedStyle(svg).color] : null,
      outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}`, shadow: c.boxShadow,
    };
  });
// Open wizards: the app's dialogs, the prototype's «Yeni kvartal» drawer titles.
const wizards = (p) =>
  p.evaluate((app) => {
    if (app) return [...document.querySelectorAll('[role="dialog"]')].map((d) => d.innerText.slice(0, 80).replace(/\n+/g, ' | '));
    return [...document.querySelectorAll('body *')]
      .filter((e) => e.children.length === 0 && e.textContent.trim() === 'Yeni kvartal' && e.offsetParent)
      .map((e) => e.parentElement.innerText.slice(0, 80).replace(/\n+/g, ' | '));
  }, side === 'app');

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('Test', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, process.argv[4] ?? 'yeni@shoomla.az');
    await p.waitForTimeout(1500);
  }
  const btn = p.getByRole('button', { name: 'İlk kvartalı yarat' });
  show('button count', await btn.count());
  if ((await btn.count()) === 0) process.exit(0);
  show('rest', await btnStyle(btn));
  await btn.hover();
  await p.waitForTimeout(300);
  show('hover', (await btnStyle(btn)).bg);
  await p.mouse.move(0, 0);
  // Keyboard: Tab from the top of the page until the button has focus (max 60 steps).
  await p.evaluate(() => document.activeElement?.blur());
  let steps = 0;
  for (; steps < 60; steps++) {
    await p.keyboard.press('Tab');
    if (await btn.evaluate((e) => e === document.activeElement)) break;
  }
  await p.waitForTimeout(400); // the button's transition-colors also animates outline-color
  const focus = await btnStyle(btn);
  show('focus after Tab x' + (steps + 1), { outline: focus.outline, shadow: focus.shadow });
  await p.keyboard.press('Enter');
  await p.waitForTimeout(700);
  show('Enter opens', await wizards(p));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(700);
  show('after Escape', await wizards(p));
  if ((await wizards(p)).length) {
    // The prototype drawer may not close on Escape; close it by its × to go on.
    const close = p.locator('.agri-drawer-head button, [role="dialog"] button[aria-label="Bağla"]').first();
    if (await close.count()) await close.click().catch(() => {});
    await p.waitForTimeout(500);
    show('after close', await wizards(p));
  }
  await btn.dblclick();
  await p.waitForTimeout(900);
  show('after double click', await wizards(p));
  // Outside click: top-left corner of the viewport.
  await p.mouse.click(5, 450);
  await p.waitForTimeout(700);
  show('after outside click', await wizards(p));
} finally {
  await browser.close();
}
