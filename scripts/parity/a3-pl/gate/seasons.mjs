import { chromium, openProto, openApp, flat, st, btnInfo, protoNav } from './h.mjs';
const W = Number(process.argv[2] || 1280);
const SIDE = process.argv[3] || 'both';
const browser = await chromium.launch();
async function maturity(page, sz, tag) {
  const inp = sz.locator('input[type=number]').first();
  const row = inp.locator('xpath=ancestor::div[1]');
  const read = async () => [await inp.inputValue(), flat(await row.innerText()).slice(0, 160)];
  console.log(tag, 'mat start', JSON.stringify(await read()));
  for (const v of ['', '0', '1800', '2030', '2026']) {
    await inp.fill(v); await page.waitForTimeout(150); await inp.press('Tab'); await page.waitForTimeout(700);
    const toasts = flat(await page.locator('body').innerText()).match(/Məhsuldarlıq ili yeniləndi|Yadda saxlanıldı/g);
    console.log(tag, 'mat ' + JSON.stringify(v), JSON.stringify(await read()), JSON.stringify(toasts));
  }
}
async function proto() {
  const p = await openProto(browser, W);
  await protoNav(p, W);
  console.log('P strip', JSON.stringify(await p.locator('button', { hasText: 'İdarə et' }).evaluateAll(btnInfo)));
  const cards = await p.locator('div[style*="flex:1 1 220px"], div').filter({ hasText: /→ açıq/ }).evaluateAll(els => els.filter(e => getComputedStyle(e).borderTopColor === 'rgb(187, 247, 208)' && getComputedStyle(e).backgroundColor === 'rgb(240, 253, 244)').map(e => { const r = e.getBoundingClientRect(); return [e.innerText.replace(/\n/g, ' | '), Math.round(r.width), Math.round(r.height)]; }));
  console.log('P cards', JSON.stringify(cards));
  await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(600);
  const sz = p.locator('[data-screen-label="Sezonlar"]');
  console.log('P SZ', flat(await sz.innerText()));
  console.log('P SZ btns', JSON.stringify(await sz.locator('button').evaluateAll(btnInfo)));
  const kv = sz.locator('button', { hasText: 'Kvartallar (' });
  for (let i = 0; i < await kv.count(); i++) { await kv.nth(i).click(); await p.waitForTimeout(250); }
  const ar = sz.locator('button', { hasText: 'Arxiv:' });
  for (let i = 0; i < await ar.count(); i++) { await ar.nth(i).click(); await p.waitForTimeout(250); }
  console.log('P SZ open', flat(await sz.innerText()));
  await maturity(p, sz, 'P');
  // Mayaya bax then back to the plantings view: totals line
  const mb = sz.locator('button', { hasText: 'Mayaya bax' });
  if (await mb.count()) {
    await mb.first().click(); await p.waitForTimeout(800);
    console.log('P after Mayaya bax', flat(await p.locator('body').innerText()).slice(0, 300));
    await protoNav(p, W);
    const strip = p.locator('button', { hasText: /İdarə et|Bağla/ });
    console.log('P strip label now', await strip.allInnerTexts());
    const sz2 = p.locator('[data-screen-label="Sezonlar"]');
    if (!(await sz2.count())) { await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(500); }
    console.log('P SZ after maya', flat(await p.locator('[data-screen-label="Sezonlar"]').innerText()).slice(0, 1500));
  }
}
async function app() {
  const a = await openApp(browser, '/plantings', W);
  await a.waitForTimeout(1000);
  console.log('A strip', JSON.stringify(await a.locator('button', { hasText: 'İdarə et' }).evaluateAll(btnInfo)));
  const cards = await a.locator('div').filter({ hasText: /→ açıq/ }).evaluateAll(els => els.filter(e => getComputedStyle(e).backgroundColor === 'rgb(240, 253, 244)' && e.className.includes('flex-[1_1_220px]')).map(e => { const r = e.getBoundingClientRect(); return [e.innerText.replace(/\n/g, ' | '), Math.round(r.width), Math.round(r.height), getComputedStyle(e).borderTopColor]; }));
  console.log('A cards', JSON.stringify(cards));
  await a.locator('button', { hasText: 'İdarə et' }).click(); await a.waitForTimeout(1000);
  const sz = a.locator('section[aria-label="Sezonlar"]');
  console.log('A SZ', flat(await sz.innerText()));
  console.log('A SZ btns', JSON.stringify(await sz.locator('button, a').evaluateAll(btnInfo)));
  const kv = sz.locator('button', { hasText: 'Kvartallar (' });
  for (let i = 0; i < await kv.count(); i++) { await kv.nth(i).click(); await a.waitForTimeout(250); }
  const ar = sz.locator('button', { hasText: 'Arxiv:' });
  for (let i = 0; i < await ar.count(); i++) { await ar.nth(i).click(); await a.waitForTimeout(250); }
  console.log('A SZ open', flat(await sz.innerText()));
  await maturity(a, sz, 'A');
}
if (SIDE !== 'app') { try { await proto(); } catch (e) { console.log('PROTO ERR', e.message.slice(0, 400)); } }
if (SIDE !== 'proto') { try { await app(); } catch (e) { console.log('APP ERR', e.message.slice(0, 400)); } }
await browser.close();
