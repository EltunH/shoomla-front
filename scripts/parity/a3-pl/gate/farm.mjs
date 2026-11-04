import { chromium, openProto, openApp, flat, btnInfo, protoNav, PLIST, PPANEL } from './h.mjs';
const W = Number(process.argv[2] || 1280);
const browser = await chromium.launch();
const p = await openProto(browser, W);
await protoNav(p, W);
await p.locator('button', { hasText: 'Quba Bağı' }).first().click(); await p.waitForTimeout(500);
const opts = await p.locator('button, [onclick], div').filter({ hasText: /^(Bütün bağlar|QA-SEZON|QA-Bağ|Şamaxı Bağı|Quba Bağı)$/ }).evaluateAll(els => els.filter(e => e.offsetParent).map(e => [e.tagName, e.innerText]));
console.log('OPTS', JSON.stringify(opts));
console.log('BODY', flat(await p.locator('body').innerText()).slice(0, 600));
// pick QA-SEZON
await p.getByText('QA-SEZON', { exact: true }).last().click(); await p.waitForTimeout(800);
console.log('LIST', flat(await p.locator(PLIST).innerText()).slice(0, 600));
await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(500);
const sz = p.locator('[data-screen-label="Sezonlar"]');
const ar = sz.locator('button', { hasText: 'Arxiv:' });
for (let i = 0; i < await ar.count(); i++) { await ar.nth(i).click(); await p.waitForTimeout(250); }
console.log('SZ', flat(await sz.innerText()).slice(0, 2500));
console.log('SZBTN', JSON.stringify(await sz.locator('button', { hasText: /Mayaya bax|Yenidən aç/ }).evaluateAll(btnInfo)));
const mb = sz.locator('button', { hasText: 'Mayaya bax' });
if (await mb.count()) {
  await mb.first().click(); await p.waitForTimeout(1000);
  console.log('AFTER MAYA', flat(await p.locator('main, body').first().innerText()).slice(0, 400));
  await protoNav(p, W);
  if (!(await p.locator('[data-screen-label="Sezonlar"]').count())) { await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(500); }
  console.log('SZ AFTER', flat(await p.locator('[data-screen-label="Sezonlar"]').innerText()).slice(0, 1500));
}
await browser.close();
