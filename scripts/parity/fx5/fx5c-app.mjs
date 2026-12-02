// Group FX5 slice FX5c: the builder's own live run on the app (http://localhost:5173, MSW mock) of the behaviour table
// in docs/inventory/drafts/fx5c-geometry-loss-salary.md. The prototype has no contract-sum cap, no retry key and no
// salary right on delete (inventory «Prototype»), so there is no prototype side. The geometry refusal and the delete
// refusal are the mock's own answers; the size-field placements the mock never names (it names the first size key sent,
// `rowGroups`, and the wizard sends all five) and a failed loss answer are a fetch stub (`window.__stubs`), said in the
// tag. The Mühasib's salary toggle is switched off in the page's own mock module. Nothing here edits a repo file.
// Usage: node scripts/parity/fx5/fx5c-app.mjs [width] [step regex]
import { dialog, go, open, overflow, show, toastAfter, tr, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../gates/ff/wrap.mjs';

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
  // The app's own instance of a mock module: the URL it loaded (Vite adds `?t=`; another URL is another instance).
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
const refusal = (field) => ({
  method: 'PATCH',
  re: '/v1/parcels/f1k2$',
  status: 422,
  body: { error: { code: 'VALIDATION', message: 'x', rule: '3.4.5-amount', details: { field } } },
});

/** «Redaktə» of f1k2, then «Cərgə arası» typed, steps 2 .. 4 unchanged and «Yadda saxla». */
async function editAndSave(p, spacing) {
  await p.getByRole('button', { name: tr('land.detail.edit') }).click();
  await wait(p, 800);
  const d = dialog(p);
  if (spacing) await d.getByLabel(tr('land.wizard.rowSpacing'), { exact: false }).fill(spacing);
  for (const key of ['land.wizard.next', 'land.wizard.next', 'land.wizard.next', 'common.actions.save']) {
    const button = d.getByRole('button', { name: tr(key) });
    await button.waitFor();
    for (let i = 0; i < 20 && !(await button.isEnabled()); i += 1) await wait(p, 200);
    await wait(p, 500);
    await button.click();
    if (key === 'common.actions.save') d.toastsAfterSave = await toastAfter(p);
    await wait(p, 600);
  }
  await wait(p, 800);
  return d;
}
const wizardState = async (p, d, tag) => {
  show(`${tag} active step`, await d.locator('[aria-current="step"]').first().textContent().catch(() => null));
  show(`${tag} Q656 text shown`, await d.getByText(tr('land.errors.geometryAmount')).count());
  show(`${tag} lease text shown`, await d.getByText(tr('land.errors.leaseAmount')).count());
  show(`${tag} rowSpacing aria-invalid`, await d.getByLabel(tr('land.wizard.rowSpacing'), { exact: false }).getAttribute('aria-invalid').catch(() => 'n/a'));
  show(`${tag} toasts after save`, d.toastsAfterSave);
  show(`${tag} overflow`, await overflow(p));
};

try {
  await step('G1 C-2 mock: «Cərgə arası» 1 000 000 000 000 m on leased f1k2', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/orchards/f1k2');
    await clearLog(p);
    const d = await editAndSave(p, '1000000000000');
    const patches = await logOf(p, '^PATCH /v1/parcels/f1k2 ');
    show('G1 PATCH keys', patches.map((line) => Object.keys(bodyOf(line))));
    show('G1 /v1>=400', log.bad);
    await wizardState(p, d, 'G1');
    show('G1 saved rowSpacingCm', await p.evaluate(async () => (await window.__mock('db')).db.parcels.find((x) => x.id === 'f1k2').rowSpacingCm));
    show('G1 console errors', log.errors);
    await p.context().close();
  });

  for (const [tag, field] of [
    ['G2 C-1 stub rowSpacingCm', 'rowSpacingCm'],
    ['G3 C-3 stub sectionLengthsCm', 'sectionLengthsCm'],
    ['G4 C-4 stub leaseFee', 'leaseFee'],
    ['G5 C-5 stub no field', undefined],
  ]) {
    await step(tag, async () => {
      const { p, log } = await page('sahib@shoomla.az', '/orchards/f1k2');
      await setStubs(p, [field ? refusal(field) : { ...refusal('x'), body: { error: { code: 'VALIDATION', message: 'x', rule: '3.4.5-amount' } } }]);
      const d = await editAndSave(p, '');
      await wizardState(p, d, tag.slice(0, 2));
      if (field === 'rowSpacingCm') {
        show(`${tag.slice(0, 2)} rowSpacing error`, await d.getByLabel(tr('land.wizard.rowSpacing'), { exact: false }).evaluate((el) => document.getElementById(`${el.id}-error`)?.textContent ?? null));
      }
      show(`${tag.slice(0, 2)} PATCH sent (stubbed)`, (await logOf(p, '^PATCH /v1/parcels/f1k2 ')).length);
      show(`${tag.slice(0, 2)} console errors`, log.errors);
      await p.context().close();
    });
  }

  const openLoss = async () => {
    const { p, log } = await page('sahib@shoomla.az', '/plantings?parcel=f1k1');
    const panel = p.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await panel.getByRole('button', { name: /Fuji/ }).first().click();
    await wait(p, 400);
    await panel.getByRole('button', { name: tr('plantings.card.loss') }).first().click();
    await wait(p, 800);
    return { p, log, d: dialog(p) };
  };
  const lossStub = { method: 'POST', re: '/v1/plantings/e2/losses$', status: 503, body: { error: { code: 'UNAVAILABLE', message: 'x' } } };
  const l = (key) => tr(`plantings.lossDialog.${key}`);

  await step('L1 C-7 stub: loss answer fails, then «köçür» from the same dialog', async () => {
    const { p, log, d } = await openLoss();
    await clearLog(p);
    await setStubs(p, [lossStub]);
    await d.getByLabel(new RegExp(`^${l('qty')}`)).fill('5');
    await d.getByRole('button', { name: l('submit') }).click();
    show('L1 loss toast', await toastAfter(p));
    await setStubs(p, []);
    await d.getByRole('button', { name: l('modeMove') }).click();
    await d.getByLabel(new RegExp(`^${l('qtyMove')}`)).fill('10');
    await d.getByLabel(new RegExp(`^${l('target').split('{{')[0]}`)).selectOption({ label: 'Alma · 2-ci kvartal' });
    await d.getByLabel(new RegExp(`^${l('targetRows')}`)).fill('3-4');
    await wait(p, 400);
    await d.getByRole('button', { name: l('submitMove') }).click();
    await wait(p, 1200);
    const loss = (await logOf(p, '^POST /v1/plantings/e2/losses'))[0];
    const move = (await logOf(p, '^POST /v1/plantings/e2/moves'))[0];
    show('L1 loss key', loss && bodyOf(loss).clientUuid);
    show('L1 move key', move && bodyOf(move).clientUuid);
    show('L1 keys differ', Boolean(loss && move && bodyOf(loss).clientUuid !== bodyOf(move).clientUuid));
    show('L1 /v1>=400', log.bad);
    show('L1 dialogs open', await p.locator('[role="dialog"]').count());
    show('L1 overflow', await overflow(p));
    show('L1 console errors', log.errors);
    await p.context().close();
  });

  await step('L2 C-6 stub: loss answer fails, the loss again (same key, one loss)', async () => {
    const { p, log, d } = await openLoss();
    await clearLog(p);
    const before = await p.evaluate(async () => (await window.__mock('db')).db.losses.length);
    await setStubs(p, [lossStub]);
    await d.getByLabel(new RegExp(`^${l('qty')}`)).fill('5');
    await d.getByRole('button', { name: l('submit') }).click();
    show('L2 first toast', await toastAfter(p));
    await setStubs(p, []);
    await wait(p, 400);
    await d.getByRole('button', { name: l('submit') }).click();
    await wait(p, 1200);
    const keys = (await logOf(p, '^POST /v1/plantings/e2/losses')).map((line) => bodyOf(line).clientUuid);
    show('L2 keys', keys);
    show('L2 same key', keys.length === 2 && keys[0] === keys[1]);
    show('L2 losses added', (await p.evaluate(async () => (await window.__mock('db')).db.losses.length)) - before);
    show('L2 console errors', log.errors);
    await p.context().close();
  });

  await step('L3 C-12 stub: 409 DUPLICATE on the loss', async () => {
    const { p, log, d } = await openLoss();
    await setStubs(p, [{ ...lossStub, status: 409, body: { error: { code: 'DUPLICATE', message: 'x', details: { field: 'clientUuid' } } } }]);
    await d.getByLabel(new RegExp(`^${l('qty')}`)).fill('5');
    await d.getByRole('button', { name: l('submit') }).click();
    show('L3 toast', await toastAfter(p));
    show('L3 dialogs open', await p.locator('[role="dialog"]').count());
    show('L3 console errors', log.errors);
    await p.context().close();
  });

  const offSalary = (p) =>
    p.evaluate(async () => {
      const { roleMatrixOf } = await window.__mock('roles');
      const row = roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT');
      row.toggles = row.toggles.map((item) =>
        item.module === 'registry' && item.key === 'SET_SALARY' ? { ...item, on: false } : item,
      );
    });
  const deleteStaff = async (p, name) => {
    // The table row at 1280, the card at 390: the name button opens the detail either way.
    // At 390 the card's button name carries the card's other lines after the name.
    await p.getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
    await wait(p, 600);
    await dialog(p).getByRole('button', { name: 'Sil' }).click();
    await wait(p, 800);
    const confirm = dialog(p).getByRole('button', { name: 'Sil' });
    for (let i = 0; i < 20 && !(await confirm.isEnabled()); i += 1) await wait(p, 200);
    await clearLog(p);
    await confirm.click();
    return toastAfter(p);
  };

  await step('S1 C-12 mock: Mühasib without «Maaşı dəyişə bilər» deletes Elşən Quliyev (owed a month)', async () => {
    const { p, log } = await page('muhasib@shoomla.az', '/registry/staff');
    await offSalary(p);
    show('S1 toast', await deleteStaff(p, 'Elşən Quliyev'));
    show('S1 /v1>=400', log.bad);
    show('S1 deleted in mock', await p.evaluate(async () => (await window.__mock('db')).db.deleted.has('emp-f1-1')));
    show('S1 dialogs open', await p.locator('[role="dialog"]').count());
    show('S1 overflow', await overflow(p));
    show('S1 console errors', log.errors);
    await p.context().close();
  });

  await step('S2 C-13 mock: the Sahib deletes Elşən Quliyev', async () => {
    const { p, log } = await page('sahib@shoomla.az', '/registry/staff');
    show('S2 toast', await deleteStaff(p, 'Elşən Quliyev'));
    show('S2 /v1>=400', log.bad);
    show('S2 console errors', log.errors);
    await p.context().close();
  });

  await step('S3 Q657 a mock: Menecer switches Rauf Hüseynov off with a past leave day', async () => {
    const { p, log } = await page('menecer@shoomla.az', '/registry/staff');
    const label = tr('registry.toggleActive').replace('{{name}}', 'Rauf Hüseynov');
    await p.getByRole('switch', { name: label }).first().click();
    await wait(p, 600);
    const d = dialog(p);
    await d.getByLabel(/^İşdən çıxma tarixi/).fill('2026-10-20');
    await d.getByRole('button', { name: 'Deaktiv et' }).click();
    await wait(p, 1000);
    show('S3 text under the date', await d.getByText(tr('registry.catalog.staff.pendingSalary')).count());
    show('S3 /v1>=400', log.bad);
    show('S3 overflow', await overflow(p));
    show('S3 console errors', log.errors);
    await p.context().close();
  });
} finally {
  await browser.close();
}
