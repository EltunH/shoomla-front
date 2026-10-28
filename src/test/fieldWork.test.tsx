import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/** The default range is the last month from today; clearing it makes the October seed independent of the clock. */
async function openJournal(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  await app.user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  await screen.findByText('Sİ-001');
  return app;
}

test('journal lists pending lines first with the backend wage figures', async () => {
  await openJournal('sahib@shoomla.az');
  const docNos = screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getByText(/^Sİ-/).textContent);
  // Pending first (AN-50), then the newest work date.
  expect(docNos.slice(0, 3)).toEqual(['Sİ-012', 'Sİ-014', 'Sİ-015']);
  // Two parcels share one brigade: the line shows the backend share and the total it was split from.
  const split = within(rowOf('Sİ-010'));
  expect(split.getByText('67,50 ₼')).toBeInTheDocument();
  expect(
    split.getByText(t('fieldWork.splitNote', { total: '135 ₼', count: 2 }), { exact: false }),
  ).toBeInTheDocument();
  expect(within(rowOf('Sİ-008')).getByText(t('fieldWork.monthlyPaid'))).toBeInTheDocument();
});

test('status filter goes to the backend', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.selectOptions(
    screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }),
    'CANCELLED',
  );
  await waitFor(() => expect(screen.queryByText('Sİ-001')).not.toBeInTheDocument());
  expect(screen.getByText('Sİ-006')).toBeInTheDocument();
  // N of the farm's M lines (P:10861): M is the backend total.
  expect(
    screen.getByText(t('fieldWork.journal.counter', { shown: 1, total: 14 })),
  ).toBeInTheDocument();
});

test('plan drawer shows the previewed day wage and creates a pending line', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });

  // 4 × 25 ₼ comes from POST /v1/work-entries/preview, not from the form.
  await waitFor(() => expect(within(drawer).getAllByText('100 ₼')).toHaveLength(2));
  expect(
    within(drawer).getByText(t('fieldWork.plan.wageFooter', { count: 4 })),
  ).toBeInTheDocument();

  await user.selectOptions(
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'tt-f1-mow',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));

  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: t('fieldWork.plan.title') }),
    ).not.toBeInTheDocument(),
  );
  const row = within((await screen.findByText('Ot biçini')).closest('tr')!);
  expect(row.getByText('Ot biçini')).toBeInTheDocument();
  expect(row.getByText(t('fieldWork.status.PENDING'))).toBeInTheDocument();
});

