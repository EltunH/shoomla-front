// Gate A3-SZ S1: who sees «Sezonu bağla» in «Sezonlar» (P:14476 szCan = Sahib). Prototype logins from P:7051 and the
// owner data's userSysUsers; app demo logins.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/roles.mjs [proto|app]
import { chromium, open, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const emails =
  side === 'app'
    ? ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni'].map((n) => `${n}@shoomla.az`)
    : ['sahib@agroshefa.az', 'aqronom@agroshefa.az', 'resad@agroshefa.az', 'qa-muhasib@qa.az', 'qa-baxis@qa.az'];
const browser = await chromium.launch();
try {
  for (const email of emails) {
    const p = await open(browser, side, 1280, { email, noNav: true });
    if (side === 'proto') {
      const nav = p.locator('.agri-nav', { hasText: 'Əkmələr & Mövsümlər' });
      const navs = await p.locator('.agri-nav').allInnerTexts();
      if (!(await nav.count())) { show(email, { ekmelerNav: false, navs: navs.map((t) => t.trim()) }); await p.context().close(); continue; }
      await nav.click();
      await p.waitForTimeout(800);
    }
    const manage = p.getByRole('button', { name: /İdarə et/ });
    const hasManage = await manage.count();
    if (hasManage) {
      await manage.first().click();
      await p.waitForTimeout(600);
    }
    const role = await p.evaluate(() => (document.body.innerText.match(/Sahib|Menecer|Mühasib|Aqronom|Operator \(briqadir\)|Operator|Baxış|QA-S Baxış/) ?? [''])[0]);
    show(email, { manage: hasManage, closeButtons: await p.getByRole('button', { name: /^Sezonu bağla$/ }).count(), firstRoleWord: role });
    await p.context().close();
  }
} finally {
  await browser.close();
}
