// Smoke check of the parity helpers: the prototype opens logged in (with the owner's data when SHOOMLA_OWNER_DATA is
// set) and the app opens logged in. Prints the first lines of each page.
import { chromium, openApp, openProto } from './proto.mjs';

const browser = await chromium.launch();
try {
  const proto = await openProto(browser);
  console.log(
    'prototype:',
    (await proto.locator('main').innerText()).split('\n').slice(0, 6).join(' | '),
  );
  const app = await openApp(browser);
  console.log('app:', (await app.locator('main').innerText()).split('\n').slice(0, 6).join(' | '));
} finally {
  await browser.close();
}
