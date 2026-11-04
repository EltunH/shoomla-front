import { chromium, openProto, openApp, protoNav, PLIST, PPANEL } from './h.mjs';
const browser = await chromium.launch();
const probe = (root, texts) => root.evaluate((r, texts) => {
  const out = {};
  for (const t of texts) {
    const el = [...r.querySelectorAll('*')].find(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() === t) || (e.children.length === 0 && e.innerText && e.innerText.trim() === t));
    if (!el) { out[t] = null; continue; }
    const c = getComputedStyle(el); const b = el.getBoundingClientRect();
    out[t] = [c.fontSize, c.fontWeight, c.color, c.backgroundColor, c.borderRadius, c.padding, Math.round(b.width), Math.round(b.height)];
  }
  return out;
}, texts);
const p = await openProto(browser, 1280);
await protoNav(p, 1280);
await p.locator(PLIST).locator('.agri-row', { hasText: '1-ci kvartal' }).first().click(); await p.waitForTimeout(600);
const pp = p.locator(PPANEL);
console.log('P', JSON.stringify(await probe(pp, ['3,88 ha · 5 925 ağac · 3 sort', 'məhsuldar', '− 280 itki', 'Pik məhsuldarlıq', 'Fuji', 'Mart 2019 · 840 · 60–75', '5 kq', 'Əkim tarixi', '15 Mart 2018'])));
console.log('P squares', JSON.stringify(await pp.locator('span').evaluateAll(els => els.filter(e => e.getBoundingClientRect().width === 10).slice(0, 2).map(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e).borderRadius]))));
console.log('P bar', JSON.stringify(await pp.evaluate(e => [...e.querySelectorAll('div')].filter(d => Math.round(d.getBoundingClientRect().height) === 7).map(d => [Math.round(d.getBoundingClientRect().width), Math.round(d.parentElement.getBoundingClientRect().width), getComputedStyle(d).backgroundColor]))));
await pp.getByText('Tarixçə', { exact: true }).click(); await p.waitForTimeout(400);
console.log('P hist', JSON.stringify(await probe(pp, ['tamamlandı', 'davam edir', '2024', '6 t', '8.1 t/ha', 'Gəlir', '— maya qeydi yoxdur'])));
const a = await openApp(browser, '/plantings?parcel=f1k1', 1280);
await a.waitForTimeout(900);
const ap = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
await ap.locator('li > button').first().click(); await a.waitForTimeout(300);
console.log('A', JSON.stringify(await probe(ap, ['3,88 ha · 5 710 ağac · 3 sort', 'məhsuldar', '− 150 itki', 'Pik məhsuldarlıq', 'Fuji', '15 Mart 2019 · 970 · 60–75', '600 kq', 'Əkim tarixi', '15 Mart 2018'])));
console.log('A squares', JSON.stringify(await ap.locator('span').evaluateAll(els => els.filter(e => e.getBoundingClientRect().width === 10).slice(0, 2).map(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e).borderRadius]))));
console.log('A bar', JSON.stringify(await ap.evaluate(e => [...e.querySelectorAll('div')].filter(d => Math.round(d.getBoundingClientRect().height) === 7).map(d => [Math.round(d.getBoundingClientRect().width), Math.round(d.parentElement.getBoundingClientRect().width), getComputedStyle(d).backgroundColor]))));
await ap.getByRole('button', { name: 'Tarixçə' }).click(); await a.waitForTimeout(800);
console.log('A hist', JSON.stringify(await probe(ap, ['tamamlandı', 'davam edir', '2024', '6 t', '2,0 t/ha', 'Gəlir', '— maya qeydi yoxdur'])));
await browser.close();
