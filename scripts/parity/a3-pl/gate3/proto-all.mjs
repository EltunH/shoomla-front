import { chromium, openProto, protoNav, PLIST } from '../gate/h.mjs';
const browser = await chromium.launch();
for (const w of [1280, 390]) {
  const p = await openProto(browser, w);
  await protoNav(p, w);
  await p.locator('button', { hasText: 'Quba Bağı' }).first().click(); await p.waitForTimeout(500);
  await p.getByText('Bütün bağlar', { exact: true }).last().click(); await p.waitForTimeout(1000);
  const groups = await p.locator(PLIST).locator('div[style*="letter-spacing"]').allInnerTexts();
  console.log(w, 'groups', JSON.stringify(groups));
  const search = p.locator(PLIST).locator('input').first();
  await search.fill('zzzz'); await p.waitForTimeout(600);
  console.log(w, 'search zzzz', JSON.stringify((await p.locator(PLIST).innerText()).replace(/\n+/g, ' | ')));
  await p.context().close();
}
await browser.close();
