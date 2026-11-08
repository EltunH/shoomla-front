// Gate FW-08 S8 (app): per demo role, the field-work route — is the «Davamiyyət tabeli» tab there (and enabled), is
// «Davamiyyət yaz» there. Usage: node scripts/parity/a3-fw/gate-att/s8-roles.mjs [width]
import { chromium, show } from './lib.mjs';
import { openApp } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  for (const who of ['sahib', 'menecer', 'operator', 'muhasib', 'aqronom', 'baxis']) {
    const p = await openApp(browser, width, `${who}@shoomla.az`, '/field-work');
    await p.waitForTimeout(2000);
    const tab = p.getByRole('button', { name: /Davamiyyət tabeli/ });
    const hasTab = (await tab.count()) > 0;
    const enabled = hasTab ? await tab.first().isEnabled() : null;
    if (hasTab && enabled) {
      await tab.first().click();
      await p.waitForTimeout(900);
    }
    const write = await p.getByRole('button', { name: /Davamiyyət yaz/ }).count();
    show(who, { url: new URL(p.url()).pathname, hasTab, enabled, writeButtons: write });
    await p.context().close();
  }
} finally {
  await browser.close();
}
