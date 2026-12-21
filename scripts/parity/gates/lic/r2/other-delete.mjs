// LIC2 gate round 2, A-4 side check: a registry party delete confirm (default frame, `grows`) after the ConfirmDialog
// change. Usage: node scripts/parity/gates/lic/r2/other-delete.mjs   -> out/other-delete.json
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r = {};
const browser = await chromium.launch();
for (const [w, h] of [[1280, 900], [390, 844]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  page.setDefaultTimeout(8000);
  try {
    await page.goto(APP + '/login');
    await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await wait(2500);
    await page.goto(APP + '/registry/customers');
    await wait(2500);
    const row = page.locator('tbody tr, main li, main [role=row]').filter({ hasText: 'Aaf Meyvə' }).first();
    await row.getByText('Aaf Meyvə MMC').first().click();
    await wait(800);
    r[w] = { detail: await page.locator('[role=dialog]').last().innerText().then((t) => t.replace(/\s+/g, ' ').slice(0, 200)) };
    await page.locator('[role=dialog]').last().getByRole('button', { name: /^Sil/ }).click();
    await wait(1500);
    r[w].confirm = await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].at(-1);
      const bx = (el) => { const b = el.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.width)}x${Math.round(b.height)}`; };
      return { card: bx(d), title: d.querySelector('h2')?.textContent, buttons: [...d.querySelectorAll('button')].map((b) => `${b.textContent.trim()} ${bx(b)} dis=${b.disabled}`), tile: !!d.querySelector('span.rounded-input svg') };
    });
    await page.keyboard.press('Escape');
    await wait(500);
    r[w].afterEsc = await page.locator('[role=dialog],[role=alertdialog]').count();
  } catch (e) {
    r[`${w}err`] = String(e).slice(0, 300);
  }
  await page.context().close();
}
await browser.close();
writeFileSync(new URL('./out/other-delete.json', import.meta.url), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 2));
