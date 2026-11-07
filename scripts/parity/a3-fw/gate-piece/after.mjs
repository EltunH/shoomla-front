// Gate FW-04: distance from the piece block's last line (box, or the finance line) to the plan / fact boxes below it.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-piece/after.mjs proto|app [width]
import { show } from './measure.mjs';
const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const { chromium } = await import('@playwright/test');
const browser = await chromium.launch();
const gap = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const head = [...document.querySelectorAll('*')].find((e) => vis(e) && e.children.length === 0 && e.innerText?.trim() === 'İŞƏ GÖRƏ ÖDƏNİŞ');
    const box = head.nextElementSibling;
    const plan = [...document.querySelectorAll('*')].find((e) => vis(e) && e.children.length === 0 && e.innerText?.trim() === 'Səhər: plan');
    const planBox = plan.parentElement.getBoundingClientRect();
    const fin = box.nextElementSibling;
    return { boxBottom: Math.round(box.getBoundingClientRect().bottom), finBottom: fin && vis(fin) ? Math.round(fin.getBoundingClientRect().bottom) : null, planTop: Math.round(planBox.top) };
  });
try {
  if (side === 'proto') {
    const { openProto } = await import('../../a3-sz/gate-s1/lib.mjs');
    const { protoNav } = await import('../../a3-pl/gate/h.mjs');
    const p = await openProto(browser, width, { noNav: true });
    await protoNav(p, width, 'Sahə işləri');
    await p.locator('tr', { hasText: 'Sİ-074' }).first().click();
    await p.waitForTimeout(600);
    show('proto Sİ-074', await gap(p));
  } else {
    const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
    await p.goto('http://localhost:5173/field-work');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1200);
    const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
    if (await clear.count()) await clear.first().click();
    await p.waitForTimeout(600);
    await p.getByText('Sİ-015', { exact: true }).first().click();
    await p.waitForTimeout(600);
    show('app Sİ-015', await gap(p));
  }
} finally {
  await browser.close();
}
