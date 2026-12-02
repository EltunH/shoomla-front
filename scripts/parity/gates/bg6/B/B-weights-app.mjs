// Gate BG6 round 1, checker B: FC4 weights (tons from 1 000 kq, `qtyKgStr` P:8212, owner OQ-15) on the app's lot and
// shipment screens (sahib@, Quba Bağı), docs/inventory/drafts/finance-weights-tons-fc4.md W-1 .. W-14, plus the seed of
// 78e37adc (Golden live maya 0,2845 ₼/kq) on the same cells: lot form «Cəmi» boundaries and «sərbəst» and a saved
// Fuji lot of 999,99 kq (own page), then lot list, LT-002 card (QALIQ, sort table, production line), close dialog
// remainder, lot chip, Göndərmələr «Çəki», the GS-002 load card rows, the expense drawer load chips and options.
// Usage: node scripts/parity/gates/bg6/B/B-weights-app.mjs [width] [form|screens|all] > <scratch>/B-weights-app-<width>.txt
import { launch } from '../lock.mjs';
import { flush, go, open, overflow, show, step, toastList, wait } from './B-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await launch();
// `\s` covers the no-break spaces of the formatters; newlines are kept so a dialog splits into lines.
const rowCells = (p, docNo) =>
  p.evaluate((doc) => {
    const tr = [...document.querySelectorAll('main tr, main li')].find((r) => r.innerText.includes(doc));
    if (!tr) return null;
    const tds = [...tr.querySelectorAll('td')];
    return (tds.length ? tds.map((td) => td.innerText) : [tr.innerText]).map((x) => x.replace(/\s+/g, ' ').trim());
  }, docNo);
const dialogLines = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    return d ? d.innerText.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean) : null;
  });
const W = /\d\s(kq|t)\b|₼\/kq|QALIQ|satılıb/;

try {
  if (part !== 'screens') {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=storage-lots', width });
    await wait(p, 1200);
    await step('W-8 / W-9 lot form', async () => {
      await p.getByRole('button', { name: 'Yeni lot' }).first().click();
      await wait(p, 1000);
      const form = p.getByRole('dialog').last();
      show('form title', (await dialogLines(p))?.slice(0, 2));
      await form.getByRole('combobox', { name: /^Məhsul/ }).first().selectOption({ label: 'Alma' });
      await wait(p, 700);
      await form.getByRole('combobox', { name: '1-ci sətir: sort' }).fill('Fuji');
      await wait(p, 500);
      await p.getByRole('option', { name: /^Fuji/ }).first().click();
      await wait(p, 700);
      const kg = form.getByRole('textbox', { name: '1-ci sətir: kq' });
      for (const v of ['0', '2,5', '999', '999,99', '999,994', '999,995', '1000', '1000,004', '1234,567', '999999']) {
        await kg.fill(v);
        await wait(p, 1300);
        const l = (await dialogLines(p)) ?? [];
        show(`W-8 «${v}»`, { sum: l.find((x) => x.startsWith('Cəmi:')) ?? null, free: l.find((x) => /sərbəst/.test(x)) ?? null });
      }
      show('W-8 overflow', await overflow(p));
      await kg.fill('999,99');
      await wait(p, 1500);
      const buttons = await form.getByRole('button').evaluateAll((b) => b.map((x) => `${x.innerText.trim()}${x.disabled ? ' (disabled)' : ''}`).filter(Boolean));
      show('W-8 buttons', buttons);
      const save = form.getByRole('button', { name: /yarat|Yadda saxla/i }).last();
      if ((await save.count()) && (await save.isEnabled())) {
        await save.click();
        await wait(p, 2000);
        show('W-8 save toasts', await toastList(p));
        if (await p.getByRole('dialog').count()) show('W-8 dialog still open', (await dialogLines(p))?.slice(-10));
        show('W-1 Fuji lot rows', await p.locator('main tr, main li').filter({ hasText: 'Fuji' }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
      }
    });
    flush('form', log);
    show('form writes', log.writes.filter((w) => !/preview|auth/.test(w)).map((w) => w.slice(0, 300)));
  }

  if (part !== 'form') {
    const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=storage-lots', width });
    await wait(p, 1200);
    await step('W-1/W-2 lot rows', async () => {
      for (const doc of ['LT-002', 'LT-001']) show(`W-1/2 ${doc}`, await rowCells(p, doc));
      show('W-1 overflow', await overflow(p));
    });
    await step('W-3..W-6 LT-002 card', async () => {
      await p.getByRole('button', { name: /LT-002/ }).first().click();
      await wait(p, 1300);
      show('W-3..6 card lines', (await dialogLines(p))?.filter((x) => W.test(x)).slice(0, 30));
      show('W-3 card overflow', await overflow(p));
      await p.keyboard.press('Escape');
      await wait(p, 600);
    });
    await step('W-10 / W-11 shipments', async () => {
      await go(p, '/finance?tab=shipments');
      await wait(p, 1200);
      for (const doc of ['GS-002', 'GS-001', 'GS-004']) show(`W-10 ${doc}`, await rowCells(p, doc));
      show('W-10 overflow', await overflow(p));
      await p.getByRole('button', { name: /GS-002/ }).first().click();
      await wait(p, 1300);
      show('W-11 GS-002 card', (await dialogLines(p))?.filter((x) => W.test(x) || /marja|NET|MAYA/.test(x)).slice(0, 24));
    });
    flush('screens', log);
  }
} finally {
  await browser.close();
}
