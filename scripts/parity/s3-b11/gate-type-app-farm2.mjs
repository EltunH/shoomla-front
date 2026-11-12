// Gate S3 B11e2a (round 1), app: the type form in a second farm (Şamaxı Bağı): the title, the duplicate against that
// farm's list only, the similar check against that farm's catalogue.
// Usage: node scripts/parity/s3-b11/gate-type-app-farm2.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/materials', width);
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(1200);
  show('types', await p.evaluate(() => [...document.querySelectorAll('main section li')].map((e) => e.innerText.replace(/\n+/g, ' · ')).slice(-4)));
  await p.getByRole('button', { name: 'Tara növü', exact: true }).click();
  const d = p.getByRole('dialog').last();
  await d.locator('select').waitFor();
  show('title', await d.locator('h2').innerText());
  for (const v of ['Köhnə səbət', 'Plastik yeşik', 'Bim', 'Anker qutusu']) {
    await d.locator('input[placeholder="məs. Bim (böyük yeşik)"]').fill(v);
    await p.waitForTimeout(800);
    show(`name «${v}»`, await d.evaluate((c) => [...c.querySelectorAll('p')].map((e) => e.innerText.slice(0, 45)).filter((t) => /artıq var|İnventar/.test(t))));
  }
} finally {
  await browser.close();
}
