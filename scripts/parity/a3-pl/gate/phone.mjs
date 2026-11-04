import { chromium, openProto, openApp, flat, st, protoNav, PLIST, PPANEL } from './h.mjs';
const W = Number(process.argv[2] || 390);
const browser = await chromium.launch();
const geo = (m) => m.evaluate((root) => {
  const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const card = root.getBoundingClientRect();
  const inputs = [...root.querySelectorAll('input, select')].filter(e => e.offsetParent).map(e => [e.placeholder || e.type || e.tagName, ...r(e)]);
  const mode = [...root.querySelectorAll('button')].filter(e => /İtki \(ziyan\)|Başqa yerə/.test(e.innerText)).map(e => [e.innerText, ...r(e)]);
  const foot = [...root.querySelectorAll('button')].filter(e => /İmtina|qeyd et/.test(e.innerText)).map(e => [e.innerText, ...r(e)]);
  const c = getComputedStyle(root);
  return { card: [Math.round(card.x), Math.round(card.y), Math.round(card.width), Math.round(card.height), c.paddingLeft, c.paddingTop, c.borderTopWidth], inputs, mode, foot };
});
async function proto() {
  const p = await openProto(browser, W);
  await protoNav(p, W);
  await p.locator(PLIST).locator('.agri-row', { hasText: '1-ci kvartal' }).first().click(); await p.waitForTimeout(600);
  const panel = p.locator(PPANEL);
  await panel.locator('.agri-row').first().click(); await p.waitForTimeout(300);
  await panel.getByText('İtki / köçür').first().click(); await p.waitForTimeout(500);
  const m = p.locator('.agri-modal-card', { hasText: 'Ağac itkisi' });
  console.log('P loss', JSON.stringify(await geo(m)));
  await m.locator('button').filter({ hasText: 'İmtina' }).click(); await p.waitForTimeout(300);
  await panel.getByText('‹ Kvartallar').click(); await p.waitForTimeout(300);
  await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(500);
  const sz = p.locator('[data-screen-label="Sezonlar"]');
  console.log('P sz grid', JSON.stringify(await sz.evaluate(e => [...e.querySelectorAll('div')].filter(d => getComputedStyle(d).display === 'grid').slice(0, 2).map(d => [getComputedStyle(d).gridTemplateColumns, Math.round(d.getBoundingClientRect().width), d.innerText.replace(/\n/g, ' | ').slice(0, 120)]))));
  console.log('P page scrollWidth', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
}
async function app() {
  const a = await openApp(browser, '/plantings?parcel=f1k1', W);
  await a.waitForTimeout(800);
  const panel = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
  await panel.locator('li > button').nth(1).click(); await a.waitForTimeout(300);
  await panel.getByRole('button', { name: 'İtki / köçür' }).click(); await a.waitForTimeout(500);
  const m = a.getByRole('dialog');
  console.log('A loss', JSON.stringify(await geo(m)));
  await m.getByRole('button', { name: 'İmtina' }).click(); await a.waitForTimeout(300);
  await panel.getByRole('button', { name: '‹ Kvartallar' }).click(); await a.waitForTimeout(300);
  await a.locator('button', { hasText: 'İdarə et' }).click(); await a.waitForTimeout(900);
  const sz = a.locator('section[aria-label="Sezonlar"]');
  console.log('A sz grid', JSON.stringify(await sz.evaluate(e => [...e.querySelectorAll('div')].filter(d => getComputedStyle(d).display === 'grid').slice(0, 2).map(d => [getComputedStyle(d).gridTemplateColumns, Math.round(d.getBoundingClientRect().width), d.innerText.replace(/\n/g, ' | ').slice(0, 120)]))));
  console.log('A page scrollWidth', await a.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
}
try { await proto(); } catch (e) { console.log('PROTO ERR', e.message.slice(0, 400)); }
try { await app(); } catch (e) { console.log('APP ERR', e.message.slice(0, 400)); }
await browser.close();
