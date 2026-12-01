// Gate BG1b checker G, inventory bw8c-parties-employees.md BW8c2 (C2-1 .. C2-16) and the picker readers (C1-10, C4-2):
// party import (owner Q542 b rules back, OA13), opening balances, a switched-off customer in the income drawer, the
// purchase drawer's supplier / payer. Every request checked against api/openapi.json.
// Usage: timeout 900 node scripts/parity/gates/bg1b/G-flows.mjs [width] > scripts/parity/gates/bg1b/out/G-flows-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';
import { dialogLines, go, overflow, show, step, toasts, wait, wire } from './G-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const t0 = Date.now();
const preview = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('[aria-label="Önizləmə"]');
    return list ? [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' ')) : null;
  });
try {
  const page = await openApp(browser, '/registry/suppliers', width, 900, 'sahib@shoomla.az');
  const log = wire(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  console.log(`== width ${width} ==`);
  log.req.splice(0);

  const runImport = async (tag, text, write) => {
    await page.getByRole('button', { name: 'İmport' }).click();
    await wait(page, 700);
    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('textbox').fill(text);
    await wait(page, 1600);
    show(`${tag} preview`, await preview(page));
    show(`${tag} overflow`, await overflow(page));
    const save = dialog.getByRole('button', { name: /^Yaz — / });
    show(`${tag} save`, { text: await save.innerText(), enabled: await save.isEnabled() });
    if (write && (await save.isEnabled())) {
      await save.dblclick();
      await wait(page, 1600);
      show(`${tag} toasts`, await toasts(page));
    } else {
      await dialog.getByRole('button', { name: 'Bağla' }).click();
      await wait(page, 500);
    }
    show(`${tag} reqs`, log.req.splice(0).filter((r) => r.includes('imports')).map((r) => r.slice(0, 260)));
  };
  // A customer's name in the supplier file (Q542 b: XƏTA), a one-letter name, a bad phone, a good row.
  await step(page, 'C2-1 + Q542 b rules', () =>
    runImport('Q542', 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\nBakı Marketləri ASC;;;;;\nX;;;;;\nGate Təchizat;Ting;abc;;;\nGate Yaxşı MMC;Ting;050 123 45 67;Quba;;', false),
  );
  await step(page, 'C2-6 / C2-7 write with a repeat (double click)', () =>
    runImport('C2-6', 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\nGate Yaxşı MMC;Ting;050 123 45 67;Quba;;\ngate yaxşı mmc;;;;;', true),
  );

  await step(page, 'C2-11 .. C2-16 opening balances', async () => {
    await go(page, '/finance?tab=cash');
    await wait(page, 800);
    log.req.splice(0);
    await page.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
    await wait(page, 900);
    await page.getByRole('button', { name: '+ İlkin qalıq' }).click();
    await wait(page, 1300);
    const dialog = page.getByRole('dialog').last();
    show('C2-11 dialog', await dialogLines(page));
    show('C2-11 reqs', log.req.splice(0));
    await dialog.getByRole('button', { name: 'Yaz', exact: true }).click();
    await wait(page, 600);
    show('empty save', (await dialogLines(page)).slice(0, 30));
    await dialog.getByRole('combobox').selectOption({ label: 'Aaf Meyvə MMC' });
    await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('0');
    await dialog.getByRole('button', { name: 'Yaz', exact: true }).click();
    await wait(page, 600);
    show('amount 0', log.req.filter((r) => r.startsWith('POST')));
    await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('500');
    await dialog.getByRole('button', { name: 'Yaz', exact: true }).dblclick();
    await wait(page, 1600);
    show('C2-13 toasts', await toasts(page));
    show('C2-13 POSTs', log.req.filter((r) => r.startsWith('POST')));
    log.req.splice(0);
    await dialog.getByRole('combobox').selectOption({ label: 'Aaf Meyvə MMC' });
    await dialog.getByLabel('Məbləğ (₼)', { exact: false }).fill('20');
    await dialog.getByRole('button', { name: 'Yaz', exact: true }).click();
    await wait(page, 1500);
    show('C2-14 dialog', (await dialogLines(page)).slice(0, 40));
    show('C2-14 reqs', log.req.splice(0).filter((r) => r.startsWith('POST')));
    await dialog.getByRole('button', { name: 'Ləğv', exact: true }).first().click();
    await wait(page, 500);
    await dialog.getByLabel('Səbəb', { exact: false }).fill('sə');
    await dialog.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 600);
    show('reason 2 letters', log.req.filter((r) => r.includes('cancel')));
    await dialog.getByLabel('Səbəb', { exact: false }).fill('səhv');
    await dialog.getByRole('button', { name: 'Ləğv et' }).dblclick();
    await wait(page, 1500);
    show('C2-16 toasts', await toasts(page));
    show('C2-16 reqs', log.req.splice(0).filter((r) => r.includes('cancel')));
    show('C2-16 dialog', (await dialogLines(page)).slice(0, 40));
    show('overflow opening', await overflow(page));
    await dialog.getByRole('button', { name: 'Bağla' }).last().click();
    await wait(page, 700);
  });

  await step(page, 'C1-10 switch Aaf off, income picker', async () => {
    await go(page, '/registry/customers');
    await page.getByRole('switch', { name: 'Aaf Meyvə MMC — aktivlik' }).click();
    await wait(page, 600);
    await page.getByRole('dialog').last().getByRole('button', { name: 'Deaktiv et' }).click();
    await wait(page, 1300);
    show('switch-off toasts', await toasts(page));
    await go(page, '/finance?tab=income');
    log.req.splice(0);
    await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(page, 1600);
    show('income reqs', log.req.splice(0));
    const d = page.getByRole('dialog').last();
    const field = d.getByLabel(/^Müştəri/).first();
    await field.click();
    await wait(page, 500);
    const opts = await page.getByRole('option').allInnerTexts();
    show('customer options', opts);
    show('Aaf offered', opts.some((o) => o.includes('Aaf Meyvə')));
    await page.keyboard.press('Escape');
    await wait(page, 300);
    const recv = d.getByLabel(/^Qəbul edən|^Pulu alan/).first();
    if (await recv.count()) {
      await recv.click();
      await wait(page, 500);
      show('income receiver options', await page.getByRole('option').allInnerTexts());
      await page.keyboard.press('Escape');
    }
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step(page, 'materials purchase supplier / payer', async () => {
    await go(page, '/materials');
    log.req.splice(0);
    await page.getByRole('button', { name: /Alış|Yeni alış|Mədaxil/ }).first().click();
    await wait(page, 1600);
    const d = page.getByRole('dialog').last();
    show('purchase dialog head', (await dialogLines(page)).slice(0, 12));
    show('purchase reqs', log.req.splice(0));
    const sup = d.getByLabel(/^Təchizatçı/).first();
    if (await sup.count()) {
      await sup.click();
      await wait(page, 500);
      show('supplier options', (await page.getByRole('option').allInnerTexts()).slice(0, 20));
      await page.keyboard.press('Escape');
    }
    const payer = d.getByLabel(/^Ödəyən/).first();
    if (await payer.count()) {
      await payer.click();
      await wait(page, 500);
      show('payer options', await page.getByRole('option').allInnerTexts());
      await page.keyboard.press('Escape');
    }
    show('overflow purchase', await overflow(page));
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  show('VIOLATIONS', log.viol);
  show('problems', log.bad);
  show('seconds', Math.round((Date.now() - t0) / 1000));
} finally {
  await browser.close();
}
