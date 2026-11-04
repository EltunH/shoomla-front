// A3-sys live check (owner 2026-11-04): system seed data (units, the 7 system materials, system categories) is never
// edited or deleted, only deactivated. Lists the registry sections the app offers and every edit / delete control on
// the screens that show system rows. Needs the dev server on 5173 (`npm run dev`).
import { chromium, openApp } from './proto.mjs';

const EDIT_OR_DELETE = /redakt|düzəlt|\bsil\b|edit|delete|remove/i;
const SYSTEM_MATERIAL = 'Parsinka (stolba)';

async function controls(page) {
  return page
    .locator('main button, main a, main [role="button"]')
    .evaluateAll((nodes) =>
      nodes
        .map((n) => (n.getAttribute('aria-label') || n.textContent || '').trim())
        .filter(Boolean),
    );
}

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/customers');
  const registryLinks = await page
    .locator('nav a[href^="/registry/"]')
    .evaluateAll((nodes) => [...new Set(nodes.map((n) => n.getAttribute('href')))]);
  console.log('registry sections:', registryLinks.join(', '));

  for (const path of ['/materials', '/finance?tab=opex', '/finance?tab=capex', '/field-work']) {
    await page.goto(new URL(path, page.url()).href);
    await page.waitForLoadState('networkidle');
    const hits = (await controls(page)).filter((name) => EDIT_OR_DELETE.test(name));
    console.log(`${path}: edit/delete controls: ${hits.length ? hits.join(' | ') : 'none'}`);
  }

  await page.goto(new URL('/materials', page.url()).href);
  await page.waitForLoadState('networkidle');
  const row = page.getByRole('button', { name: SYSTEM_MATERIAL }).first();
  if ((await row.count()) === 0) {
    console.log(`${SYSTEM_MATERIAL}: not listed on /materials`);
  } else {
    await row.click();
    await page.waitForLoadState('networkidle');
    const hits = (await controls(page)).filter((name) => EDIT_OR_DELETE.test(name));
    const dialog = await page.locator('[role="dialog"]').count();
    console.log(
      `${SYSTEM_MATERIAL} clicked: dialogs ${dialog}, edit/delete controls: ${hits.length ? hits.join(' | ') : 'none'}`,
    );
  }
} finally {
  await browser.close();
}
