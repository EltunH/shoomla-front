// Slice CF1a (build): the prototype confirm frames the inventory could not open (lot / shipment reopen, irrigation log
// cancel, Ziyan delete), live with the owner's data, as Sahib. A close is confirmed only inside this throw-away browser
// context (the prototype's own in-page state) to reach the reopen ask; every measured confirm is cancelled.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 400 node scripts/parity/cf/cf1a-proto.mjs <width> [part|all]
//   parts: lotre, shipre, ircx, ziyan
import { openAs, nav } from '../s3-lf/lf-lib.mjs';
import { openFin } from '../fin-a/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { show, wait, step, runConfirm, buttons } from './cf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const guarded = (tag, fn) =>
  step(tag, async () => {
    const p = await fn();
    await p.context().close();
  });

const browser = await launch();
try {
  if (on('lotre')) await guarded('LOTRE', async () => {
    const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
    await p.locator('tbody tr', { hasText: 'LT-001' }).first().click();
    await wait(p, 600);
    await p.getByRole('button', { name: 'Yekunlaşdır', exact: true }).first().click();
    await p.getByText('Lot yekunlaşdırılsın?').waitFor({ timeout: 4000 });
    await btn(p, /^Yekunlaşdır$/).last().click();
    await wait(p, 900);
    show('LOTRE buttons', await buttons(p));
    await btn(p, /^Yenidən aç/).first().click();
    await p.getByText('Lot yenidən açılsın?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'LOTRE');
    return p;
  });

  if (on('shipre')) await guarded('SHIPRE', async () => {
    const p = await openFin(browser, width, { tab: 'Göndərmələr' });
    await btn(p, /^Sonlandırılmış/).first().click();
    await wait(p, 600);
    await p.locator('tbody tr').first().click();
    await wait(p, 700);
    show('SHIPRE buttons', await buttons(p));
    await btn(p, /^Yenidən aç/).first().click();
    await p.getByText(/Göndərmə yenidən açılsın\?/).waitFor({ timeout: 4000 });
    await runConfirm(p, 'SHIPRE');
    return p;
  });

  if (on('ircx')) await guarded('IRCX', async () => {
    const p = await openAs(browser, width);
    await nav(p, width, 'Suvarma');
    await p.getByText(/^Jurnal$/).first().click();
    await wait(p, 700);
    show('IRCX buttons', (await buttons(p)).slice(-30));
    await btn(p, /^Ləğv( et)?$/).first().click();
    await p.getByText('Suvarma qeydini ləğv et').waitFor({ timeout: 4000 });
    await runConfirm(p, 'IRCX');
    return p;
  });

  if (on('ziyan')) await guarded('ZIYAN', async () => {
    const p = await openFin(browser, width, { tab: 'Ziyan' });
    await wait(p, 700);
    show('ZIYAN buttons', (await buttons(p)).slice(-30));
    // The row's «×» opener (title «Qeydi sil (surəti auditdə qalır)»); `ZYROW` = its row text.
    const opener = p.locator('button[title^="Qeydi sil"]:visible, button[aria-label^="Qeydi sil"]:visible').first();
    show('ZYROW', (await opener.locator('xpath=ancestor::*[self::tr or self::div][1]').innerText()).slice(0, 120));
    await opener.click();
    await p.getByText('Silinsin?').waitFor({ timeout: 4000 });
    await runConfirm(p, 'ZIYAN');
    return p;
  });
} finally {
  await browser.close();
}
