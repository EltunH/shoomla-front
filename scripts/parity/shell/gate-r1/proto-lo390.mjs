// Gate R1: prototype landowner pseudo-tab at 390 (reached through the drawer sub-nav; the phone select has no such
// option) - cards; then a 50-character note with a space at index 44 on a customer, to see the 45 cut + trim.
// Usage: node scripts/parity/shell/gate-r1/proto-lo390.mjs
import { chromium, openProto } from '../../a3-pl/gate/h.mjs';
const browser = await chromium.launch();
const p = await openProto(browser, 390);
const cards = () => p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /border-radius: 12px/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer' && d.style.flexDirection === 'column').map((d) => { const bal = d.querySelector('span.tnum'); return { text: d.innerText.split('\n'), bal: bal ? `«${bal.innerText}» ${getComputedStyle(bal).color}` : null }; }));
await p.locator('button:visible').first().click(); await p.waitForTimeout(500);
await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(800);
console.log('subs', JSON.stringify(await p.locator('aside').innerText().then((t) => t.split('\n').slice(0, 30))));
await p.locator('aside div', { hasText: /^Torpaq sahibləri$/ }).last().click(); await p.waitForTimeout(700);
console.log('title', JSON.stringify((await p.locator('main').innerText()).split('\n').slice(0, 3)));
console.log('LO cards', JSON.stringify(await cards()));
await browser.close();
