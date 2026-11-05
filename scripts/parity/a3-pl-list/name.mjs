// A3-PL list slice: heights of the name line and the variety line of the first row on both sides.
import { chromium, openApp, openProto, protoNav, PLIST } from '../a3-pl/gate/h.mjs';

const browser = await chromium.launch();
try {
  for (const side of ['proto', 'app']) {
    const page = side === 'proto' ? await openProto(browser) : await openApp(browser, '/plantings');
    if (side === 'proto') await protoNav(page, 1280);
    await page.waitForTimeout(800);
    const out = await page.evaluate((list) => {
      const row = document.querySelector(`${list} .agri-row`) ?? document.querySelector('main li');
      return [...row.children[0].children].map((el) => {
        const c = getComputedStyle(el);
        return [el.tagName, Math.round(el.getBoundingClientRect().height), c.fontSize, c.lineHeight, c.marginTop, c.display];
      });
    }, PLIST);
    console.log(side, JSON.stringify(out));
  }
} finally {
  await browser.close();
}
