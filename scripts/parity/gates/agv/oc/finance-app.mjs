// Usage: node scripts/parity/gates/agv/oc/finance-app.mjs [width] - Gəlir head + note (OC-2*), salary sub-line (OC-1).
import { box, openApp, save, withBrowser } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const log = [];
await withBrowser(async (browser) => {
  const page = await openApp(browser, '/finance', width, height);
  await page.waitForTimeout(1500);
  log.push({ url: page.url() });
  const head = page.getByRole('heading', { name: 'Satış xülasəsi' });
  await head.waitFor({ timeout: 10000 }).catch(() => log.push('no head'));
  const card = page.locator('section', { has: head });
  log.push({ card: await card.innerText().catch((e) => String(e)) });
  const note = card.locator('p').first();
  log.push({ note: await box(note).catch((e) => String(e)) });
  log.push({ figures: await card.locator('div.tnum, .tnum').allInnerTexts().catch(() => []) });
  // the farm picker: list the comboboxes / buttons of the top bar
  const buttons = await page.getByRole('button').allInnerTexts();
  log.push({ buttons: buttons.filter(Boolean).slice(0, 60) });
  const combos = await page.getByRole('combobox').count();
  log.push({ combos });
  await page.screenshot({ path: new URL(`./out/finance-${width}.png`, import.meta.url).pathname.slice(1), fullPage: false });
  await page.context().close();
});
save(`finance-app-${width}.json`, log);
console.log(JSON.stringify(log, null, 1).slice(0, 6000));
