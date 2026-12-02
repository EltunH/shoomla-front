// Group BF step BF0, third pass: the alert count of each farm of the Sahib (looking for an empty list) through the
// header farm menu. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/bf/bf0c-alerts-farms.mjs
import { chromium, LOGINS, openAs, show, wait, step } from '../s3-au/au-lib.mjs';

const browser = await chromium.launch();
const state = (p) => p.evaluate(() => {
  const main = document.querySelector('main') ?? document.body;
  const spans = [...main.querySelectorAll('span')].map((s) => s.innerText.trim());
  const chips = [...main.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /· \d+$/.test(t));
  const empty = [...main.querySelectorAll('div')].find((d) => /^Aktiv xəbərdarlıq yoxdur|^Bu kateqoriyada/.test(d.innerText.trim()) && d.children.length === 2);
  return { head: spans.find((s) => /aktiv siqnal$/.test(s)) ?? null, empty: empty ? { text: empty.innerText.trim(), bg: getComputedStyle(empty).backgroundColor, border: getComputedStyle(empty).borderColor } : null, chips };
});

try {
  const p = await openAs(browser, 1280, LOGINS.sahib);
  await p.locator('header button[title="Xəbərdarlıqlar"]').click(); await wait(p, 900);
  for (const f of ['Şamaxı Bağı', 'Test', 'QA-Bağ', 'qa-bağ', 'QA-SEZON', 'QA-SEZON-2']) {
    await step(`F ${f}`, async () => {
      await p.locator('header button').nth(1).click(); await wait(p, 400);
      await p.locator("header div.agri-row").filter({ hasText: f }).first().click({ timeout: 5000 }); await wait(p, 900);
      const bellBadge = await p.evaluate(() => { const b = document.querySelector('header button[title="Xəbərdarlıqlar"]'); const s = b && [...b.querySelectorAll('span')].find((x) => x.offsetParent); return s ? s.innerText : null; });
      show(`F ${f}`, { farm: await p.locator('header button').nth(1).innerText(), badge: bellBadge, ...(await state(p)) });
    });
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
