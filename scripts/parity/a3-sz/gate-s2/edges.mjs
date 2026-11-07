// Gate A3-SZ S2 (round 1): the reopen dialog edge set on the prototype or the app: hover, Tab, Enter, long reason,
// 390 layout, double click with request count, the panel before / after the save.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s2/edges.mjs [proto|app] [width]
import { chromium, open, show } from '../gate-s1/lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const card = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const c =
      document.querySelector('[role="dialog"]') ??
      [...document.querySelectorAll('div')].find((e) => e.style.maxWidth === '480px' && vis(e));
    if (!vis(c)) return null;
    const r = c.getBoundingClientRect();
    const box = (e) => {
      const b = e.getBoundingClientRect();
      return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
    };
    const ta = c.querySelector('textarea');
    const note = [...c.querySelectorAll('div,p')].find((e) => vis(e) && /^Sezon .* yenidən açılır\./.test(e.innerText.trim()) && getComputedStyle(e).borderTopWidth === '1px');
    return {
      card: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
      vh: innerHeight,
      scrollW: document.documentElement.scrollWidth,
      note: note ? box(note) : null,
      ta: ta ? box(ta) : null,
      buttons: [...c.querySelectorAll('button')].filter(vis).map((b) => [b.innerText.trim() || b.getAttribute('aria-label'), ...box(b)]),
    };
  });
const style = (loc, props) =>
  loc.evaluate((e, props) => {
    const c = getComputedStyle(e);
    return props.map((k) => c[k]).join(' ');
  }, props);
const save = (p) => p.getByRole('button', { name: /^Yenidən aç$/ }).last();
const cancel = (p) => p.getByRole('button', { name: /^Ləğv$/ }).last();
const blocks = (p) =>
  p.evaluate(() => (document.body.innerText.match(/[^\n]*\d\d\.\d\d\.\d{4} → (açıq|\d\d\.\d\d\.\d{4})[^\n]*/g) ?? []).slice(0, 10));
async function openReopen(p) {
  const a = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ }).first();
  if (!(await p.getByRole('button', { name: /^Yenidən aç$/ }).count())) await a.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Yenidən aç$/ }).first().click();
  await p.waitForTimeout(500);
}

try {
  const p = await open(browser, side, width);
  const posts = [];
  p.on('request', (r) => {
    if (r.method() === 'POST' && /reopen/.test(r.url())) posts.push(r.url());
  });
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  if (side === 'proto') {
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
    await p.waitForTimeout(500);
    await p.locator('textarea').last().fill('abc');
    await p.waitForTimeout(300);
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).last().click();
    await p.waitForTimeout(800);
  }
  show('E0 panel before', await blocks(p));
  await openReopen(p);
  show('E1 layout', await card(p));
  // Hover
  const BG = ['backgroundColor', 'filter', 'cursor', 'color'];
  show('E2 cancel rest', await style(cancel(p), BG));
  await cancel(p).hover();
  await p.waitForTimeout(250);
  show('E2 cancel hover', await style(cancel(p), BG));
  await save(p).hover({ force: true });
  await p.waitForTimeout(250);
  show('E2 save grey hover', await style(save(p), BG));
  await p.locator('textarea').last().fill('abc');
  await p.mouse.move(1, 1);
  await p.waitForTimeout(250);
  show('E2 save ok rest', await style(save(p), BG));
  await save(p).hover();
  await p.waitForTimeout(250);
  show('E2 save ok hover', await style(save(p), BG));
  // Tab order from the textarea
  await p.locator('textarea').last().focus();
  const order = [];
  for (let i = 0; i < 4; i++) {
    await p.keyboard.press('Tab');
    order.push(await p.evaluate(() => `${document.activeElement?.tagName.toLowerCase()} ${(document.activeElement?.innerText || document.activeElement?.value || '').trim().slice(0, 20)}`));
  }
  show('E3 Tab from reason (reason abc)', order);
  await p.locator('textarea').last().fill('');
  await p.locator('textarea').last().focus();
  const order2 = [];
  for (let i = 0; i < 3; i++) {
    await p.keyboard.press('Tab');
    order2.push(await p.evaluate(() => `${document.activeElement?.tagName.toLowerCase()} ${(document.activeElement?.innerText || '').trim().slice(0, 20)}`));
  }
  show('E3 Tab from reason (empty)', order2);
  // Enter in the textarea
  await p.locator('textarea').last().fill('abc');
  await p.locator('textarea').last().focus();
  await p.keyboard.press('End');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(400);
  show('E4 Enter in reason: value / dialog / posts', [JSON.stringify(await p.locator('textarea').last().inputValue()), Boolean(await card(p)), posts.length]);
  // Long reason
  await p.locator('textarea').last().fill('Uzun səbəb '.repeat(60));
  await p.waitForTimeout(300);
  show('E5 long reason layout', await card(p));
  await p.locator('textarea').last().fill('line1\nline2\nline3\nline4\nline5');
  await p.waitForTimeout(300);
  show('E5 five lines layout', await card(p));
  // Double click a valid save
  await p.locator('textarea').last().fill('  Səhv bağlanıb  ');
  await p.waitForTimeout(200);
  await save(p).dblclick();
  await p.waitForTimeout(1500);
  show('E6 posts after dblclick', posts.length);
  show('E6 dialog open', Boolean(await card(p)));
  show('E7 panel after', await blocks(p));
  show('E7 archive', await p.evaluate(() => document.body.innerText.match(/Arxiv: \d+ bağlı sezon/g)));
  show('E7 focus after close', await p.evaluate(() => `${document.activeElement?.tagName.toLowerCase()} ${(document.activeElement?.innerText || '').trim().slice(0, 30)}`));
} finally {
  await browser.close();
}
