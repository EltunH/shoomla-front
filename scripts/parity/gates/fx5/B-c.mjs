// Gate FX5 round 1, checker B: FX5c (docs/inventory/drafts/fx5c-geometry-loss-salary.md) live on the app
// (http://localhost:5173, MSW mock). No prototype side (the inventory: none of the three has a prototype text).
// Stubs (`window.__stubs`, gates/ff/wrap.mjs) stand for answers the mock never gives; each tag says so.
// Usage: timeout 280 node scripts/parity/gates/fx5/B-c.mjs [width] [step regex] > <scratch>/B-c-<width>.txt
import { dialog, go, open, overflow, show, toastAfter, tr, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../ff/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (email, path) => {
  const { page: p, log } = await open(browser, { email, width, init: WRAP });
  await setStubs(p, []);
  await go(p, path);
  await wait(p, 700);
  await p.evaluate(() => {
    window.__mock = (name) => {
      const url = performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .find((item) => new URL(item).pathname === `/src/mocks/${name}.ts`);
      return import(/* @vite-ignore */ url);
    };
  });
  return { p, log };
};
const bodyOf = (line) => JSON.parse(line.slice(line.indexOf('{')));
const refusal = (parcel, field) => ({
  method: 'PATCH',
  re: `/v1/parcels/${parcel}$`,
  status: 422,
  body: { error: { code: 'VALIDATION', message: 'x', rule: '3.4.5-amount', details: { field } } },
});

async function openEdit(p) {
  await p.getByRole('button', { name: tr('land.detail.edit') }).click();
  await wait(p, 800);
  return dialog(p);
}
async function walkToSave(p, d, { dbl = false } = {}) {
  for (const key of ['land.wizard.next', 'land.wizard.next', 'land.wizard.next', 'common.actions.save']) {
    const button = d.getByRole('button', { name: tr(key) });
    await button.waitFor();
    for (let i = 0; i < 20 && !(await button.isEnabled()); i += 1) await wait(p, 200);
    await wait(p, 500);
    if (key === 'common.actions.save' && dbl) await button.dblclick();
    else await button.click();
    if (key === 'common.actions.save') d.toasts = await toastAfter(p);
    await wait(p, 600);
  }
  await wait(p, 800);
}
const state = async (p, d, tag) => {
  show(`${tag} active step`, await d.locator('[aria-current="step"]').first().textContent().catch(() => null));
  show(`${tag} Q656 text count`, await d.getByText(tr('land.errors.geometryAmount')).count());
  const shown = await d.getByText(tr('land.errors.geometryAmount')).first().boundingBox().catch(() => null);
  show(`${tag} Q656 text box`, shown);
  show(`${tag} lease text count`, await d.getByText(tr('land.errors.leaseAmount')).count());
  show(`${tag} invalid inputs`, await d.locator('[aria-invalid="true"]').evaluateAll((l) => l.map((e) => e.id || e.name)));
  show(`${tag} toasts`, d.toasts);
  show(`${tag} overflow`, await overflow(p));
};

try {
  await step('C1 FX5c-3 mock: «Cərgə arası» 1e12 m on leased f1k2 (mock names rowGroups)', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/orchards/f1k2');
    await clearLog(p);
    const d = await openEdit(p);
    await d.getByLabel(tr('land.wizard.rowSpacing'), { exact: false }).fill('1000000000000');
    await walkToSave(p, d);
    show('C1 PATCH count', (await logOf(p, '^PATCH /v1/parcels/f1k2 ')).length);
    show('C1 /v1>=400', log.bad);
    await state(p, d, 'C1');
    show('C1 saved rowSpacingCm', await p.evaluate(async () => (await window.__mock('db')).db.parcels.find((x) => x.id === 'f1k2').rowSpacingCm));
    show('C1 console errors', log.errors.slice(0, 4));
    await p.context().close();
  });

  for (const [tag, parcel, field] of [
    ['C2 FX5c-2 stub treeSpacingCm f1k2', 'f1k2', 'treeSpacingCm'],
    ['C3 FX5c-5 stub sectionGapCm f1k3 (has sections)', 'f1k3', 'sectionGapCm'],
    ['C4 FX5c-5 stub sectionGapCm f1k2 (no sections)', 'f1k2', 'sectionGapCm'],
    ['C5 FX5c-4 stub sectionLengthsCm f1k3', 'f1k3', 'sectionLengthsCm'],
    ['C6 FX5c-6 stub contractAreaM2 f1k2', 'f1k2', 'contractAreaM2'],
  ]) {
    await step(tag, async () => {
      const { p, log } = await page('sahib@shoomla.az', `/orchards/${parcel}`);
      await setStubs(p, [refusal(parcel, field)]);
      const d = await openEdit(p);
      await walkToSave(p, d);
      await state(p, d, tag.slice(0, 2));
      show(`${tag.slice(0, 2)} console errors`, log.errors.slice(0, 3));
      await p.context().close();
    });
  }

  await step('C7 C-10 wizard «Yadda saxla» double click (stub 422 rowSpacingCm): PATCH count', async () => {
    const { p } = await page('sahib@shoomla.az', '/orchards/f1k2');
    await setStubs(p, [refusal('f1k2', 'rowSpacingCm')]);
    const d = await openEdit(p);
    await clearLog(p);
    await walkToSave(p, d, { dbl: true });
    show('C7 PATCH count', (await logOf(p, '^PATCH /v1/parcels/f1k2 ')).length);
    await state(p, d, 'C7');
    await p.context().close();
  });

  const openLoss = async () => {
    const { p, log } = await page('sahib@shoomla.az', '/plantings?parcel=f1k1');
    const panel = p.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await panel.getByRole('button', { name: /Fuji/ }).first().click();
    await wait(p, 400);
    await panel.getByRole('button', { name: tr('plantings.card.loss') }).first().click();
    await wait(p, 800);
    return { p, log, d: dialog(p), panel };
  };
  const l = (key) => tr(`plantings.lossDialog.${key}`);
  const fail = (kind) => ({ method: 'POST', re: `/v1/plantings/e2/${kind}$`, status: 503, body: { error: { code: 'UNAVAILABLE', message: 'x' } } });
  const fillMove = async (d) => {
    await d.getByRole('button', { name: l('modeMove') }).click();
    await d.getByLabel(new RegExp(`^${l('qtyMove')}`)).fill('10');
    await d.getByLabel(new RegExp(`^${l('target').split('{{')[0]}`)).selectOption({ label: 'Alma · 2-ci kvartal' });
    await d.getByLabel(new RegExp(`^${l('targetRows')}`)).fill('3-4');
  };

  await step('L1 C-8 stub: move answer fails, move again (same key, one move)', async () => {
    const { p, log, d } = await openLoss();
    const before = await p.evaluate(async () => (await window.__mock('db')).db.losses.filter((x) => x.movedToPlantingId).length);
    await setStubs(p, [fail('moves')]);
    await fillMove(d);
    await wait(p, 400);
    await clearLog(p);
    await d.getByRole('button', { name: l('submitMove') }).click();
    show('L1 first toast', await toastAfter(p));
    await setStubs(p, []);
    await wait(p, 400);
    await d.getByRole('button', { name: l('submitMove') }).click();
    await wait(p, 1500);
    const keys = (await logOf(p, '^POST /v1/plantings/e2/moves')).map((line) => bodyOf(line).clientUuid);
    show('L1 move keys', keys);
    show('L1 same key', keys.length === 2 && keys[0] === keys[1]);
    show('L1 moves added', (await p.evaluate(async () => (await window.__mock('db')).db.losses.filter((x) => x.movedToPlantingId).length)) - before);
    show('L1 dialogs open', await p.locator('[role="dialog"]').count());
    show('L1 /v1>=400', log.bad);
    show('L1 overflow', await overflow(p));
    await p.context().close();
  });

  await step('L2 C-9 stub: loss fails, Escape, open again, loss fails: keys differ', async () => {
    const { p, d, panel } = await openLoss();
    await setStubs(p, [fail('losses')]);
    await clearLog(p);
    await d.getByLabel(new RegExp(`^${l('qty')}`)).fill('5');
    await d.getByRole('button', { name: l('submit') }).click();
    await toastAfter(p);
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('L2 dialogs after Escape', await p.locator('[role="dialog"]').count());
    await panel.getByRole('button', { name: tr('plantings.card.loss') }).first().click();
    await wait(p, 800);
    const d2 = dialog(p);
    await d2.getByLabel(new RegExp(`^${l('qty')}`)).fill('5');
    await d2.getByRole('button', { name: l('submit') }).click();
    await toastAfter(p);
    const keys = (await logOf(p, '^POST /v1/plantings/e2/losses')).map((line) => bodyOf(line).clientUuid);
    show('L2 keys', keys);
    show('L2 keys differ', keys.length === 2 && keys[0] !== keys[1]);
    await p.context().close();
  });

  await step('L3 C-10 mock: loss «Yadda saxla» double click: one POST, one loss', async () => {
    const { p, log, d } = await openLoss();
    const before = await p.evaluate(async () => (await window.__mock('db')).db.losses.length);
    await clearLog(p);
    await d.getByLabel(new RegExp(`^${l('qty')}`)).fill('5');
    await d.getByRole('button', { name: l('submit') }).dblclick();
    show('L3 toast', await toastAfter(p));
    await wait(p, 800);
    show('L3 POST count', (await logOf(p, '^POST /v1/plantings/e2/losses')).length);
    show('L3 losses added', (await p.evaluate(async () => (await window.__mock('db')).db.losses.length)) - before);
    show('L3 /v1>=400', log.bad);
    await p.context().close();
  });

  await step('L4 C-11 stub: 409 DUPLICATE on the move (mock never gives it)', async () => {
    const { p, d } = await openLoss();
    await setStubs(p, [{ ...fail('moves'), status: 409, body: { error: { code: 'DUPLICATE', message: 'x', details: { field: 'clientUuid' } } } }]);
    await fillMove(d);
    await wait(p, 400);
    await d.getByRole('button', { name: l('submitMove') }).click();
    show('L4 toast', await toastAfter(p));
    show('L4 dialogs open', await p.locator('[role="dialog"]').count());
    show('L4 field errors', await d.locator('[aria-invalid="true"]').count());
    await p.context().close();
  });

  const offSalary = (p) =>
    p.evaluate(async () => {
      const { roleMatrixOf } = await window.__mock('roles');
      const row = roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT');
      row.toggles = row.toggles.map((item) => (item.module === 'registry' && item.key === 'SET_SALARY' ? { ...item, on: false } : item));
    });
  const owedList = (p) =>
    p.evaluate(async () => {
      const { EMPLOYEES, staffName } = await window.__mock('fieldWork');
      const fin = await window.__mock('handlers/finance');
      return EMPLOYEES.filter((x) => x.farmId === 'f1').map((x) => `${staffName(x)} owed=${fin.isOwedSalary(x)} bal=${fin.employeeBalance(x)} monthly=${x.payMode}`);
    });
  const openDelete = async (p, name) => {
    await p.getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
    await wait(p, 600);
    await dialog(p).getByRole('button', { name: 'Sil' }).click();
    await wait(p, 800);
    const confirm = dialog(p).getByRole('button', { name: 'Sil' });
    for (let i = 0; i < 20 && !(await confirm.isEnabled()); i += 1) await wait(p, 200);
    return confirm;
  };

  for (const name of ['Elnur Məmmədov', 'Kamran Əliyev']) {
    await step(`S3 C-14 mock: Mühasib (salary toggle off) deletes ${name}`, async () => {
      const { p, log } = await page('muhasib@shoomla.az', '/registry/staff');
      await offSalary(p);
      const confirm = await openDelete(p, name);
      await clearLog(p);
      await confirm.click();
      show(`S3 ${name} toast`, await toastAfter(p));
      show(`S3 ${name} /v1>=400`, log.bad.filter((x) => !x.includes('refresh')));
      show(`S3 ${name} dialog headings`, await p.locator('[role="dialog"] h2').allInnerTexts());
      await p.context().close();
    });
  }

  await step('S1 C-12 mock: Mühasib (salary toggle off) deletes Elşən Quliyev, double click', async () => {
    const { p, log } = await page('muhasib@shoomla.az', '/registry/staff');
    await offSalary(p);
    const confirm = await openDelete(p, 'Elşən Quliyev');
    await clearLog(p);
    await confirm.dblclick();
    show('S1 toast', await toastAfter(p));
    show('S1 DELETE count', (await logOf(p, '^DELETE /v1/employees')).length);
    show('S1 /v1>=400', log.bad);
    show('S1 deleted in mock', await p.evaluate(async () => (await window.__mock('db')).db.deleted.has('emp-f1-1')));
    show('S1 dialogs open', await p.locator('[role="dialog"]').count());
    show('S1 dialog headings', await p.locator('[role="dialog"] h2').allInnerTexts());
    show('S1 row still listed', await p.getByRole('button', { name: /^Elşən Quliyev/ }).count());
    show('S1 overflow', await overflow(p));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    show('S1 dialogs after Escape', await p.locator('[role="dialog"]').count());
    show('S1 console errors', log.errors.slice(0, 3));
    await p.context().close();
  });

  await step('S2 C-12 stub: 403 pending-salary vs 403 without the rule on the delete', async () => {
    const { p } = await page('sahib@shoomla.az', '/registry/staff');
    await setStubs(p, [{ method: 'DELETE', re: '/v1/employees/', status: 403, body: { error: { code: 'FORBIDDEN_SCOPE', message: 'x' } } }]);
    const confirm = await openDelete(p, 'Elşən Quliyev');
    await confirm.click();
    show('S2 plain 403 toast', await toastAfter(p));
    await p.context().close();
  });
} finally {
  await browser.close();
}
