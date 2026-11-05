// A3-PL list slice: edge set on both sides (PARITY_GATE point 5): Escape in the search, hover on the selected row,
// double click on a row, double click on «+ Əkmə». Usage: node scripts/parity/a3-pl-list/edges.mjs [proto|app]
import { chromium, openApp, openProto, protoFarm, protoNav, PLIST, PPANEL } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
try {
  const open = async () => {
    if (side === 'app') return openApp(browser, '/plantings');
    const p = await openProto(browser);
    await protoNav(p, 1280);
    return p;
  };
  const panelOpen = (page) =>
    side === 'proto'
      ? page.locator(PPANEL).count()
      : page.locator('main section[aria-label*="·"]').count();
  const rowName = (page) =>
    side === 'proto'
      ? page.locator(`${PLIST} .agri-row`).first()
      : page.locator('main li').first().getByRole('button').first();

  let page = await open();
  const box = page.getByPlaceholder('Axtar: kvartal, sort…');
  await box.fill('fuji');
  await box.press('Escape');
  console.log('Escape in search -> value', JSON.stringify(await box.inputValue()));

  await rowName(page).click();
  await page.waitForTimeout(400);
  const row = side === 'proto' ? page.locator(`${PLIST} .agri-row`).first() : page.locator('main li').first();
  await page.mouse.move(0, 0);
  const bgOut = await row.evaluate((e) => getComputedStyle(e).backgroundColor);
  await row.hover({ position: { x: 5, y: 5 } });
  await page.waitForTimeout(200);
  const bgIn = await row.evaluate((e) => getComputedStyle(e).backgroundColor);
  console.log('selected row bg', bgOut, '-> hover', bgIn);

  await page.context().close();
  page = await open();
  await rowName(page).dblclick();
  await page.waitForTimeout(500);
  console.log('double click row -> panel open', await panelOpen(page));

  await page.context().close();
  page = await open();
  if (side === 'proto') await protoFarm(page, 'QA-SEZON');
  else {
    await page.context().close();
    page = await openApp(browser, '/plantings');
    await page.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await page.getByText('Şamaxı Bağı', { exact: true }).last().click();
    await page.waitForTimeout(800);
  }
  await page.getByRole('button', { name: '+ Əkmə', exact: true }).first().dblclick();
  await page.waitForTimeout(600);
  console.log(
    'double click «+ Əkmə» -> dialogs',
    await page.getByText('Ağaclar anbarda «sahədə işlək» kimi görünür', { exact: false }).count(),
    'panel open',
    await panelOpen(page),
  );
} finally {
  await browser.close();
}
