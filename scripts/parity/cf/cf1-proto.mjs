// Slice CF1 (inventory): the prototype's confirm frames, live with the owner's data, as Sahib. One new page per frame
// (the prototype must not be resized). Read only: each confirm is opened, measured and cancelled.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/cf/cf1-proto.mjs <width> [part|all]
//   parts: reg (registry delete P:4106), lot (lot close P:4463), ship (shipment close P:4446), sal (salary start P:4043),
//          lake (lake delete P:3642), irend (irrigation plan end P:2423)
import { openAs, nav } from '../s3-lf/lf-lib.mjs';
import { openFin, finTab } from '../fin-a/lib.mjs';
import { regTab, farm } from '../s3-rs/rs-h.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { show, wait, step, runConfirm, buttons } from './cf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
/** Registry sub-tab; below 820 through the phone menu (`gate-registry-parties-rp/proto-390-dialogs.mjs:22-34`). */
async function goReg(p, id, sub) {
  if (width >= 820) {
    await nav(p, width, 'Reyestr');
    return regTab(p, width, id);
  }
  await p.locator('button:visible').first().click();
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).waitFor();
  const subItem = p.locator('aside div', { hasText: new RegExp(`^${sub}$`) }).last();
  if (!(await subItem.isVisible().catch(() => false))) {
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
    await subItem.waitFor();
  }
  await subItem.dispatchEvent('click');
  await wait(p, 700);
  await p.mouse.click(380, 600).catch(() => {});
  await wait(p, 500);
}

const browser = await launch();
try {
  if (on('reg')) await step('REG', async () => {
    const p = await openAs(browser, width);
    await goReg(p, 'customers', 'Müştərilər');
    // Below 820 the list is cards (the RP 390 run, `gate-registry-parties-rp/proto-390-dialogs.mjs:43`).
    if (width < 820) await p.locator('main div[style*="border-radius: 12px"]', { hasText: 'Bakı Marketləri ASC' }).first().click();
    else await p.locator('main table tbody tr').first().locator('td').first().click();
    await wait(p, 600);
    await btn(p, /^Sil$/).last().click();
    await p.getByText('Silinsin?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'REG');
    await p.context().close();
  });

  if (on('lot')) await step('LOT', async () => {
    const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
    await p.locator('tbody tr', { hasText: 'LT-001' }).first().click();
    await wait(p, 600);
    await p.getByRole('button', { name: 'Yekunlaşdır', exact: true }).first().click();
    await p.getByText('Lot yekunlaşdırılsın?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'LOT');
    await p.context().close();
  });

  if (on('ship')) await step('SHIP', async () => {
    const p = await openFin(browser, width, { tab: 'Göndərmələr' });
    await p.locator('tbody tr').first().click();
    await wait(p, 700);
    const b = btn(p, /^Göndərməni sonlandır$/);
    show('SHIP buttons', await buttons(p));
    await b.first().click();
    await p.getByText(/Göndərmə (sonlandırılsın|yenidən açılsın)\?/).waitFor({ timeout: 4000 });
    await runConfirm(p, 'SHIP');
    await p.context().close();
  });

  if (on('sal')) await step('SAL', async () => {
    const p = await openAs(browser, width);
    await goReg(p, 'config', 'Tənzimləmələr');
    await farm(p, 'Şamaxı Bağı');
    await wait(p, 600);
    show('SAL page buttons', (await buttons(p)).slice(-25));
    await p.locator('main input[type="month"]').first().fill('2026-08');
    await wait(p, 300);
    await p.locator('main button', { hasText: 'Təsdiqlə…' }).first().click();
    await p.getByText('Maaş uçotunun başlanğıc ayı').last().waitFor({ timeout: 4000 });
    await runConfirm(p, 'SAL');
    await p.context().close();
  });

  if (on('lake') || on('irend')) {
    const open = async () => {
      const p = await openAs(browser, width);
      await nav(p, width, 'Suvarma');
      return p;
    };
    if (on('lake')) await step('LAKE', async () => {
      const p = await open();
      const tab = p.getByText(/^Göllər/).first();
      if (await tab.isVisible().catch(() => false)) await tab.click();
      await wait(p, 600);
      await btn(p, /^Redaktə$/).first().click();
      await wait(p, 600);
      show('LAKE form buttons', await buttons(p));
      await btn(p, /sil|Sil/).last().click();
      await wait(p, 600);
      await runConfirm(p, 'LAKE');
      await p.context().close();
    });
    if (on('irend')) await step('IREND', async () => {
      const p = await open();
      // No active plan in the owner data (Aktiv (0)): the ended plan's delete «Qrafiki sil» (P:2418, same frame).
      await btn(p, /^Bitmiş/).first().click();
      await wait(p, 500);
      show('IREND page buttons', await buttons(p));
      await btn(p, /^Sil$|sil/i).first().click();
      await p.getByText('Qrafiki sil').waitFor({ timeout: 4000 });
      await runConfirm(p, 'IRDEL');
      await p.context().close();
    });
  }
} finally {
  await browser.close();
}
