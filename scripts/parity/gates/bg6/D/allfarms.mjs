// Gate BG6 checker D, BW7 (docs/inventory/drafts/bw7-all-farms-finance.md A-1 .. A-17, A-21 .. A-23): one Owner
// under «Bütün bağlar» on every Maliyyə tab, every drawer / detail / row action it reaches, then one farm (writes back).
// Usage: node scripts/parity/gates/bg6/D/allfarms.mjs <width> <email> <one-farm name> > <scratch>/D-allfarms-<who>-<w>.txt
import { launch } from '../lock.mjs';
import { closeAll, flush, go, open, pickFarm, show, state, step, switcher, TABS, text, tr, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'teskilat@shoomla.az';
const oneFarm = process.argv[4] ?? 'Sezon Bağı';
const who = email.split('@')[0];
const t0 = Date.now();
const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email, path: '/finance', width });
  await step('pick all', async () => {
    await pickFarm(p, 'Bütün bağlar');
    show('switcher', (await switcher(p).innerText()).replace(/\s+/g, ' '));
  });
  const sweep = async (tag, withText) => {
    for (const tab of TABS) {
      await step(`${tag} ${tab}`, async () => {
        await go(p, `/finance?tab=${tab}`);
        show(`${tag} ${tab}`, await state(p));
        if (withText) show(`${tag} ${tab} text`, await text(p, 'main', 420));
      });
    }
  };
  await sweep(`${who} all`, true);

  const openFirst = async (tag, tab, aria) => {
    await step(tag, async () => {
      await go(p, `/finance?tab=${tab}`);
      const b = p.locator(`main button[aria-label$="${aria}"]`).first();
      if (!(await b.count())) return show(tag, 'no row');
      await b.click();
      await wait(p, 1200);
      show(tag, await state(p, 'dialog'));
      show(`${tag} text`, await text(p, 'dialog', 300));
      await closeAll(p);
    });
  };
  await openFirst(`${who} all opex detail`, 'opex', '— ətraflı bax');
  await openFirst(`${who} all income detail`, 'income', '— ətraflı bax');
  await openFirst(`${who} all capex detail`, 'capex', '— ətraflı bax');
  await openFirst(`${who} all load card`, 'shipments', '— partiya kartını aç');
  await openFirst(`${who} all lot card`, 'storage-lots', '— lot kartını aç');

  // Kassa › Alacaq / Verəcək: a party's balance, then its first open item (nisyə sale or record).
  await step(`${who} all party`, async () => {
    await go(p, '/finance?tab=cash');
    show(`${who} all Bu gün`, await state(p));
    await p.locator('main button[aria-pressed]').filter({ hasText: /^Verəcək — kənar/ }).first().click();
    await wait(p, 1000);
    show(`${who} all Verəcək`, await state(p));
    await p.locator('main button[aria-pressed]').filter({ hasText: /^Alacaq — bağlararası/ }).first().click();
    await wait(p, 1000);
    show(`${who} all Alacaq bağlararası`, await state(p));
    await p.locator('main button[aria-pressed]').filter({ hasText: /^Alacaq — kənar/ }).first().click();
    await wait(p, 1000);
    show(`${who} all Alacaq`, await state(p));
    const eyes = p.locator('main button[aria-label$="— detallar"]');
    show(`${who} all party eyes`, await eyes.count());
    for (let i = 0; i < Math.min(await eyes.count(), 6); i += 1) {
      const label = await eyes.nth(i).getAttribute('aria-label');
      await eyes.nth(i).click();
      await wait(p, 1000);
      show(`${who} all party ${label}`, await state(p, 'dialog'));
      const item = p.locator(`[role=dialog] button[title="${tr('finance.partyBalance.itemHint')}"]:not([disabled])`).first();
      if (await item.count()) {
        const itemText = (await item.innerText()).replace(/\s+/g, ' ');
        await item.click();
        await wait(p, 1200);
        show(`${who} all party item ${itemText}`, await state(p, 'dialog'));
      }
      await closeAll(p);
    }
  });
  // Kassa dəftəri: the first row's detail.
  await step(`${who} all cashbook detail`, async () => {
    await go(p, '/finance?tab=cash');
    const row = p.locator('main table tbody tr').filter({ hasText: /₼/ }).last();
    if (!(await row.count())) return show('cashbook', 'no row');
    await row.click();
    await wait(p, 1000);
    show(`${who} all cashbook detail`, await state(p, 'dialog'));
    await closeAll(p);
  });
  // Lock chip.
  await step(`${who} all lock`, async () => {
    await go(p, '/finance?tab=income');
    const chip = p.locator(`main button[title="${tr('finance.lockTitle')}"]`).first();
    if (!(await chip.count())) return show(`${who} all lock`, 'no chip');
    show(`${who} all lock chip`, (await chip.innerText()).trim());
    await chip.click();
    await wait(p, 1000);
    const d = await p.evaluate(() => {
      const x = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1);
      return x
        ? {
            dateInputs: x.querySelectorAll('input[type=date]').length,
            inputs: x.querySelectorAll('input:not([disabled]),textarea:not([disabled])').length,
            buttons: [...x.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? '(d)' : ''}`),
            text: x.innerText.replace(/\s+/g, ' ').slice(0, 500),
          }
        : null;
    });
    show(`${who} all lock dialog`, d);
    await closeAll(p);
  });
  flush(`${who} all`, log);
  show(`${who} all writes sent`, log.writes);
  show(`${who} all reads`, [...new Set(log.reqs.map((r) => r.replace(/[?&](from|to|q|page|limit|year|season)=[^&]*/g, '')))].slice(0, 60));
  log.reqs.length = 0;

  // Back to one farm: writes return without a reload.
  await step('pick one', async () => {
    await pickFarm(p, oneFarm);
    show('switcher', (await switcher(p).innerText()).replace(/\s+/g, ' '));
  });
  await sweep(`${who} one`, false);
  await openFirst(`${who} one opex detail`, 'opex', '— ətraflı bax');
  await openFirst(`${who} one load card`, 'shipments', '— partiya kartını aç');
  await openFirst(`${who} one lot card`, 'storage-lots', '— lot kartını aç');
  flush(`${who} one`, log);
  show(`${who} writes sent`, log.writes);
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
