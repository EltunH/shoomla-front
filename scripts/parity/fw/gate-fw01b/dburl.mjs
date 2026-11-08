// Gate FW-01b helper: which URL the running app loaded the MSW db module from (so a probe can reach the same instance).
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/field-work');
  show('mock modules', await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /mocks\/(db|browser|attendance)/.test(n))));
} finally { await browser.close(); }
