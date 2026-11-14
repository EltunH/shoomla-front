// Gate FW-19 group: «Bütün bağlar» on «Sahə işləri» for a view role with two orchards (sezonbaxis@ Viewer): the
// journal row controls and the attendance tab (today card, write buttons, sheet sections, ₼). Read-only.
// Usage: node scripts/parity/fw19-gate/fw-all-farms.mjs <width> <email ...>
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2]);
const browser = await chromium.launch();
try {
  for (const email of process.argv.slice(3)) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const p = await context.newPage();
    const failed = [];
    p.on('response', (r) => {
      if (r.url().includes('/v1/') && r.status() >= 400 && !r.url().includes('/auth/refresh')) failed.push(`${r.status()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`);
    });
    await p.goto(APP_URL + '/field-work');
    await p.getByLabel('E-poçt').fill(email);
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(3000);
    const switcher = p.locator('button[aria-label^="Bağ seçimi:"]');
    console.log(`== ${email} ${width}`);
    if (!(await switcher.count())) {
      console.log('  no farm switcher');
      await context.close();
      continue;
    }
    await switcher.click();
    await p.waitForTimeout(300);
    const all = p.getByRole('menuitemradio', { name: /^Bütün bağlar/ });
    console.log(`  S1 «Bütün bağlar» item: ${await all.count()}`);
    if (await all.count()) {
      await all.click();
      await p.waitForTimeout(2000);
      const rows = await p.locator('main tbody tr').evaluateAll((els) =>
        [...new Set(els.filter((e) => e.querySelector('button')).map((e) => [...e.querySelectorAll('button')].map((b) => (b.innerText.trim() || b.title).slice(0, 12)).join(',')))],
      );
      console.log(`  J1 row control sets: ${JSON.stringify(rows)}`);
      console.log(`  J2 head: ${JSON.stringify(await p.locator('main button').filter({ hasText: /^(İmport|İxrac|Yeni iş qeydi)$/ }).allInnerTexts())}`);
      await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
      await p.waitForTimeout(2000);
      console.log(`  A1 buttons: ${JSON.stringify((await p.locator('main button').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').slice(0, 30)).slice(0, 14))}`);
      console.log(`  A2 sections: ${JSON.stringify((await p.locator('main section').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').slice(0, 160)))}`);
      console.log(`  A3 today: ${JSON.stringify((await p.locator('main p').allInnerTexts()).filter((t) => /^Bu gün/.test(t)))}`);
    }
    console.log(`  F1 failed: ${JSON.stringify(failed)}`);
    await context.close();
  }
} finally {
  await browser.close();
}
