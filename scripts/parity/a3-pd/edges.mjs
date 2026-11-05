// A3-PD slice 1 edge set (PARITY_GATE point 5): double click on the header create, a writer role and a view role,
// «Bütün bağlar». App side; the prototype side runs the double click (roles and «Bütün bağlar» are owner answers
// OQ-25 a / OQ-2 c, checked in the app only).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/edges.mjs [proto|app]
import { chromium, openPlantings, protoFarm, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const headerButton = (p) =>
  side === 'app'
    ? p.getByRole('button', { name: 'Yeni əkmə' })
    : p.locator('button.agri-btn').filter({ hasText: /əkmə/i });
try {
  let p = await openPlantings(browser, side);
  await headerButton(p).first().dblclick();
  await p.waitForTimeout(700);
  show(
    'double click header -> drawers',
    side === 'app' ? await p.getByRole('dialog').count() : await p.locator('.agri-drawer-body').count(),
  );
  await p.context().close();
  if (side === 'proto') {
    p = await openPlantings(browser, side);
    await protoFarm(p, 'Bütün bağlar');
    show('Bütün bağlar header button', await headerButton(p).count());
  } else {
    for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
      p = await openPlantings(browser, side, 1280, email);
      show(`${email} header button`, await headerButton(p).count());
      await p.context().close();
    }
    p = await openPlantings(browser, side);
    await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await p.waitForTimeout(800);
    show('Bütün bağlar header button', await headerButton(p).count());
  }
} finally {
  await browser.close();
}
