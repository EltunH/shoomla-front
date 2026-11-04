import { chromium, openProto } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';
const browser = await chromium.launch();
const p = await openProto(browser, 390);
console.log(JSON.stringify(await p.locator('button, [onclick]').evaluateAll(els => els.filter(e => e.offsetParent).map(e => [e.tagName, e.innerText.trim().slice(0, 30), e.title, e.getAttribute('aria-label'), e.innerHTML.slice(0, 80)]))));
await browser.close();
