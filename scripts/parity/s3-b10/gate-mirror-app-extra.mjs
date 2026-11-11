// Gate S3 B10b (round 1) extra app checks: the focus ring of a mirror row inside the overflow-hidden card (screenshot),
// the RTL chevron (global rule + the row's own class), the English texts, «Bütün bağlar» as a reader.
// Usage: node scripts/parity/s3-b10/gate-mirror-app-extra.mjs [outDir]
import { chromium, openApp } from '../proto.mjs';

const out = process.argv[2] ?? '.';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', 1280, 900, 'sahib@shoomla.az');
await p.getByRole('button', { name: /^Texnika/ }).first().waitFor();
await p.getByRole('button', { name: /^Texnika/ }).first().click();
await p.waitForTimeout(500);
// keyboard focus on the row: Tab from the Aqreqat card
await p.getByRole('button', { name: /^Aqreqat/ }).first().focus();
await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
const focus = await p.evaluate(() => {
  const a = document.activeElement; const s = a.closest('section'); const ar = a.getBoundingClientRect(); const sr = s?.getBoundingClientRect();
  const c = getComputedStyle(a);
  return { tag: a.tagName, text: a.innerText.split('\n')[0], outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} offset ${c.outlineOffset}`, row: [ar.left, ar.right, ar.top, ar.bottom].map(Math.round), section: sr && [sr.left, sr.right, sr.top, sr.bottom].map(Math.round), sectionOverflow: s && getComputedStyle(s).overflow };
});
show('E1 focused row', focus);
const sec = p.locator('main section').first();
await sec.screenshot({ path: `${out}/gate-mirror-focus-row.png` });
// RTL chevron
const chev = await p.evaluate(() => {
  const svg = document.querySelector('main section a svg.lucide-chevron-right');
  const before = getComputedStyle(svg).scale;
  document.documentElement.setAttribute('dir', 'rtl');
  const after = getComputedStyle(svg).scale; const tr = getComputedStyle(svg).transform;
  const cls = svg.getAttribute('class');
  document.documentElement.setAttribute('dir', 'ltr');
  return { cls, ltrScale: before, rtlScale: after, rtlTransform: tr };
});
show('E2 chevron', chev);
// English
await p.locator('header button', { hasText: /^EN$/ }).first().click().catch((e) => show('E3 no EN button', String(e).slice(0, 80)));
await p.waitForTimeout(500);
show('E3 en mirror', await p.evaluate(() => [...document.querySelectorAll('main section')].map((s) => s.innerText.split('\n').filter(Boolean)).find((t) => t.length)));
show('E3 en cards', await p.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => b.innerText.replace(/\n/g, ' | ')).slice(0, 5)));
await browser.close();
