// Gate FW-19 round 2 (G-3): «Bütün bağlar» for a view role is the merged journal / sheet, not one orchard. Per login:
// the switcher label after the choice, journal row count and the orchard names in the rows for Quba Bağı, Şamaxı Bağı
// and «Bütün bağlar»; the ₼ in the journal; every attendance button (no «Davamiyyət yaz» / «Təsdiqlə»). Read-only.
// Usage: node scripts/parity/fw19-gate/r2-all-farms-merge.mjs <width> <email ...>
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2]);
const browser = await chromium.launch();
try {
  for (const email of process.argv.slice(3)) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const p = await context.newPage();
    await p.goto(APP_URL + '/field-work');
    await p.getByLabel('E-poçt').fill(email);
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(3000);
    console.log(`== ${email} ${width}`);
    const switcher = p.locator('button[aria-label^="Bağ seçimi:"]');
    for (const choice of ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']) {
      await switcher.click();
      await p.waitForTimeout(300);
      await p.getByRole('menuitemradio', { name: new RegExp('^' + choice) }).click();
      await p.waitForTimeout(2000);
      const label = await switcher.getAttribute('aria-label');
      const rows = await p.locator('main tbody tr, main li').evaluateAll((els) => els.filter((e) => e.querySelector('button[title], button')).map((e) => e.innerText.replace(/\s+/g, ' ')));
      const farms = { quba: rows.filter((r) => /Quba/.test(r)).length, samaxi: rows.filter((r) => /Şamaxı/.test(r)).length };
      const money = rows.filter((r) => /₼/.test(r)).length;
      const total = await p.locator('main').evaluate((m) => (m.innerText.match(/(\d+)\s+(qeyd|iş)\b/) || [''])[0]);
      console.log(`  ${choice}: label «${label}», rows ${rows.length}, rows naming Quba ${farms.quba} / Şamaxı ${farms.samaxi}, rows with ₼ ${money}, count text «${total}»`);
    }
    await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
    await p.waitForTimeout(2000);
    const buttons = (await p.locator('main button').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    console.log(`  A1 write buttons: ${JSON.stringify(buttons.filter((t) => /Davamiyyət yaz|Təsdiqlə|Redaktə|Saxla/.test(t)))} of ${buttons.length}`);
    console.log(`  A2 ₼ in tab: ${await p.locator('main').evaluate((m) => (m.innerText.match(/[\d ,]+₼/g) || []).length)}`);
    await context.close();
  }
} finally {
  await browser.close();
}
