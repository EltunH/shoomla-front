// Gate land-b16-b17 round 2, G-9: the en / az plural forms of the empty-row banner, live (count 4 / 14) and through
// i18next with the locale files (count 1, unreachable in the seed). Usage: node scripts/parity/land-b16-b17-gate/r2-en.mjs
import { readFileSync } from 'node:fs';
import i18next from 'i18next';
import { chromium, openApp } from '../proto.mjs';

const load = (l) => JSON.parse(readFileSync(new URL(`../../../src/shared/i18n/locales/${l}.json`, import.meta.url), 'utf8'));
for (const lng of ['en', 'az']) {
  const i = i18next.createInstance();
  await i.init({ lng, resources: { [lng]: { translation: load(lng) } } });
  console.log(lng, [1, 4, 14].map((count) => `${i.t('land.rows.emptyRows', { count })} / ${i.t('land.rows.emptyRowsText', { count })}`).join(' || '));
}
const browser = await chromium.launch();
for (const [email, path] of [['sezon@shoomla.az', '/orchards/f4k1'], ['sezonbaxis@shoomla.az', '/orchards/f4k3']]) {
  const p = await openApp(browser, path, 1280, 900, email);
  await p.getByTestId('row-line').first().waitFor();
  await p.locator('header button', { hasText: /^EN$/ }).first().click();
  await p.waitForTimeout(1200);
  console.log('live', email, path, await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.children.length <= 1 && /without a variety|sortsuz/.test(e.innerText || '')).map((e) => e.innerText.trim()).slice(0, 3)));
  await p.context().close();
}
await browser.close();
