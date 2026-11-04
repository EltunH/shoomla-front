import { chromium, openProto, openApp, flat, btnInfo, protoNav, PLIST, PPANEL } from './h.mjs';
const W = Number(process.argv[2] || 1280);
const browser = await chromium.launch();
async function proto() {
  const p = await openProto(browser, W);
  await protoNav(p, W);
  await p.locator('button', { hasText: 'Quba Bağı' }).first().click(); await p.waitForTimeout(500);
  await p.getByText('Bütün bağlar', { exact: true }).last().click(); await p.waitForTimeout(1000);
  console.log('P header btns', JSON.stringify(await p.locator('button').evaluateAll(els => els.filter(e => e.offsetParent).map(e => e.innerText.trim()).filter(t => /Əkmə|Yeni|Sezonu|Yenidən/.test(t)).slice(0, 8))));
  const cards = await p.locator('div').filter({ hasText: /→ açıq/ }).evaluateAll(els => els.filter(e => getComputedStyle(e).borderTopColor === 'rgb(187, 247, 208)' && getComputedStyle(e).backgroundColor === 'rgb(240, 253, 244)').length);
  console.log('P cards', cards);
  console.log('P groups', JSON.stringify(await p.locator(PLIST).locator('div[style*="letter-spacing"]').allInnerTexts().catch(() => [])));
  console.log('P list', flat(await p.locator(PLIST).innerText()).slice(0, 500));
  await p.locator(PLIST).locator('.agri-row').first().click(); await p.waitForTimeout(500);
  const panel = p.locator(PPANEL);
  console.log('P panel', flat(await panel.innerText()).slice(0, 500));
  await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(600);
  const sz = p.locator('[data-screen-label="Sezonlar"]');
  const b = await sz.locator('button').allInnerTexts();
  console.log('P sz close count', b.filter(t => t.includes('Sezonu bağla')).length, 'blocks', b.filter(t => t.startsWith('▾')).length);
  // empty parcel in Quba Bağı (Nar)
  await p.locator('button', { hasText: 'Bütün bağlar' }).first().click(); await p.waitForTimeout(500);
  await p.getByText('Quba Bağı', { exact: true }).last().click(); await p.waitForTimeout(800);
  await p.locator(PLIST).locator('.agri-row', { hasText: 'əkmə yoxdur' }).first().click(); await p.waitForTimeout(500);
  console.log('P empty panel', flat(await p.locator(PPANEL).innerText()));
  const chip = await p.locator(PPANEL).locator('span').evaluateAll(els => els.filter(e => e.innerText.trim() === '—').map(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]));
  console.log('P empty chip', JSON.stringify(chip));
}
async function app() {
  const a = await openApp(browser, '/plantings', W);
  await a.waitForTimeout(800);
  await a.locator('header button', { hasText: 'Quba Bağı' }).first().click(); await a.waitForTimeout(500);
  await a.getByText('Bütün bağlar', { exact: true }).last().click(); await a.waitForTimeout(1500);
  console.log('A header btns', JSON.stringify(await a.locator('main button').evaluateAll(els => els.map(e => e.innerText.trim()).filter(t => /Əkmə|Yeni|Sezonu|Yenidən/.test(t)))));
  const cards = await a.locator('div').evaluateAll(els => els.filter(e => e.className && typeof e.className === 'string' && e.className.includes('flex-[1_1_220px]')).length);
  console.log('A cards', cards);
  console.log('A list', flat(await a.locator('main').innerText()).slice(0, 900));
  await a.getByRole('button', { name: /1-ci kvartal/ }).first().click(); await a.waitForTimeout(800);
  console.log('A url', a.url());
  const panel = a.locator('section').filter({ hasText: 'Sortlar' }).last();
  console.log('A panel', flat(await panel.innerText()).slice(0, 500));
  await a.locator('button', { hasText: 'İdarə et' }).click(); await a.waitForTimeout(1200);
  const sz = a.locator('section[aria-label="Sezonlar"]');
  const b = await sz.locator('button').allInnerTexts();
  console.log('A sz close count', b.filter(t => t.includes('Sezonu bağla')).length, 'blocks', b.filter(t => t.startsWith('▾')).length);
  // empty parcel f2k4
  const e = await openApp(browser, '/plantings', W);
  await e.locator('header button', { hasText: 'Quba Bağı' }).first().click(); await e.waitForTimeout(500);
  await e.getByText('Şamaxı Bağı', { exact: true }).last().click(); await e.waitForTimeout(1200);
  await e.getByRole('button', { name: /əkmə yoxdur/ }).first().click(); await e.waitForTimeout(800);
  const ep = e.locator('section').filter({ hasText: 'əkmə yoxdur' }).last();
  console.log('A empty url', e.url());
  console.log('A empty panel', flat(await ep.innerText()));
  const chip = await ep.locator('span').evaluateAll(els => els.filter(x => x.innerText.trim() === '—').map(x => [getComputedStyle(x).color, getComputedStyle(x).backgroundColor]));
  console.log('A empty chip', JSON.stringify(chip));
}
try { await proto(); } catch (e) { console.log('PROTO ERR', e.message.slice(0, 400)); }
try { await app(); } catch (e) { console.log('APP ERR', e.message.slice(0, 400)); }
await browser.close();
