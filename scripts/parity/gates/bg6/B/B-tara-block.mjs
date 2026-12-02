// Gate BG6 round 1, checker B: FC2 tara block in the app's «Yeni gəlir» drawer (sahib@, Quba Bağı), behaviour table
// B-1 .. B-15, B-19, B-22 of docs/inventory/drafts/finance-income-tara-fc2.md plus the edge set: off / on box, rows,
// counts '' / 0 / −1 / 2.5 / = balance / balance + 1 / 99999, focus + Tab, «Qayıtmır» with and without a count, type
// change, the same type twice, add / delete, off / on, farm change, «Xidmət», Escape. One page, nothing saved.
// Usage: node scripts/parity/gates/bg6/B/B-tara-block.mjs [width] > <scratch>/B-tara-block-<width>.txt
import { launch } from '../lock.mjs';
import { block, counts, drawer, fillSale, flush, open, openDrawer, show, step, tara, types, wait } from './B-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  await openDrawer(p);
  await step('T-1 off (no sale typed)', async () => show('T-1 off', await block(p)));
  await step('sale filled, tara off', async () => {
    await fillSale(p);
    show('S0 sale ok tara off', (await block(p)).saveDisabled);
  });
  await step('B-1 on', async () => {
    await tara(p).click();
    await wait(p, 1200);
    show('B-1 on', await block(p));
  });
  await step('focus + Tab', async () => {
    await counts(p).first().focus();
    await p.keyboard.press('Tab');
    await wait(p, 700);
    const b = await block(p);
    show('E focus+Tab', { notes: b.rows[0]?.notes, saveDisabled: b.saveDisabled });
  });
  let balance = 0;
  await step('balance', async () => {
    balance = Number(((await block(p)).rows[0].balance ?? '').replace(/[^\d]/g, ''));
    show('balance read', balance);
  });
  for (const value of ['', '0', '-1', '2.5', String(balance), String(balance + 1), '99999', '0.001']) {
    await step(`count ${value}`, async () => {
      await counts(p).first().fill(value);
      await wait(p, 1200);
      const b = await block(p);
      show(`B-2..5 count «${value}»`, { count: b.rows[0].count, notes: b.rows[0].notes, saveDisabled: b.saveDisabled });
    });
  }
  await step('B-7 Qayıtmır empty count', async () => {
    await counts(p).first().fill('');
    await drawer(p).getByRole('button', { name: 'Qayıtmır' }).first().click();
    await wait(p, 1200);
    const b = await block(p);
    show('B-7 Qayıtmır empty', { y: b.rows[0].y, n: b.rows[0].n, notes: b.rows[0].notes, saveDisabled: b.saveDisabled });
  });
  await step('B-6 Qayıtmır 3', async () => {
    await counts(p).first().fill('3');
    await wait(p, 1400);
    const b = await block(p);
    show('B-6 Qayıtmır 3', { notes: b.rows[0].notes, saveDisabled: b.saveDisabled });
  });
  await step('B-6b Qayıtmır 2.5', async () => {
    await counts(p).first().fill('2.5');
    await wait(p, 1400);
    show('B-6b Qayıtmır 2.5', (await block(p)).rows[0].notes);
  });
  await step('back to Qayıdır', async () => {
    await drawer(p).getByRole('button', { name: 'Qayıdır' }).first().click();
    await wait(p, 900);
    show('B-6c back Qayıdır', (await block(p)).rows[0].notes);
  });
  await step('B-12 type change', async () => {
    for (const label of (await block(p)).rows[0].options) {
      await types(p).first().selectOption({ label });
      await wait(p, 1000);
      const r = (await block(p)).rows[0];
      show(`B-12 type «${label}»`, { balance: r.balance, notes: r.notes });
    }
    await types(p).first().selectOption({ index: 0 });
    await wait(p, 900);
  });
  await step('same type twice', async () => {
    const half = Math.ceil((balance + 2) / 2);
    await counts(p).first().fill(String(half));
    await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
    await wait(p, 600);
    await counts(p).nth(1).fill(String(half));
    await wait(p, 1400);
    const b = await block(p);
    show(`E same type twice ${half} + ${half} of ${balance}`, { rows: b.rows.map((r) => [r.type, r.count, r.balance, r.notes]), saveDisabled: b.saveDisabled });
    await counts(p).nth(1).fill('1');
    await counts(p).first().fill('1');
    await wait(p, 1400);
    const c = await block(p);
    show('E same type twice 1 + 1', { rows: c.rows.map((r) => [r.type, r.count, r.notes]), saveDisabled: c.saveDisabled });
  });
  await step('B-9 / B-10', async () => {
    await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
    await wait(p, 900);
    show('B-9 three rows', (await block(p)).rows.map((r) => [r.type, r.count]));
    while (await drawer(p).getByRole('button', { name: 'Sətri sil' }).count()) {
      await drawer(p).getByRole('button', { name: 'Sətri sil' }).first().click();
      await wait(p, 300);
    }
    await wait(p, 900);
    const b = await block(p);
    show('B-10 no rows', { switch: b.switch, rows: b.rows.length, amber: b.amber, saveDisabled: b.saveDisabled });
  });
  await step('B-11 off then on', async () => {
    await tara(p).click();
    await wait(p, 700);
    const off = await block(p);
    show('B-11 off', { switch: off.switch, rows: off.rows.length, saveDisabled: off.saveDisabled });
    await tara(p).click();
    await wait(p, 1200);
    const on = await block(p);
    show('B-11 on again', { rows: on.rows.map((r) => [r.type, r.count]), saveDisabled: on.saveDisabled });
  });
  await step('B-11b on again keeps typed lines', async () => {
    await counts(p).first().fill('2');
    await wait(p, 800);
    await tara(p).click();
    await wait(p, 600);
    await tara(p).click();
    await wait(p, 1200);
    show('B-11b off/on with a typed line', (await block(p)).rows.map((r) => [r.type, r.count]));
  });
  await step('B-22 layout', async () => {
    const b = await block(p);
    show('B-22 layout', { box: b.box, row: b.rows[0]?.rowBox, countBox: b.rows[0]?.countBox, add: b.add, label: b.label, scrollWidth: b.scrollWidth });
  });
  await step('B-14 Şamaxı Bağı', async () => {
    await drawer(p).getByRole('combobox', { name: /^Bağ/ }).selectOption({ label: 'Şamaxı Bağı' });
    await wait(p, 1500);
    const b = await block(p);
    show('B-14 Şamaxı', { rows: b.rows.map((r) => [r.type, r.options, r.count, r.balance]), amber: b.amber });
  });
  await step('B-15 Xidmət', async () => {
    await drawer(p).getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await wait(p, 700);
    show('B-15 Xidmət switch count', await drawer(p).getByRole('switch').count());
    await drawer(p).getByRole('button', { name: /^Satış/ }).first().click();
    await wait(p, 900);
    show('B-15b back to sale: switch / rows', await block(p).then((b) => ({ switch: b.switch, rows: b.rows.length })));
  });
  await step('B-19 Escape', async () => {
    await p.keyboard.press('Escape');
    await wait(p, 700);
    show('B-19 drawer after Escape', await drawer(p).count());
  });
  flush('app', log);
  show('writes', log.writes);
} finally {
  await browser.close();
}
