// Gate CF1 round 1: the prototype's confirm frames re-measured live with the owner's data, as Sahib. Openers as the
// builder's `scripts/parity/cf/cf1-proto.mjs` / `cf1a-proto.mjs`, except that nothing is confirmed here: the shipment
// reopen uses an already closed shipment; the lot reopen only when a closed lot exists in the owner data.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/cf/gate-proto.mjs <width> [part,...|all]
//   parts: reg, lot, lotre, ship, shipre, sal, lake, irdel, ircx, ziyan
import { openAs, nav } from '../../s3-lf/lf-lib.mjs';
import { openFin } from '../../fin-a/lib.mjs';
import { regTab, farm } from '../../s3-rs/rs-h.mjs';
import { launch } from '../bg5/lock.mjs';
import { show, wait, step, runConfirm, buttons } from '../../cf/cf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const run = (tag, fn) =>
  step(tag, async () => {
    const p = await fn();
    await p.context().close();
  });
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
  if (on('reg')) await run('REG', async () => {
    const p = await openAs(browser, width);
    await goReg(p, 'customers', 'Müştərilər');
    if (width < 820) await p.locator('main div[style*="border-radius: 12px"]', { hasText: 'Bakı Marketləri ASC' }).first().click();
    else await p.locator('main table tbody tr').first().locator('td').first().click();
    await wait(p, 600);
    await btn(p, /^Sil$/).last().click();
    await p.getByText('Silinsin?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'REG');
    return p;
  });

  if (on('lot')) await run('LOT', async () => {
    const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
    await p.locator('tbody tr', { hasText: 'LT-001' }).first().click();
    await wait(p, 600);
    await p.getByRole('button', { name: 'Yekunlaşdır', exact: true }).first().click();
    await p.getByText('Lot yekunlaşdırılsın?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'LOT');
    return p;
  });

  if (on('lotre')) await run('LOTRE', async () => {
    const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
    show('LOTRE page buttons', await buttons(p));
    const re = btn(p, /^Yenidən aç/);
    if (!(await re.count())) {
      const closedRow = p.locator('tbody tr', { hasText: /Yekun|Bağlı|bağlanıb/ });
      show('LOTRE closed rows', await closedRow.count());
      if (!(await closedRow.count())) return p;
      await closedRow.first().click();
      await wait(p, 600);
    }
    await btn(p, /^Yenidən aç/).first().click();
    await p.getByText('Lot yenidən açılsın?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'LOTRE');
    return p;
  });

  if (on('ship')) await run('SHIP', async () => {
    const p = await openFin(browser, width, { tab: 'Göndərmələr' });
    await p.locator('tbody tr').first().click();
    await wait(p, 700);
    await btn(p, /^Göndərməni sonlandır$/).first().click();
    await p.getByText(/Göndərmə (sonlandırılsın|yenidən açılsın)\?/).waitFor({ timeout: 4000 });
    await runConfirm(p, 'SHIP');
    return p;
  });

  if (on('shipre')) await run('SHIPRE', async () => {
    const p = await openFin(browser, width, { tab: 'Göndərmələr' });
    await btn(p, /^Sonlandırılmış/).first().click();
    await wait(p, 600);
    await p.locator('tbody tr').first().click();
    await wait(p, 700);
    await btn(p, /^Yenidən aç/).first().click();
    await p.getByText(/Göndərmə yenidən açılsın\?/).waitFor({ timeout: 4000 });
    await runConfirm(p, 'SHIPRE');
    return p;
  });

  if (on('sal')) await run('SAL', async () => {
    const p = await openAs(browser, width);
    await goReg(p, 'config', 'Tənzimləmələr');
    await farm(p, 'Şamaxı Bağı');
    await wait(p, 600);
    await p.locator('main input[type="month"]').first().fill('2026-08');
    await wait(p, 300);
    await p.locator('main button', { hasText: 'Təsdiqlə…' }).first().click();
    await p.getByText('Maaş uçotunun başlanğıc ayı').last().waitFor({ timeout: 4000 });
    await runConfirm(p, 'SAL');
    return p;
  });

  const irr = async () => {
    const p = await openAs(browser, width);
    await nav(p, width, 'Suvarma');
    return p;
  };
  if (on('lake')) await run('LAKE', async () => {
    const p = await irr();
    const tab = p.getByText(/^Göllər/).first();
    if (await tab.isVisible().catch(() => false)) await tab.click();
    await wait(p, 600);
    await btn(p, /^Redaktə$/).first().click();
    await wait(p, 600);
    await btn(p, /sil|Sil/).last().click();
    await wait(p, 600);
    await runConfirm(p, 'LAKE');
    return p;
  });

  if (on('irdel')) await run('IRDEL', async () => {
    const p = await irr();
    await btn(p, /^Bitmiş/).first().click();
    await wait(p, 500);
    await btn(p, /^Sil$|sil/i).first().click();
    await p.getByText('Qrafiki sil').waitFor({ timeout: 4000 });
    await runConfirm(p, 'IRDEL');
    return p;
  });

  if (on('ircx')) await run('IRCX', async () => {
    const p = await irr();
    await p.getByText(/^Jurnal$/).first().click();
    await wait(p, 700);
    await btn(p, /^Ləğv( et)?$/).first().click();
    await p.getByText('Suvarma qeydini ləğv et').waitFor({ timeout: 4000 });
    await runConfirm(p, 'IRCX');
    return p;
  });

  if (on('ziyan')) await run('ZIYAN', async () => {
    const p = await openFin(browser, width, { tab: 'Ziyan' });
    await wait(p, 700);
    const openers = p.locator('button[title^="Qeydi sil"]:visible, button[aria-label^="Qeydi sil"]:visible');
    show('ZIYAN × count', await openers.count());
    show('ZYROW', (await openers.first().locator('xpath=ancestor::*[self::tr or self::div][1]').innerText()).slice(0, 120));
    await openers.first().click();
    await p.getByText('Silinsin?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'ZIYAN');
    return p;
  });
} finally {
  await browser.close();
}
