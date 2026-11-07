// Gate FW-07 round 2 probes (not part of npm run test; run with fw07r2.vitest.mts): app behaviour in states the live mock cannot reach
// (an inventory batch first in FIFO, the system task / legacy task on Sİ-016). Prototype results are measured
// separately with scripts/parity/a3-fw/gate/g2.mjs.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MATERIALS } from '@/mocks/materials';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from '@/test/renderApp';
import { server } from '@/test/server';

const t = i18n.t.bind(i18n);
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;
async function pick(user: ReturnType<typeof renderApp>['user'], combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}
async function openJournal(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  await screen.findByText('Sİ-001');
  return app;
}
async function openComplete(user: ReturnType<typeof renderApp>['user'], docNo: string) {
  await user.click(within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
  await pick(
    user,
    within(dialog).getByRole('combobox', { name: new RegExp(t('fieldWork.complete.assignedBy')) }),
    'Elşən Quliyev',
  );
  return dialog;
}
const useTask = (docNo: string, key: string) => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === docNo ? { ...entry, taskTypeId: `tt-${entry.farmId}-${key}` } : entry,
  );
};
const nameOf = (batch: (typeof db.stockBatches)[number]) =>
  MATERIALS.find((item) => item.id === batch.materialId)!.name;
/** Puts the first f1 inventory batch first in FIFO order; returns [inventory name, first agrochemical name]. */
const inventoryFirst = () => {
  const isAgro = (batch: (typeof db.stockBatches)[number]) =>
    MATERIALS.find((item) => item.id === batch.materialId)?.category === 'AGROCHEMICAL';
  const usable = (batch: (typeof db.stockBatches)[number]) =>
    batch.farmId === 'f1' && batch.inStockMilli > 0 && !batch.isSeedling;
  const other = db.stockBatches.find((batch) => usable(batch) && !isAgro(batch))!;
  db.stockBatches = [other, ...db.stockBatches.filter((batch) => batch !== other)];
  const agro = db.stockBatches.find((batch) => usable(batch) && isAgro(batch))!;
  return [nameOf(other), nameOf(agro)];
};
const picks = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole('combobox', { name: t('fieldWork.complete.materialPick') })
    .map((item) => (item as HTMLInputElement).value);

test('R2-a: first tick on Suvarma, inventory batch first', async () => {
  const [inv, agro] = inventoryFirst();
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  const fert = within(dialog).getByRole('checkbox', { name: /^Suya gübrə \/ dərman qatılıb/ });
  await user.click(fert);
  await waitFor(() => expect(picks(dialog)).toHaveLength(1));
  const first = picks(dialog);
  await user.click(fert);
  await user.click(fert);
  await waitFor(() => expect(picks(dialog)).toHaveLength(1));
  console.log('R2-a', JSON.stringify({ inv, agro, firstTick: first, secondTick: picks(dialog) }));
});

test('R2-b: legacy task planned without fertigation, inventory batch first', async () => {
  const [inv, agro] = inventoryFirst();
  useTask('Sİ-016', 'fertigate');
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await waitFor(() => expect(picks(dialog).length).toBeGreaterThan(0));
  console.log('R2-b', JSON.stringify({ inv, agro, seeded: picks(dialog) }));
});

test('R2-c: system task planned without fertigation: seeded line, options, save, journal row', async () => {
  useTask('Sİ-016', 'fertigation');
  const bodies: unknown[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.endsWith('/complete'))
      void request.clone().json().then((body) => bodies.push(body));
  };
  server.events.on('request:start', on);
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    const dialog = await openComplete(user, 'Sİ-016');
    await within(dialog).findByText(t('fieldWork.complete.fertSysGate'));
    await new Promise((r) => setTimeout(r, 800));
    const seeded = picks(dialog);
    const qty = within(dialog).queryAllByLabelText(t('fieldWork.complete.quantity'));
    let options: string[] = [];
    if (seeded.length) {
      const box = within(dialog).getAllByRole('combobox', { name: t('fieldWork.complete.materialPick') })[0]!;
      await user.click(box);
      options = within(box.parentElement!).queryAllByRole('option').map((o) => o.textContent ?? '');
      await user.keyboard('{Escape}');
    }
    console.log('R2-c open', JSON.stringify({ seeded, qtyInputs: qty.length, options }));
    if (!qty.length) {
      await user.click(within(dialog).getByRole('button', { name: new RegExp(t('fieldWork.complete.addMaterial')) }));
    }
    await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '12');
    await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
    await new Promise((r) => setTimeout(r, 800));
    const reason = within(dialog).queryByLabelText(/səbəb/i);
    if (reason) await user.type(reason, 'gate probe');
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    await waitFor(() => expect(bodies).toHaveLength(1));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const row = rowOf('Sİ-016');
    console.log('R2-c save', JSON.stringify({ fertigation: (bodies[0] as { fertigation?: boolean }).fertigation ?? 'absent', row: row.textContent }));
  } finally {
    server.events.removeListener('request:start', on);
  }
});

test('R2-d: system task, no agrochemical stock: the no-stock text', async () => {
  useTask('Sİ-016', 'fertigation');
  db.stockBatches = db.stockBatches.filter(
    (batch) => MATERIALS.find((item) => item.id === batch.materialId)?.category !== 'AGROCHEMICAL',
  );
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await within(dialog).findByText(t('fieldWork.complete.fertSysNoStock'));
  console.log('R2-d', JSON.stringify({ noStock: true, noMaterial: within(dialog).queryByText(t('fieldWork.complete.noMaterial')) !== null, seeded: picks(dialog) }));
});
