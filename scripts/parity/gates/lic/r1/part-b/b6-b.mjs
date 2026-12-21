// LIC2 gate r1 part B, behaviour b6: an ACTIVE customer with no payment record on «Lisenziya» and «Müştərilər»
// (the seed has none: the list answer is patched in the page). Usage: node scripts/parity/gates/lic/r1/part-b/b6-b.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = 'http://localhost:5173';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r = {};
const browser = await chromium.launch();
try {
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    await context.addInitScript(() => {
      const orig = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (!/\/v1\/platform\/organizations\?/.test(url)) return orig(input, init);
        const res = await orig(input, init);
        const j = await res.json();
        const k = Array.isArray(j.items) ? 'items' : 'data';
        for (const o of j[k]) if (o.id === 'org-1') Object.assign(o.licence, { paidUntil: null, daysLeft: null });
        return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(APP + '/platform/login');
    await page.getByLabel('E-poçt').fill('admin@shoomla.az');
    await page.getByLabel('Şifrə').fill('demo1234');
    await page.getByRole('button', { name: /Daxil ol/ }).click();
    await wait(2000);
    await page.goto(APP + '/platform/licences');
    await wait(2500);
    r[`lic${w}`] = await page.locator('tbody tr').filter({ hasText: 'Şəfa' }).evaluate((tr) =>
      [...tr.children[3].querySelectorAll('div')].map((d) => `${d.textContent}:${getComputedStyle(d).color}`),
    );
    await page.goto(APP + '/platform/customers');
    await wait(2500);
    r[`cust${w}`] = await page.locator('tbody tr').filter({ hasText: 'Şəfa' }).innerText();
    await context.close();
  }
} catch (e) {
  r.error = String(e).slice(0, 400);
} finally {
  await browser.close();
  writeFileSync(new URL('./out/b6-b.json', import.meta.url), JSON.stringify(r, null, 2));
}
console.log(JSON.stringify(r, null, 1));
