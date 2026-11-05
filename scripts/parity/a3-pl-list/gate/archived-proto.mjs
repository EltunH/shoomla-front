// A3-PLL gate round 2: the prototype panel of the archived kvartal (owner data, QA-SEZON «Albalı · 1-ci kvartal»,
// userKvArchive u1792579655512): which actions it offers, and the loss dialog's move targets from another kvartal.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/a3-pl-list/gate/archived-proto.mjs
import { chromium, openProto, protoFarm, protoNav, PLIST, PPANEL } from '../../a3-pl/gate/h.mjs';

const browser = await chromium.launch();
try {
  const page = await openProto(browser, 1280);
  await protoNav(page, 1280);
  await protoFarm(page, 'QA-SEZON');
  const groups = await page.locator(`${PLIST} div[style*="letter-spacing"]`).allInnerTexts();
  console.log('groups', JSON.stringify(groups));
  // The row right after the «ALBALI» group title.
  const row = page.locator(`${PLIST} div[style*="letter-spacing"]`, { hasText: 'ALBALI' }).locator('xpath=following-sibling::*[1]');
  const rowAlt = page.locator(`${PLIST} .agri-row`).filter({ hasText: 'Şpanka' }).first();
  const target = (await row.count()) ? row : rowAlt;
  console.log('row', (await target.innerText()).replace(/\n+/g, ' | '));
  await target.click({ position: { x: 20, y: 10 } });
  await page.waitForTimeout(800);
  const panel = page.locator(PPANEL);
  console.log('panel', await panel.count(), (await panel.innerText()).replace(/\n+/g, ' | ').slice(0, 600));
  console.log('panel buttons', JSON.stringify((await panel.locator('button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean)));
  // Open the variety card to reach its actions.
  await panel.getByText('QA-S Şpanka', { exact: true }).first().click();
  await page.waitForTimeout(600);
  console.log('card open, buttons', JSON.stringify((await panel.locator('button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean)));
} catch (e) {
  console.log('ERROR', e.message.split('\n')[0]);
} finally {
  await browser.close();
}
