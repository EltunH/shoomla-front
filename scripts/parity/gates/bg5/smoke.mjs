// Gate BG5 smoke: the lock, the app Anbar tab as sahib@ and the prototype Materiallar with the owner's data.
// Usage: node scripts/parity/gates/bg5/smoke.mjs > <scratchpad>/smoke.txt
import { flush, open, openProto, overflow, protoNav, show, wait } from './lib.mjs';
import { launch } from './lock.mjs';

const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/materials' });
  await wait(page, 800);
  show('app url', page.url());
  show('app main', (await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 700));
  show('app overflow', String(await overflow(page)));
  flush('app', log);
  const proto = await openProto(browser, 1280);
  await protoNav(proto, 1280, 'Materiallar');
  await wait(proto, 900);
  show('proto main', (await proto.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 900));
} finally {
  await browser.close();
}
