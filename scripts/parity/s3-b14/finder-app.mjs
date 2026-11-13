// S3 B14: the app's «Filtr» today (before the slice), list and detail, one width. Read-only.
// Usage: node finder-app.mjs [width] [login]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

const filtr = (p) => p.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((e) => e.offsetParent && /Filtr/.test(e.innerText));
  if (!b) return 'none';
  const r = b.getBoundingClientRect();
  const c = getComputedStyle(b);
  const wrap = b.parentElement;
  const wr = wrap.getBoundingClientRect();
  return `«${b.innerText.trim().replace(/\n/g, ' | ')}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} disabled=${b.disabled} bg ${c.backgroundColor} col ${c.color} bd ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} font ${c.fontSize}/${c.fontWeight} op ${c.opacity} cur ${c.cursor} | wrap «${wrap.innerText.trim().replace(/\n/g, ' | ')}» ${Math.round(wr.width)}x${Math.round(wr.height)} title=${wrap.title || b.title || ''}`;
});

try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1500);
  show('list filtr', await filtr(p));
  show('list header texts', (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 10).join(' / '));
  await p.locator('main button').filter({ hasText: /Filtr/ }).first().click({ force: true }).catch(() => {});
  await p.waitForTimeout(400);
  show('after click: panel?', await p.evaluate(() => /Sort tapıcı/.test(document.querySelector('main').innerText)));
  // The phone card and the desktop link both lead to /orchards/f1k1; follow the first one that is visible.
  const href = await p.evaluate(() => [...document.querySelectorAll('main a[href^="/orchards/"]')].find((a) => a.offsetParent)?.getAttribute('href'));
  await p.locator(`main a[href="${href}"]:visible`).first().click();
  await p.waitForTimeout(1500);
  show('detail url', p.url().replace(/^https?:\/\/[^/]+/, ''));
  show('detail filtr', await filtr(p));
  show('detail rows card', (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter((t) => /Cərgə|cərgə/.test(t)).slice(0, 8).join(' / '));
} finally {
  await browser.close();
}
