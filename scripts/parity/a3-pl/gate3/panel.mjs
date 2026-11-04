import { chromium, app, go } from './lib.mjs';
const browser = await chromium.launch();
const box = (loc, props = []) => loc.evaluate((e, props) => {
  const c = getComputedStyle(e); const r = e.getBoundingClientRect();
  const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  for (const p of props) o[p] = c[p]; return o;
}, props);
const panelOf = (page) => page.locator('section[aria-label*="kvartal"]').filter({ has: page.getByRole('button', { name: 'Sortlar' }) }).first();

// ---- Sahib 1280
{
  const page = await app(browser, { path: '/plantings?parcel=f1k1' });
  await go(page, '/plantings?parcel=f1k1');
  const panel = panelOf(page);
  console.log('G-1 border 1280', JSON.stringify(await box(panel, ['borderTopColor'])));
  const hist = panel.getByRole('button', { name: 'Tarixçə' });
  const before = await box(hist, ['backgroundColor']);
  await hist.hover(); await page.waitForTimeout(300);
  console.log('G-10 inactive pill hover', before.backgroundColor, '->', (await box(hist, ['backgroundColor'])).backgroundColor);
  const add = panel.getByRole('button', { name: /Əkmə bu kvartala/ });
  const b2 = await box(add, ['backgroundColor']); await add.hover(); await page.waitForTimeout(300);
  console.log('G-10 add hover', b2.backgroundColor, '->', (await box(add, ['backgroundColor'])).backgroundColor, JSON.stringify(b2));
  // G-5 card stays open
  const rows = panel.locator('ul > li > button[aria-expanded]');
  console.log('rows', JSON.stringify(await rows.allInnerTexts()));
  await rows.first().click(); await page.waitForTimeout(300);
  await hist.click(); await page.waitForTimeout(500);
  await panel.getByRole('button', { name: 'Sortlar' }).click(); await page.waitForTimeout(400);
  console.log('G-5 after Tarixçə>Sortlar', await panelOf(page).locator('ul > li > button[aria-expanded]').first().getAttribute('aria-expanded'));
  await page.getByRole('button', { name: 'Bağla' }).first().click(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: '1-ci kvartal' }).first().click(); await page.waitForTimeout(600);
  console.log('G-5 after close/reopen', await panelOf(page).locator('ul > li > button[aria-expanded]').first().getAttribute('aria-expanded'), page.url());
  await page.getByRole('button', { name: '2-ci kvartal' }).first().click(); await page.waitForTimeout(600);
  await page.getByRole('button', { name: '1-ci kvartal' }).first().click(); await page.waitForTimeout(600);
  console.log('G-5 after f1k2 and back', await panelOf(page).locator('ul > li > button[aria-expanded]').first().getAttribute('aria-expanded'));

  // Loss dialog hover (G-4), Escape / outside (G-1)
  const p2 = panelOf(page);
  const lossBtn = p2.getByRole('button', { name: 'İtki / köçür' }).first();
  await lossBtn.click(); await page.waitForTimeout(600);
  const dlg = page.getByRole('dialog');
  const save = dlg.getByRole('button', { name: 'İtkini qeyd et' });
  const s0 = await box(save, ['backgroundColor', 'cursor']);
  await save.hover({ force: true }); await page.waitForTimeout(300);
  const s1 = await box(save, ['backgroundColor']);
  console.log('G-4 disabled save', s0.backgroundColor, s0.cursor, 'hover', s1.backgroundColor, 'dialog', JSON.stringify(await box(dlg)));
  await dlg.getByPlaceholder('məs. 12').fill('3'); await page.waitForTimeout(500);
  await page.mouse.move(5, 5); await page.waitForTimeout(200);
  const v0 = await box(save, ['backgroundColor', 'cursor']);
  await save.hover(); await page.waitForTimeout(300);
  const v1 = await box(save, ['backgroundColor']);
  console.log('G-4 valid save', v0.backgroundColor, v0.cursor, 'hover', v1.backgroundColor, 'disabled', await save.isDisabled());
  console.log('save class', await save.getAttribute('class'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  console.log('Escape -> dialogs', await page.getByRole('dialog').count());
  await lossBtn.click(); await page.waitForTimeout(600);
  await page.mouse.click(20, 20); await page.waitForTimeout(400);
  console.log('outside -> dialogs', await page.getByRole('dialog').count());
  await page.context().close();
}

// ---- 390: panel border, loss dialog grids
{
  const page = await app(browser, { path: '/plantings?parcel=f1k1', width: 390 });
  await go(page, '/plantings?parcel=f1k1');
  const panel = panelOf(page);
  console.log('390 panel', JSON.stringify(await box(panel, ['borderTopColor'])));
  await panel.locator('ul > li > button[aria-expanded]').first().click(); await page.waitForTimeout(300);
  await panel.getByRole('button', { name: 'İtki / köçür' }).first().click(); await page.waitForTimeout(600);
  const dlg = page.getByRole('dialog');
  console.log('390 dialog', JSON.stringify(await box(dlg)));
  console.log('390 qty', JSON.stringify(await box(dlg.getByPlaceholder('məs. 12'))), 'date', JSON.stringify(await box(dlg.locator('input[type=date]'))));
  console.log('390 row', JSON.stringify(await box(dlg.getByPlaceholder('məs. 7 və ya 60-68'))));
  await page.context().close();
}
await browser.close();
