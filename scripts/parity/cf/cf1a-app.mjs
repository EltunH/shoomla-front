// Slice CF1a (build, variants B-F): the app's ConfirmDialog frames on the mock (5173) after the change, as sahib@.
// One new page per caller. The confirm button is clicked only on the mock, only to reach a reopen state (lot / shipment
// close); the measured confirm itself is cancelled. Ziyan delete: a manual Ziyan row is pushed into the mock db first.
// Usage: timeout 400 node scripts/parity/cf/cf1a-app.mjs <width> [part|all]
//   parts: lot, lotre, ship, shipre, sal, lake, irdel, irend, ircx, ziyan, deact, party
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
/** Mock only: confirm the open dialog (to reach the reopen state), then wait for it to close. */
const confirmOnMock = async (p, re) => {
  await dialog(p).locator('button').filter({ hasText: re }).click();
  await wait(p, 1200);
};
const openLot = async (p) => {
  await p.locator('main tbody tr, main [role="row"]').filter({ hasText: /LT-/ }).first().click();
  await wait(p, 800);
};
const openShip = async (p) => {
  await p.locator('main tbody tr, main [role="row"]').filter({ hasText: /GS-/ }).first().click();
  await wait(p, 800);
};

const browser = await launch();
try {
  if (on('lot')) await run('LOT', '/finance?tab=storage-lots', async (p) => {
    await openLot(p);
    await btn(p, /^Yekunlaşdır$/).first().click();
  });

  if (on('lotre')) await run('LOTRE', '/finance?tab=storage-lots', async (p) => {
    await openLot(p);
    await btn(p, /^Yekunlaşdır$/).first().click();
    await confirmOnMock(p, /^Yekunlaşdır$/);
    await btn(p, /^Yenidən aç \(səbəblə\)$/).first().click();
  });

  if (on('ship')) await run('SHIP', '/finance?tab=shipments', async (p) => {
    await openShip(p);
    await btn(p, /^Göndərməni sonlandır$/).first().click();
  });

  if (on('shipre')) await run('SHIPRE', '/finance?tab=shipments', async (p) => {
    await openShip(p);
    await btn(p, /^Göndərməni sonlandır$/).first().click();
    await confirmOnMock(p, /^Təsdiqlə$/);
    await btn(p, /^Yenidən aç$/).first().click();
  });

  if (on('sal')) await run('SAL', '/registry/config', async (p) => {
    await p.locator('main input[type="month"]').first().fill('2026-08');
    await wait(p, 300);
    await btn(p, /^Təsdiqlə/).first().click();
  }, 'yeni@shoomla.az');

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

  if (on('irend')) await run('IREND', '/irrigation', async (p) => {
    await btn(p, /^Sonlandır$/).first().click();
  });

  if (on('ircx')) await run('IRCX', '/irrigation', async (p) => {
    await p.getByRole('tab', { name: /Jurnal/ }).or(btn(p, /^Jurnal/)).first().click();
    await wait(p, 800);
    await btn(p, /^Ləğv$/).first().click();
  });

  if (on('ziyan')) await run('ZIYAN', '/finance', async (p) => {
    const injected = await p.evaluate(async () => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
      if (!dbUrl) return 'db module url not listed';
      const { db } = await import(dbUrl);
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      db.writeOffs.push({
        id: 'wo-cf1a', farmId: 'f1', businessDate: today, category: 'OTHER', parcelId: null,
        description: 'CF1a sınaq itkisi', quantityMilli: null, unit: null, value: null, reason: null,
        materialId: null, machineId: null, createdByName: 'Sahib', createdAt: new Date().toISOString(),
      });
      return `ok ${db.writeOffs.length}`;
    });
    show('ZIYAN inject', injected);
    await p.getByRole('tab', { name: /Ziyan/ }).or(btn(p, /^Ziyan/)).first().click();
    await wait(p, 1200);
    await p.locator('button[aria-label$="— sil"]:visible').first().click();
  });

  if (on('deact')) await run('DEACT', '/registry/products', async (p) => {
    await p.locator('main [role="switch"][aria-checked="true"]:visible').first().click();
  });

  if (on('party') && width >= 820) await run('PARTY', '/registry/customers', async (p) => {
    await p.locator('main tbody tr, main [role="row"]').first().click();
    await wait(p, 800);
    await btn(p, /^Sil$/).last().click();
  });
} finally {
  await browser.close();
}
