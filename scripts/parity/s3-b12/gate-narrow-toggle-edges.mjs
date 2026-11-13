// Gate F-B12-5 round 1: the desktop sidebar toggle edge set at one width, prototype or app: box and style, hover
// background / filter, focus + Enter, double click, Escape, aside transition, and the width 90 ms after a click
// (mid-transition). Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/gate-narrow-toggle-edges.mjs proto|app [width ...]
import { chromium, openProto, openApp } from '../proto.mjs';

const side = process.argv[2];
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const widths = process.argv.slice(3).map(Number);
const browser = await chromium.launch();
const asideW = (p) =>
  p.evaluate(() => {
    const a = document.querySelector('aside') ?? [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().height > 300);
    return Math.round(a.getBoundingClientRect().width);
  });
try {
  for (const width of widths.length ? widths : [900]) {
    const p = side === 'proto' ? await openProto(browser, width) : await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
    await p.waitForTimeout(1000);
    const toggle = side === 'proto' ? p.locator('header button').first() : p.locator('header button[aria-pressed]');
    const style = () =>
      toggle.evaluate((e) => {
        const c = getComputedStyle(e);
        const b = e.getBoundingClientRect();
        const a = document.querySelector('aside') ?? [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().height > 300);
        return `box ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} radius ${c.borderRadius} bg ${c.backgroundColor} filter ${c.filter} cursor ${c.cursor} color ${c.color} | aside transition «${getComputedStyle(a).transition}»`;
      });
    const out = [`rest: ${await style()}`];
    await toggle.hover();
    await p.waitForTimeout(300);
    out.push(`hover: ${await style()}`);
    await toggle.click();
    await p.waitForTimeout(90);
    out.push(`90 ms after click: aside ${await asideW(p)}`);
    await p.waitForTimeout(600);
    out.push(`after click: aside ${await asideW(p)}`);
    await toggle.dblclick();
    await p.waitForTimeout(600);
    out.push(`after double click: aside ${await asideW(p)}`);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    out.push(`after Escape: aside ${await asideW(p)}`);
    await toggle.focus();
    await p.keyboard.press('Enter');
    await p.waitForTimeout(600);
    out.push(`focus + Enter: aside ${await asideW(p)} | focus outline ${await toggle.evaluate((e) => getComputedStyle(e).outlineStyle + ' ' + getComputedStyle(e).outlineWidth + ' ' + getComputedStyle(e).boxShadow)}`);
    await p.reload();
    await p.waitForTimeout(1500);
    out.push(`after reload: aside ${await asideW(p).catch(() => 'n/a')}`);
    console.log(`${side} ${width}:\n  ${out.join('\n  ')}`);
    await p.context().close();
  }
} finally {
  await browser.close();
}
