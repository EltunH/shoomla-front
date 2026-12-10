// Field-work money under «Bütün bağlar» vs one farm, for the Sahib and the Muhasib (role with money), as the yardstick
// for the Aqronom-with-a-user-row reading (e-readers: 21 ₼ on f1, 0 under «Bütün bağlar»).
import { chromium, newPage, save, signIn } from './lib.mjs';

const R = {};
const browser = await chromium.launch();
try {
  for (const mail of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az']) {
    for (const selection of ['f1', 'all']) {
      const { context, page } = await newPage(browser, 1280, 900, selection);
      await signIn(page, mail, '/field-work');
      await page.waitForTimeout(1500);
      const text = await page.locator('body').innerText();
      R[`${mail}:${selection}`] = { url: page.url(), manat: (text.match(/₼/g) || []).length };
      await context.close();
    }
  }
} finally {
  save('f-fieldwork-all.json', R);
  await browser.close();
}
