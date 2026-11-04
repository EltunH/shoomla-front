import { chromium, openProto } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';
const browser = await chromium.launch();
try {
  const p = await openProto(browser, 1280);
  console.log('BODY', (await p.locator('body').innerText()).slice(0, 1500));
  const click = await p.locator('[onclick], .agri-nav, [role=button]').evaluateAll(els => els.slice(0,40).map(e => e.tagName+':'+e.className+':'+e.innerText.slice(0,30)));
  console.log(JSON.stringify(click));
} finally { await browser.close(); }
