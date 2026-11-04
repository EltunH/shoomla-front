import { chromium, openProto, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';
const browser = await chromium.launch();
try {
  const p = await openProto(browser, 1280);
  const navs = await p.locator('nav button, nav a, aside button').allInnerTexts();
  console.log('NAV', JSON.stringify(navs));
  const sel = await p.locator('select').evaluateAll(els => els.map(e => [...e.options].map(o => o.text).join('|')));
  console.log('SELECTS', JSON.stringify(sel));
  const app = await openApp(browser, '/plantings', 1280);
  console.log('APP', (await app.locator('main').innerText()).slice(0, 800));
  const header = await app.locator('header').innerText();
  console.log('APPHEADER', header);
} finally { await browser.close(); }
