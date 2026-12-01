// Gate BG1b: smoke check of the lock, the app login and the prototype login.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1b/smoke.mjs
import { openApp, openProto } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const browser = await launchLocked();
try {
  const app = await openApp(browser, '/registry/staff');
  console.log('app url', app.url(), (await app.locator('h1').first().innerText().catch(() => '?')));
  const proto = await openProto(browser);
  console.log('proto title', await proto.title());
} finally {
  await browser.close();
}
