// Gate S3 B11b: the B11a type row buttons next to the new «harada nə qədər» row click (app, MSW mock).
// Usage: node scripts/parity/s3-b11/gate-balance-app-rowbtns.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
await p.waitForTimeout(1200);
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(1500);
const types = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
const row = types.locator('li').first();
for (const name of ['Redaktə', 'Sil']) {
  const b = row.locator(`button[title^="${name}"]`);
  if (await b.count()) { await b.locator('..').click({ force: true }); await p.waitForTimeout(400); show(`click ${name} wrapper → dialogs`, await p.getByRole('dialog').count()); }
  else show(`no ${name} button`, await row.locator('button').evaluateAll((a) => a.map((x) => x.title || x.innerText)));
}
await row.getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).click();
await p.waitForTimeout(800);
show('click toggle → dialogs', await p.getByRole('dialog').count());
await row.getByRole('button', { name: /^(Aktiv|Deaktiv)$/ }).click();
await p.waitForTimeout(800);
// A click on the count cell (not a button) opens the places modal.
const box = await row.boundingBox();
await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await p.waitForTimeout(500);
show('click count cell → dialog title', await p.getByRole('dialog').locator('h2').first().innerText().catch(() => null));
await browser.close();
