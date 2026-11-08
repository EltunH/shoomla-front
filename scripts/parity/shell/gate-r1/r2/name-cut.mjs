// Gate R1 round 2: the Ad cell cut (G-12) and the name sort on the cut text. Three customers are added in this order:
// «B×44 cdefg» (50, a space at 45), «Q×45b», «Q×45a» (the same first 45 characters). Reads the table names, their
// titles, «AD ↑», and the 390 card names. Prototype: added to the owner data copy (`userRegParties`, farm f1);
// app: the Registry form (in-page MSW db only).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-r1/r2/name-cut.mjs <proto|app>
import { chromium, openFin, show } from '../../../fin-a/lib.mjs';
import { openApp } from '../../../a3-sz/gate-s1/lib.mjs';

const side = process.argv[2] ?? 'app';
const NAMES = [`${'B'.repeat(44)} cdefg`, `${'Q'.repeat(45)}b`, `${'Q'.repeat(45)}a`];
const browser = await chromium.launch();
const rows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main table tbody tr')].filter((r) => r.offsetParent).map((r) => {
    const c = r.cells[0];
    const t = c.querySelector('[title]')?.getAttribute('title') ?? c.getAttribute('title');
    return `${c.innerText.trim()}${t ? ` [title ${t.length} ends «${t.slice(-1)}»]` : ''}`;
  }));
try {
  let p;
  if (side === 'proto') {
    p = await openFin(browser, 1280, { farm: 'Quba Bağı', mutate: (u) => { for (const name of NAMES) u.userRegParties.push({ tip: 'Müştəri', name, farm: 'f1' }); } });
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
    await p.waitForTimeout(800);
  } else {
    p = await openApp(browser, 1280, 'sahib@shoomla.az', '/registry/customers');
    await p.locator('main table tbody tr').first().waitFor({ timeout: 15000 });
    for (const name of NAMES) {
      await p.getByRole('button', { name: 'Yeni müştəri' }).first().click();
      await p.waitForTimeout(400);
      await p.locator('[role="dialog"]').getByLabel(/^Ad/).first().fill(name);
      await p.locator('[role="dialog"]').getByRole('button', { name: 'Əlavə et', exact: true }).click();
      await p.waitForTimeout(900);
    }
  }
  show(`${side} off`, await rows(p));
  await p.locator('main table:visible thead th').first().click({ position: { x: 4, y: 4 } });
  await p.waitForTimeout(300);
  show(`${side} AD ↑`, await rows(p));
  await p.setViewportSize({ width: 390, height: 900 });
  await p.waitForTimeout(800);
  show(`${side} 390 text`, (await p.locator('main').innerText()).split('\n').filter((l) => /^(B{20}|Q{20})/.test(l)));
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
