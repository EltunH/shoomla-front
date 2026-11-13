import { chromium, openProto, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';
const W = Number(process.argv[2] || 1280);
const SIDE = process.argv[3] || 'both';
const browser = await chromium.launch();
const st = (el, props) => el.evaluate((e, props) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; for (const p of props) o[p] = c[p]; return o; }, props);
const flat = (s) => s.replace(/\n+/g, ' | ');
const btnInfo = (els) => els.filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.trim() || e.title || e.getAttribute('aria-label'), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.borderTopColor, c.fontSize, c.fontWeight]; });
async function proto() {
  const p = await openProto(browser, W);
  if (W < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Əkmələr & Mövsümlər' }).click();
  await p.waitForTimeout(800);
  const list = p.locator('[data-screen-label="Kvartallar"]');
  console.log('P LIST', flat(await list.innerText()).slice(0, 1500));
  await list.locator('.agri-row', { hasText: '1-ci kvartal' }).first().click();
  await p.waitForTimeout(600);
  const panel = p.locator('[data-screen-label="Kvartal detalı"]');
  console.log('P PANEL', flat(await panel.innerText()));
  console.log('P LISTVISIBLE', await list.count());
  console.log('P panel', JSON.stringify(await st(panel, ['borderTopColor', 'borderRadius', 'padding', 'gap'])));
  console.log('P title', JSON.stringify(await panel.evaluate(e => { const t = [...e.querySelectorAll('div')].find(d => getComputedStyle(d).fontSize === '16px'); const c = getComputedStyle(t); return [t.innerText, c.fontWeight]; })));
  console.log('P BTNS', JSON.stringify(await panel.locator('button').evaluateAll(btnInfo)));
  const rows = panel.locator('.agri-row');
  console.log('P ROWS', await rows.count());
  await rows.first().click(); await p.waitForTimeout(400);
  console.log('P EXP', flat(await panel.innerText()));
  console.log('P grid', JSON.stringify(await panel.evaluate(e => [...e.querySelectorAll('div')].filter(d => getComputedStyle(d).display === 'grid').map(d => getComputedStyle(d).gridTemplateColumns))));
  console.log('P BTNS2', JSON.stringify(await panel.locator('button').evaluateAll(btnInfo)));
  await panel.getByText('Tarixçə', { exact: true }).click(); await p.waitForTimeout(400);
  console.log('P TARIX', flat(await panel.innerText()));
  await panel.getByText('Cərgə xəritəsi', { exact: true }).click(); await p.waitForTimeout(400);
  console.log('P CERGE', flat(await panel.innerText()));
  console.log('P SEGS', JSON.stringify(await panel.locator('div[title]').evaluateAll(els => els.map(e => e.title))));
  await panel.getByText('Sortlar', { exact: true }).click(); await p.waitForTimeout(400);
  console.log('P BACK SORT expanded?', (await panel.innerText()).includes('Əkim tarixi'));
  if (W >= 960) {
    await list.locator('.agri-row', { hasText: '1-ci kvartal' }).first().click(); await p.waitForTimeout(400);
    console.log('P reclick panel count', await p.locator('[data-screen-label="Kvartal detalı"]').count());
    await list.locator('.agri-row', { hasText: '1-ci kvartal' }).first().click(); await p.waitForTimeout(400);
    console.log('P reopen expanded?', (await p.locator('[data-screen-label="Kvartal detalı"]').innerText()).includes('Əkim tarixi'));
  } else {
    await panel.getByText('‹ Kvartallar').click(); await p.waitForTimeout(400);
    console.log('P back: list', await p.locator('[data-screen-label="Kvartallar"]').count(), 'panel', await p.locator('[data-screen-label="Kvartal detalı"]').count());
  }
}
async function app() {
  const a = await openApp(browser, '/plantings', W);
  await a.waitForTimeout(800);
  await a.getByRole('button', { name: /1-ci kvartal/ }).first().click();
  await a.waitForTimeout(800);
  const panel = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
  console.log('A URL', a.url());
  console.log('A PANEL', flat(await panel.innerText()));
  console.log('A panel', JSON.stringify(await st(panel, ['borderTopColor', 'borderRadius', 'padding', 'gap'])));
  console.log('A title', JSON.stringify(await st(panel.locator('h2'), ['fontSize', 'fontWeight'])));
  console.log('A BTNS', JSON.stringify(await panel.locator('button, a').evaluateAll(btnInfo)));
  const rows = panel.locator('li > button');
  console.log('A ROWS', await rows.count());
  await rows.first().click(); await a.waitForTimeout(400);
  console.log('A EXP', flat(await panel.innerText()));
  console.log('A grid', JSON.stringify(await st(panel.locator('dl').first(), ['gridTemplateColumns'])));
  console.log('A BTNS2', JSON.stringify(await panel.locator('button, a').evaluateAll(btnInfo)));
  await panel.getByRole('button', { name: 'Tarixçə' }).click(); await a.waitForTimeout(800);
  console.log('A TARIX', flat(await panel.innerText()));
  await panel.getByRole('button', { name: 'Cərgə xəritəsi' }).click(); await a.waitForTimeout(400);
  console.log('A CERGE', flat(await panel.innerText()));
  console.log('A SEGS', JSON.stringify(await panel.locator('div[title]').evaluateAll(els => els.map(e => e.title))));
  await panel.getByRole('button', { name: 'Sortlar' }).click(); await a.waitForTimeout(400);
  console.log('A BACK SORT expanded?', (await panel.innerText()).includes('Əkim tarixi'));
  if (W >= 960) {
    await a.getByRole('button', { name: /1-ci kvartal/ }).first().click(); await a.waitForTimeout(400);
    console.log('A reclick panel count', await a.locator('section[aria-label="Alma · 1-ci kvartal"]').count());
    await a.getByRole('button', { name: /1-ci kvartal/ }).first().click(); await a.waitForTimeout(600);
    console.log('A reopen expanded?', (await a.locator('section[aria-label="Alma · 1-ci kvartal"]').innerText()).includes('Əkim tarixi'));
  } else {
    await panel.getByRole('button', { name: '‹ Kvartallar' }).click(); await a.waitForTimeout(400);
    console.log('A back: url', a.url());
  }
}
if (SIDE !== 'app') { try { await proto(); } catch (e) { console.log('PROTO ERR', e.message.slice(0, 300)); } }
if (SIDE !== 'proto') { try { await app(); } catch (e) { console.log('APP ERR', e.message.slice(0, 300)); } }
await browser.close();
