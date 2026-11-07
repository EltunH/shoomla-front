// Gate A3-SZ S2 (round 1), app: who sees «Yenidən aç» on the archive row (prototype: szCan = Sahib, P:14419, P:14456).
// Usage: node scripts/parity/a3-sz/gate-s2/roles.mjs
import { chromium, open, show } from '../gate-s1/lib.mjs';

const browser = await chromium.launch();
try {
  for (const n of ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni']) {
    const p = await open(browser, 'app', 1280, { email: `${n}@shoomla.az` });
    const manage = p.getByRole('button', { name: /İdarə et/ });
    const hasManage = await manage.count();
    if (hasManage) {
      await manage.first().click();
      await p.waitForTimeout(600);
    }
    const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
    const hasArch = await arch.count();
    if (hasArch) {
      await arch.first().click();
      await p.waitForTimeout(400);
    }
    show(n, { url: new URL(p.url()).pathname, manage: hasManage, archive: hasArch, reopen: await p.getByRole('button', { name: /^Yenidən aç$/ }).count() });
    await p.context().close();
  }
} finally {
  await browser.close();
}
