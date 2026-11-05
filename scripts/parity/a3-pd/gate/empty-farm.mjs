// A3-PD D1 gate round 1: the drawer on an orchard with no kvartal. Prototype: «Bağ» -> «Test» inside the drawer (owner
// data); app: yeni@ (owner of the empty «Test Bağı») opens the header entry.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate/empty-farm.mjs [proto|app]
import { chromium, drawerOf, drawerState, openHeaderCreate, openPlantings, pickerOpen, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const brief = (s) => ({ farm: s.fields['Bağ'], kv: s.fields.Kvartal?.value, sec: s.fields['Hara əkilib']?.value, pr: s.fields['Məhsul']?.value, so: s.fields.Sort?.value, custom: s.custom?.value });
try {
  const p = await openPlantings(browser, side, 1280, side === 'app' ? 'yeni@shoomla.az' : undefined);
  const btn = side === 'app' ? p.getByRole('button', { name: 'Yeni əkmə' }) : p.locator('button.agri-btn').filter({ hasText: /əkmə/i });
  show('header button', await btn.count());
  if (await btn.count()) {
    await openHeaderCreate(p, side);
    if (side === 'proto') {
      await drawerOf(p, side).locator('select').first().selectOption({ label: 'Test' });
      await p.waitForTimeout(500);
    }
    show('state', brief(await drawerState(p, side)));
    show('kvartal list', await pickerOpen(p, side, 'kvartal axtar…'));
    await p.keyboard.press('Escape');
    show('product list', await pickerOpen(p, side, 'məhsul axtar…'));
  } else {
    show('page text', (await p.locator('main').innerText()).slice(0, 300));
  }
} finally {
  await browser.close();
}