test('completing a harvest shows the backend total and closes the line', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-012')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });

  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '1500');
  expect(
    await within(dialog).findByText(t('fieldWork.complete.harvestTotal', { total: '1 500 kq' })),
  ).toBeInTheDocument();

  // Owner: the wage step needs who assigned and who paid (R-26).
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findAllByText(t('validation.required'))).toHaveLength(2);
  const [assignedBy, paidBy] = within(dialog).getAllByRole('combobox').slice(1);
  await user.selectOptions(assignedBy!, 'emp-f1-1');
  await user.selectOptions(paidBy!, 'u-owner');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));

  await waitFor(() =>
    expect(within(rowOf('Sİ-012')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(within(rowOf('Sİ-012')).getByText('1 500 kq')).toBeInTheDocument();
});

test('a spray spends from a batch: stock sum and dose deviation come from the backend', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-014')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  const quantities = () => within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'));
  const batches = () =>
    within(dialog).getAllByRole('combobox', { name: t('fieldWork.complete.materialPick') });

  // One seeded line from the first batch; while it is empty the no-material gate stays open (P:14756).
  await waitFor(() => expect(batches()).toHaveLength(1));
  expect(within(dialog).getByText(t('fieldWork.complete.noMaterial'))).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '44');

  // Two lines of the same 2,5 L batch: the backend finds the sum over the stock.
  await user.selectOptions(batches()[0]!, 'bt-3');
  await user.type(quantities()[0]!, '2');
  await user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.complete.addMaterial') }),
  );
  await user.selectOptions(batches()[1]!, 'bt-3');
  await user.type(quantities()[1]!, '1');
  expect(await within(dialog).findByText(t('fieldWork.complete.stockBlocked'))).toBeInTheDocument();

  // One line, 0,5 L in 1000 L = 50 ml/100L against a 40 ml/100L norm: +25 % is over the ±20 % limit (R-36).
  await user.click(
    within(dialog).getAllByRole('button', { name: t('fieldWork.complete.removeMaterial') })[1]!,
  );
  await user.clear(quantities()[0]!);
  await user.type(quantities()[0]!, '0,5');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.dose.solution'), { exact: false }),
    '1000',
  );
  expect(
    await within(dialog).findByText(t('fieldWork.dose.threshold', { pct: 20 })),
  ).toBeInTheDocument();
  expect(
    await within(dialog).findByText(/Topaz 100 EC — fakt 50 vs norma 40 ml\/100L \(\+25%\)/),
  ).toBeInTheDocument();
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: new RegExp(t('fieldWork.complete.assignedBy')) }),
    'emp-f1-1',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findByText(t('validation.reasonTooShort'))).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.dose.reason')), 'Güclü sirayət');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));

  await waitFor(() =>
    expect(within(rowOf('Sİ-014')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(within(rowOf('Sİ-014')).getByText(t('fieldWork.flags.dose'))).toBeInTheDocument();
});

test('piece pay: the plan keeps a rate per task, completion pays trees × rate from the backend', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
  await user.selectOptions(
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'tt-f1-mow',
  );
  expect(within(drawer).getByText(t('fieldWork.plan.pieceBad'))).toBeInTheDocument();
  // Monthly staff cannot be paid by the piece (owner rule 2026-10-28).
  expect(within(drawer).getByRole('button', { name: t('fieldWork.monthlyPaid') })).toBeDisabled();
  const name = 'Ot biçini';
  await user.type(
    within(drawer).getByRole('textbox', { name: t('fieldWork.plan.pieceRate', { task: name }) }),
    '0,5',
  );
  expect(within(drawer).queryByText(t('fieldWork.plan.pieceBad'))).not.toBeInTheDocument();
  expect(within(drawer).getByText(t('fieldWork.plan.atCompletion'))).toBeInTheDocument();
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  const planned = within((await screen.findByText(name)).closest('tr')!);
  expect(planned.getByText(t('fieldWork.piece.byPiece'))).toBeInTheDocument();
  expect(planned.getByText('0,50 ₼/cərgə')).toBeInTheDocument();

  // Sİ-015: pruning paid per tree (0,20 ₼), measured in rows; 30 rows / 3 people stays above the norm (R-27).
  await user.click(
    within(rowOf('Sİ-015')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
  expect(await within(dialog).findByText(/30 cərgə × orta .+ ağac ≈ \d+ ağac/)).toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.piece.rows'), { exact: false }),
    '1-30',
  );
  expect(await within(dialog).findByText(/^30 cərgədə \d+ ağac \(dəqiq\)$/)).toBeInTheDocument();
  expect(await within(dialog).findByText(/× 0,20 ₼ = .+ · 3 nəfər → adambaşı/)).toBeInTheDocument();

  // Per worker: the sum differs from the trees, the backend flags it.
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.piece.each') }));
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.workerName')), 'Əli');
  await user.type(within(dialog).getByLabelText(t('fieldWork.piece.quantity')), '5');
  expect(await within(dialog).findByText(/İşçilərin cəmi \(5 ağac\)/)).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.piece.crew') }));

  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: new RegExp(t('fieldWork.complete.assignedBy')) }),
    'emp-f1-1',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-015')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(within(rowOf('Sİ-015')).queryByText(t('fieldWork.piece.byPiece'))).not.toBeInTheDocument();
}, 20_000);

test('a pending plan is cancelled with a reason and stays in the journal', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-011')).getByRole('button', {
      name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
    }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
  expect(await within(dialog).findByText(t('validation.reasonTooShort'))).toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false }),
    'Yağış yağdı',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));

  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.CANCELLED'))).toBeInTheDocument(),
  );
});

test('Operator plans and completes but sees no money and cannot cancel', async () => {
  const { user } = await openJournal('operator@shoomla.az');
  expect(screen.queryByText('67,50 ₼')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }) }),
  ).not.toBeInTheDocument();
  expect(
    within(rowOf('Sİ-011')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  expect(within(drawer).queryByLabelText(t('fieldWork.plan.rate'))).not.toBeInTheDocument();
  // The piece rate is money: the Operator keeps the day wage (3.6.4-rate, Q24).
  expect(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') })).toBeDisabled();
  expect(
    await within(drawer).findByText(t('fieldWork.plan.wageFooter', { count: 4 })),
  ).toBeInTheDocument();
});

test('«tam ölçü» fills the actual with the backend parcel size; rows stay whole and within it', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-011')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  const actual = within(dialog).getByLabelText(t('fieldWork.complete.actual'));

  // The size is the backend's (AN-54): the parcel has 40 rows.
  await user.click(
    within(dialog).getByRole('button', {
      name: t('fieldWork.complete.fillFull.PARCEL', { size: '40 cərgə' }),
    }),
  );
  expect(actual).toHaveValue('40');

  await user.clear(actual);
  await user.type(actual, '41');
  // The block is the preview's answer (QS-071).
  expect(
    await within(dialog).findByText(t('fieldWork.complete.rowsOver.PARCEL', { count: 40 })),
  ).toBeInTheDocument();
  await user.clear(actual);
  await user.type(actual, '4,5');
  expect(await within(dialog).findByText(t('fieldWork.complete.rowsWhole'))).toBeInTheDocument();
});
