// Gate D5 (round 1): the save as each app writer role (Sahib, Menecer) and the create button for the view roles.
// Usage: node scripts/parity/a3-pd/gate-d5/roles.mjs
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const browser = await chromium.launch();
try {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
    const p = await openPlantings(browser, 'app', 1280, email);
    const create = await p.getByRole('button', { name: 'Yeni əkmə' }).count();
    if (!create) { show(`R ${email}`, { createButton: 0, url: new URL(p.url()).pathname }); continue; }
    await openHeaderCreate(p, 'app');
    const d = drawerOf(p, 'app');
    await pick(p, 'app', 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
    await pick(p, 'app', 'sort axtar…', 'Gala');
    await d.getByPlaceholder('başlanğıc').first().fill('1');
    await d.getByPlaceholder('son').first().fill('2');
    await d.locator('[title^="Hər cərgədə ağac sayı"]').first().fill('5');
    await d.locator('input[type="date"]:not([title])').first().fill('2024-03-15');
    await p.waitForTimeout(1000);
    await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
    await p.waitForTimeout(1200);
    show(`R ${email}`, { createButton: create, drawerOpen: await p.getByRole('dialog').count(), url: new URL(p.url()).search, toast: await p.getByText('Yadda saxlanıldı').count() });
  }
} finally {
  await browser.close();
}
