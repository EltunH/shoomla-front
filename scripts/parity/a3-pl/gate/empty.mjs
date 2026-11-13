import { chromium, openApp, flat } from './h.mjs';
const W = Number(process.argv[2] || 1280);
const browser = await chromium.launch();
const e = await openApp(browser, '/plantings', W);
await e.waitForTimeout(800);
if (W < 820) { await e.locator('header button').first().click(); await e.waitForTimeout(400); }
await e.locator('button', { hasText: 'Quba Bağı' }).first().click(); await e.waitForTimeout(500);
await e.getByText('Şamaxı Bağı', { exact: true }).last().click(); await e.waitForTimeout(1200);
console.log('A list', flat(await e.locator('main').innerText()).slice(0, 900));
await e.goto('http://localhost:5173/plantings?parcel=f2k4'); await e.waitForTimeout(1500);
const ep = e.locator('section').filter({ hasText: 'Kvartallar' }).last();
console.log('A empty url', e.url());
const sec = e.locator('section[aria-label]');
console.log('A sections', JSON.stringify(await sec.evaluateAll(els => els.map(x => x.getAttribute('aria-label')))));
const panel = e.locator('section[aria-label="Alma · 2-ci parsel"]').last();
console.log('A empty panel', flat(await panel.innerText()));
console.log('A empty chip', JSON.stringify(await panel.locator('span').evaluateAll(els => els.filter(x => x.innerText.trim() === '—').map(x => [getComputedStyle(x).color, getComputedStyle(x).backgroundColor]))));
await browser.close();
