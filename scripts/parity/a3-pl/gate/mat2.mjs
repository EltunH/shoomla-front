import { chromium, openProto, openApp, flat, protoNav } from './h.mjs';
const browser = await chromium.launch();
async function run(page, sz, tag) {
  await sz.locator('button', { hasText: 'Kvartallar (' }).first().click(); await page.waitForTimeout(300);
  const inp = sz.locator('input[type=number]').first();
  const row = inp.locator('xpath=ancestor::div[1]');
  const step = async (v, label) => { await inp.fill(v); await inp.press('Tab'); await page.waitForTimeout(800); const t = flat(await page.locator('body').innerText()).match(/Məhsuldarlıq ili yeniləndi/g); console.log(tag, label, JSON.stringify([await inp.inputValue(), flat(await row.innerText()).slice(0, 90), t && t.length])); };
  await step('2027', 'set 2027');
  await step('', 'clear');
  await step('2027', 'set 2027 again');
  await step('1995', '1995');
  await step('2150', '2150');
  // typing per keystroke: does the prototype commit at "2" ?
  await inp.fill(''); await inp.pressSequentially('20', { delay: 50 }); await page.waitForTimeout(500);
  console.log(tag, 'typed 20 (no blur)', JSON.stringify([await inp.inputValue(), flat(await row.innerText()).slice(0, 90)]));
}
const p = await openProto(browser, 1280);
await protoNav(p, 1280);
await p.locator('button', { hasText: 'İdarə et' }).click(); await p.waitForTimeout(500);
await run(p, p.locator('[data-screen-label="Sezonlar"]'), 'P');
const a = await openApp(browser, '/plantings', 1280);
await a.waitForTimeout(800);
await a.locator('button', { hasText: 'İdarə et' }).click(); await a.waitForTimeout(900);
await run(a, a.locator('section[aria-label="Sezonlar"]'), 'A');
await browser.close();
