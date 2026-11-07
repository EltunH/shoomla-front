import { chromium, open, show } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-sz/gate-s1/lib.mjs';
const browser = await chromium.launch();
const p = await open(browser, 'app', 1280);
await p.getByRole('button', { name: /İdarə et/ }).first().click();
await p.waitForTimeout(600);
await p.locator('[data-season-sort-row]').filter({ hasText: 'Fuji' }).first().click();
await p.waitForTimeout(500);
await p.getByRole('button', { name: 'Yığım bitdi', exact: true }).click();
for (let i = 0; i < 8; i++) { await p.waitForTimeout(250); show('t'+i, await p.getByText(/^(Yadda saxlanıldı|Yığım pəncərəsi yeniləndi|Məhsuldarlıq ili yeniləndi)$/).allInnerTexts()); }
await browser.close();
