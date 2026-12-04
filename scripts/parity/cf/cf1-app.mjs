// Slice CF1 (inventory): the app's ConfirmDialog frames on the mock (5173), as sahib@. One new page per caller.
// Read only: each confirm is opened, measured and cancelled; no confirm button is ever clicked.
// Usage: timeout 280 node scripts/parity/cf/cf1-app.mjs <width> [part|all]
//   parts: party (DeletePartyDialog), deact (CatalogActiveSwitch), sal (SalaryStartRow), lot (StorageLotDialog close),
//          ship (ShipmentCard close), lake (LakeRemoveDialog), irdel (PlanDialogs delete)
import { openApp } from '../proto.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { show, wait, step, runConfirm, buttons } from './cf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const dialog = (p) => p.locator('[role="dialog"]').last();
const run = (tag, path, open, email) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900, email);
    try {
      await wait(p, 1200);
      await open(p);
      await dialog(p).waitFor({ timeout: 5000 });
      await runConfirm(p, tag);
    } catch (e) {
      show(`${tag} page buttons`, await buttons(p));
      throw e;
    } finally {
      await p.context().close();
    }
  });

const browser = await launch();
try {
  if (on('party')) await run('PARTY', '/registry/customers', async (p) => {
    // Below 820 each party is a card button (the 390 run's button list).
    const row = width < 820 ? btn(p, /^Aaf Meyvə MMC\n/).first() : p.locator('main tbody tr, main [role="row"]').first();
    await row.click();
    await wait(p, 800);
    await btn(p, /^Sil$/).last().click();
  });

  if (on('deact')) await run('DEACT', '/registry/products', async (p) => {
    await p.locator('main [role="switch"][aria-checked="true"]:visible').first().click();
  });

  if (on('sal')) await run('SAL', '/registry/config', async (p) => {
    await p.locator('main input[type="month"]').first().fill('2026-08');
    await wait(p, 300);
    await btn(p, /^Təsdiqlə/).first().click();
    // yeni@ owns «Test Bağı», whose salary start is still empty in the mock (fixtures.ts:238); sahib@'s is set (:265).
  }, 'yeni@shoomla.az');

  if (on('lot')) await run('LOT', '/finance?tab=storage-lots', async (p) => {
    await p.locator('main tbody tr, main [role="row"]').filter({ hasText: /LT-/ }).first().click();
    await wait(p, 800);
    await btn(p, /^Yekunlaşdır$/).first().click();
  });

  if (on('ship')) await run('SHIP', '/finance?tab=shipments', async (p) => {
    await p.locator('main tbody tr, main [role="row"]').filter({ hasText: /GS-/ }).first().click();
    await wait(p, 800);
    await btn(p, /^Göndərməni sonlandır$/).first().click();
  });

  if (on('lake')) await run('LAKE', '/irrigation', async (p) => {
    await p.getByRole('tab', { name: /Göllər/ }).or(btn(p, /^Göllər/)).first().click();
    await wait(p, 800);
    await btn(p, /^Redaktə$/).first().click();
    await wait(p, 800);
    await btn(p, /^Sil \/ Arxiv$|^Sil$/).last().click();
  });

  if (on('irdel')) await run('IRDEL', '/irrigation', async (p) => {
    await btn(p, /^Bitmiş/).first().click();
    await wait(p, 600);
    await btn(p, /^Sil$/).first().click();
  });
} finally {
  await browser.close();
}
