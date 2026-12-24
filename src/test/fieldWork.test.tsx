import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { MATERIALS } from '@/mocks/materials';
import { env } from '@/shared/config/env';
import { formatWeight } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { createSessionBridge, useSessionStore } from '@/features/auth';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import { defaultJournalView } from '@/features/field-work/journalView';
import { useJournalViewStore } from '@/features/field-work/store/useJournalViewStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { configureApiAuth, isApiError } from '@/shared/api';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

const t = i18n.t.bind(i18n);

// The season gates read the marks the Sezonlar sort modal writes (one store, AN-141). This file's harvest cases need:
// Golden harvesting with window 01.09–31.10, Fuji «yığım bitdi» on 20.10 with window 25.10–30.11 (2026 apple season).
beforeEach(() => {
  db.seasonMarks.done.set('sz-f1-alma|var-f1-golden', null);
  db.seasonMarks.done.set('sz-f1-alma|var-f1-fuji', '2026-10-20');
  db.seasonMarks.windows.set('f1|var-f1-golden', { from: '09-01', to: '10-31' });
  db.seasonMarks.windows.set('f1|var-f1-fuji', { from: '10-25', to: '11-30' });
});
const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/** Search picker (prototype `mkSel`): focus opens the list, a click on the option picks. */
async function pick(
  user: ReturnType<typeof renderApp>['user'],
  combobox: HTMLElement,
  option: string | RegExp,
) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

/** The default range is the last month from today; clearing it makes the October seed independent of the clock. */
async function openJournal(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  // The page view lives for the session (journal range gate G-1): a second open in one test is already cleared.
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

test('journal lists the lines in the backend order with the backend wage figures', async () => {
  await openJournal('sahib@shoomla.az');
  const docNos = screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getByText(/^Sİ-/).textContent);
  // The backend's order (owner Q539 a, openapi list): the newest work date first, a day's newer plan first.
  expect(docNos.slice(0, 3)).toEqual(['Sİ-015', 'Sİ-014', 'Sİ-012']);
  // Two parcels share one brigade: the line shows the backend share and the total it was split from.
  const split = within(rowOf('Sİ-010'));
  expect(split.getByText('67,50 ₼')).toBeInTheDocument();
  expect(
    split.getByText(t('fieldWork.splitNote', { total: '135 ₼', count: 2, term: 'kvartal' }), {
      exact: false,
    }),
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
    // 28 since the two seeded harvests Sİ-035 / Sİ-036 (gate BG3 G-26).
    screen.getByText(t('fieldWork.journal.counter', { shown: 1, total: 28 })),
  ).toBeInTheDocument();
});

test('plan drawer shows the previewed day wage and creates a pending line', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });

  // 4 × 25 ₼ comes from POST /v1/work-entries/preview, not from the form.
  await waitFor(() => expect(within(drawer).getAllByText('100 ₼')).toHaveLength(2));
  expect(
    within(drawer).getByText(t('fieldWork.plan.wageFooter', { heads: 4 })),
  ).toBeInTheDocument();

  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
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

test('FF-X-1: the Operator sees the plan preview day wage, as in the journal (owner Q540 a)', async () => {
  const { user } = await openJournal('operator@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  // The footer total: 4 × 25 ₼ from the preview, without the money toggle. The line total sits with the rate input,
  // which needs «Günlük haqqı dəyişə bilər» (Q456 b), so the Operator has none.
  await waitFor(() => expect(within(drawer).getAllByText('100 ₼')).toHaveLength(1));
  expect(
    within(drawer).getByText(t('fieldWork.plan.wageFooter', { heads: 4 })),
  ).toBeInTheDocument();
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
  await pick(user, assignedBy!, 'Elşən Quliyev');
  await pick(user, paidBy!, 'Elçin Şəfa (siz)');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));

  await waitFor(() =>
    expect(within(rowOf('Sİ-012')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  // The backend's journal row has no harvest lines (b3.md R-8): FAKT carries the total, the detail the split.
  expect(rowOf('Sİ-012').textContent).toContain(formatWeight(1_500_000));
});

// The longest flow of the file (two pickers, batches, dose rows): ~5 s under the parallel suite; it runs on the
// global 15 s test timeout (a 10 s override here was lower than the global one and failed on a busy machine).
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
  await pick(user, batches()[0]!, /^Topaz 100 EC — 2,50 L/);
  await user.type(quantities()[0]!, '2');
  await user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.complete.addMaterial') }),
  );
  await pick(user, batches()[1]!, /^Topaz 100 EC — 2,50 L/);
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
  // The tank count goes with the completion, so the detail's dose line names it (P:15242 `tankN`, B19b B-18).
  await user.type(within(dialog).getByLabelText(t('fieldWork.dose.tanks'), { exact: false }), '4');
  expect(
    await within(dialog).findByText(t('fieldWork.dose.threshold', { pct: 20 })),
  ).toBeInTheDocument();
  expect(
    await within(dialog).findByText(/Topaz 100 EC — fakt 50 vs norma 40 ml\/100L \(\+25%\)/),
  ).toBeInTheDocument();
  await pick(
    user,
    within(dialog).getByRole('combobox', { name: new RegExp(t('fieldWork.complete.assignedBy')) }),
    'Elşən Quliyev',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
  // No recommendation is linked to Sİ-014: its reason is asked too (owner Q713 a, AV1).
  await user.type(within(dialog).getByLabelText(t('fieldWork.agronomy.reason')), 'Təcili sirayət');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findByText(t('validation.reasonTooShort'))).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.dose.reason')), 'Güclü sirayət');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));

  await waitFor(() =>
    expect(within(rowOf('Sİ-014')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(within(rowOf('Sİ-014')).getByText(t('fieldWork.flags.dose'))).toBeInTheDocument();
  expect(db.workEntries.find((entry) => entry.docNo === 'Sİ-014')?.doseDeviation).toMatchObject({
    tankCount: 4,
  });
});

test('piece pay: the plan keeps a rate per task, completion pays trees × rate from the backend', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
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
  // The task name also stands in the open drawer's piece rate row: read the journal once it closed.
  await waitFor(() => expect(drawer).not.toBeInTheDocument());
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
  await pick(
    user,
    within(dialog).getByRole('combobox', { name: new RegExp(t('fieldWork.complete.assignedBy')) }),
    'Elşən Quliyev',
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
  const submit = within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') });
  const reason = within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false });
  // Grey until a reason of 3+, like the prototype (P:14633).
  expect(submit).toBeDisabled();
  await user.type(reason, 'Ya');
  expect(submit).toBeDisabled();
  await user.type(reason, 'ğış yağdı');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));

  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.CANCELLED'))).toBeInTheDocument(),
  );
});

// The Operator's cancel (owner FW-19) is tested in fieldWorkRoles.test.tsx «FW-19b».
test('Operator plans and completes and sees the wage share, not the piece rate (owner §30 Q2 = b, Q540 a)', async () => {
  const { user } = await openJournal('operator@shoomla.az');
  // The backend sends the wage share to the Operator too (openapi `wageShare`, BW8g1 G1-18).
  expect(within(rowOf('Sİ-010')).getByText('67,50 ₼')).toBeInTheDocument();
  expect(
    within(rowOf('Sİ-011')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  expect(within(drawer).queryByLabelText(t('fieldWork.plan.rate'))).not.toBeInTheDocument();
  // The piece rate is money: the Operator keeps the day wage (3.6.4-rate, Q24).
  expect(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') })).toBeDisabled();
  expect(
    await within(drawer).findByText(t('fieldWork.plan.wageFooter', { heads: 4 })),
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
      name: t('fieldWork.complete.fillFull.PARCEL', { ...BASE_TERMS, size: '40 cərgə' }),
    }),
  );
  expect(actual).toHaveValue('40');

  await user.clear(actual);
  await user.type(actual, '41');
  // The block is the preview's answer (QS-071).
  expect(
    await within(dialog).findByText(
      t('fieldWork.complete.rowsOver.PARCEL', { ...BASE_TERMS, count: 40 }),
    ),
  ).toBeInTheDocument();
  await user.clear(actual);
  await user.type(actual, '4,5');
  expect(await within(dialog).findByText(t('fieldWork.complete.rowsWhole'))).toBeInTheDocument();
});

// ---- 15e-1 machinery: busy warning, implement rule, motor-hours, fuel (FIELD_WORK_SPEC 11) ----

test('plan drawer: the machine busy warning comes from the preview; an implement alone blocks the save', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const machine = await within(drawer).findByLabelText(t('fieldWork.machine.machine'), {
    exact: false,
  });
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );

  // Implement without the tractor: amber banner; the save stops before the backend and moves the focus to the
  // banner (P:13990).
  await user.selectOptions(
    within(drawer).getByLabelText(t('fieldWork.machine.implement'), { exact: false }),
    'mc-f1-sprayer',
  );
  const banner = within(drawer).getByRole('alert');
  expect(banner).toHaveTextContent(t('fieldWork.machine.noTractor'));
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  expect(banner).toHaveFocus();
  expect(screen.getByRole('dialog', { name: t('fieldWork.plan.title') })).toBeInTheDocument();

  // The MTZ-82 is on two pending lines (Sİ-011, Sİ-014): the list is the backend's (AN-65).
  await user.selectOptions(machine, 'mc-f1-mtz82');
  expect(
    await within(drawer).findByText(
      /^Belarus MTZ-82 bitməmiş işdədir: Sİ-011 · Budama · 26\.10\.2026; Sİ-014 · Dərmanlama · 27\.10\.2026\./,
    ),
  ).toBeInTheDocument();
  expect(within(drawer).queryByText(t('fieldWork.machine.noTractor'))).not.toBeInTheDocument();
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: t('fieldWork.plan.title') }),
    ).not.toBeInTheDocument(),
  );
});

test('plan drawer: the busy warning does not wait for a complete brigade', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  // No head count: the wage preview has nothing to compute, the busy check still runs (AN-65).
  await user.clear(within(drawer).getByLabelText(t('fieldWork.plan.headcount')));
  await user.selectOptions(
    await within(drawer).findByLabelText(t('fieldWork.machine.machine'), { exact: false }),
    'mc-f1-mtz82',
  );
  expect(
    await within(drawer).findByText(/^Belarus MTZ-82 bitməmiş işdədir: Sİ-011 · Budama/),
  ).toBeInTheDocument();
  expect(
    within(drawer).getByText(t('fieldWork.plan.wageFooter', { heads: 0 })),
  ).toBeInTheDocument();
});

test('plan drawer: a locked period (423 R-52) gives the prototype toast with the lock date', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'LOCKED',
            message: 'Period locked',
            rule: 'R-52',
            details: { farmId: 'f1', lockDate: '2026-10-31', field: 'businessDate' },
          },
        },
        { status: 423 },
      ),
    ),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await screen.findByText(
      t('common.errors.periodLocked', { farm: 'Quba Bağı', date: '31.10.2026' }),
    ),
  ).toBeInTheDocument();
});

/** Opens «Tamamla» on a pending line and fills the fact and the wage step (PAYABLE). */
async function openComplete(user: ReturnType<typeof renderApp>['user'], docNo: string) {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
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

test('the «Tamamla» dialog opens without a React prop warning (S2 gate no-material G-1, `controlSize`)', async () => {
  const errors = vi.spyOn(console, 'error');
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    await openComplete(user, 'Sİ-011');
    const props = errors.mock.calls.filter((call) =>
      String(call[0]).includes('React does not recognize'),
    );
    expect(props).toEqual([]);
  } finally {
    errors.mockRestore();
  }
});

test('completing a machine line writes motor-hours and fuel; the detail shows the TEXNİKA rows', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-011');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
      exact: false,
    }),
    '6,5',
  );
  // Two tanks: the select is offered; the first tank and its balance are the backend's (B-9).
  expect(
    await within(dialog).findByRole('combobox', { name: t('fieldWork.machine.tank') }),
  ).toHaveValue('tk-f1-main');
  expect(
    await within(dialog).findByText(
      t('fieldWork.machine.fuelBalance', {
        ...BASE_TERMS,
        tank: 'Əsas çən',
        balance: '500 L',
        docNo: 'Sİ-011',
      }),
    ),
  ).toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.machine.fuel'), { exact: false }),
    '20',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );

  await user.click(
    within(rowOf('Sİ-011')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-011' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-011/ });
  expect(within(detail).getByText(t('fieldWork.detail.machineTitle'))).toBeInTheDocument();
  expect(
    within(detail).getByText(
      // Shared number format: two decimals once there is a fraction («2,50 L», VISUAL_DIFF).
      t('fieldWork.detail.machineHours', { name: 'Belarus MTZ-82', hours: '6,50' }),
    ),
  ).toBeInTheDocument();
  // 20 L of the 1,10 ₼ purchase (FIFO) is the backend's value (AN-67); YN-001 .. YN-013 are the seed (mocks/fuel.ts).
  expect(
    within(detail).getByText(
      t('fieldWork.detail.fuelLineValue', { litres: '20 L', docNo: 'YN-014', value: '22 ₼' }),
    ),
  ).toBeInTheDocument();
});

test('fuel over the tank balance is refused by the backend; motor-hours over 24 h come back on the field', async () => {
  const completes: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.endsWith('/complete')) completes.push(request.url);
  };
  server.events.on('request:start', onRequest);
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    const dialog = await openComplete(user, 'Sİ-011');
    const hours = within(dialog).getByLabelText(
      t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }),
      { exact: false },
    );
    const litres = await within(dialog).findByLabelText(t('fieldWork.machine.fuel'), {
      exact: false,
    });
    await user.type(hours, '2');
    await user.type(litres, '600');
    // «Əsas çən» holds 500 L: the preview says short (AN-66); the save asks the backend, which refuses it (409 R-47,
    // Q29), because the preview may be older than a purchase (sync BS4 D1).
    expect(await within(dialog).findByText(t('fieldWork.machine.fuelOver'))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    await waitFor(() => expect(completes).toHaveLength(1));
    expect(await within(dialog).findByText(t('fieldWork.machine.fuelOver'))).toBeInTheDocument();

    await user.clear(hours);
    await user.type(hours, '25');

    await user.clear(litres);
    await user.type(litres, '20');
    await waitFor(() =>
      expect(within(dialog).queryByText(t('fieldWork.machine.fuelOver'))).not.toBeInTheDocument(),
    );
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    // 422 3.12.5-hours: the backend caps a line at 24 h (Q31); the message goes under the field.
    expect(
      await within(dialog).findByText(t('fieldWork.machine.hoursInvalid')),
    ).toBeInTheDocument();
    expect(completes).toHaveLength(2);
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('a farm without a fuel tank shows the no-tank note instead of the litres field', async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  await user.click(
    within((await screen.findByText('Sİ-013')).closest('tr')!).getByRole('button', {
      name: t('fieldWork.journal.complete'),
    }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  expect(await within(dialog).findByText(t('fieldWork.machine.noTank'))).toBeInTheDocument();
  expect(
    within(dialog).queryByLabelText(t('fieldWork.machine.fuel'), { exact: false }),
  ).not.toBeInTheDocument();
  expect(
    within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-892' }), {
      exact: false,
    }),
  ).toBeInTheDocument();
});

// ---- 15e-2 driver and driver pay (AN-63, AN-64) ----

test('plan drawer: a machine brings its card driver, who leaves the monthly staff', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  // A monthly line naming the MTZ-82 driver and the brigadier.
  await user.click(within(drawer).getByRole('button', { name: t('fieldWork.monthlyPaid') }));
  await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.pickNames') }));
  await user.click(within(drawer).getByRole('button', { name: 'Elşən Quliyev' }));
  await user.click(within(drawer).getByRole('button', { name: 'Elnur Məmmədov' }));
  // The names button toggles the picker shut.
  await user.click(
    within(drawer).getByRole('button', { name: 'Elşən Quliyev, Elnur Məmmədov', expanded: true }),
  );
  // No machine, no driver select (P:13974).
  expect(
    within(drawer).queryByLabelText(t('fieldWork.machine.driver'), { exact: false }),
  ).not.toBeInTheDocument();

  await user.selectOptions(
    await within(drawer).findByLabelText(t('fieldWork.machine.machine'), { exact: false }),
    'mc-f1-mtz82',
  );
  const driver = within(drawer).getByLabelText(t('fieldWork.machine.driver'), { exact: false });
  expect(driver).toHaveValue('emp-f1-3');
  expect(
    within(driver).getByRole('option', {
      name: t('fieldWork.machine.driverHourly', { name: 'Elnur Məmmədov', rate: '8' }),
    }),
  ).toBeInTheDocument();
  expect(
    within(driver).getByRole('option', {
      name: t('fieldWork.machine.driverDaily', { name: 'Kamran Əliyev', rate: '40' }),
    }),
  ).toBeInTheDocument();
  // Not counted twice (S6:179): the driver left the monthly line...
  expect(within(drawer).getByRole('button', { name: 'Elşən Quliyev' })).toBeInTheDocument();
  // ...and is back on it once someone else drives.
  await user.selectOptions(driver, 'emp-f1-4');
  expect(
    within(drawer).getByRole('button', { name: 'Elşən Quliyev, Elnur Məmmədov' }),
  ).toBeInTheDocument();
  await user.selectOptions(driver, 'emp-f1-3');
  expect(within(drawer).getByRole('button', { name: 'Elşən Quliyev' })).toBeInTheDocument();

  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() => expect(drawer).not.toBeInTheDocument());
  const row = (await screen.findByText('Ot biçini')).closest('tr')!;
  const docNo = within(row).getByText(/^Sİ-/).textContent;
  await user.click(
    within(row).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  const detail = await screen.findByRole('dialog', { name: new RegExp(docNo) });
  expect(within(detail).getByText(t('fieldWork.detail.driverRow'))).toBeInTheDocument();
  expect(within(detail).getByText('Elnur Məmmədov')).toBeInTheDocument();
  // The plan went out without the driver in the monthly staff.
  expect(within(detail).getByText('Elşən Quliyev')).toBeInTheDocument();
});

test('plan drawer: a 422 for the driver in the monthly staff gets its own message', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'The driver is also in the monthly staff',
            // The backend's rule and field (BE work-plan.service.ts:481, BW8g2): the row's driver.
            rule: '3.6.5-driver',
            details: { field: 'entries[0].driverId' },
          },
        },
        { status: 422 },
      ),
    ),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  // A driver goes only with a machine (P:14037): the error stands under «Sürücü».
  await user.selectOptions(
    await within(drawer).findByLabelText(t('fieldWork.machine.machine'), { exact: false }),
    'mc-f1-mtz82',
  );
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await within(drawer).findByText(t('fieldWork.plan.errors.driverInStaff')),
  ).toBeInTheDocument();
});

test('complete: the hourly driver pay comes from the preview; the detail shows the driver row', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-011');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
      exact: false,
    }),
    '6,5',
  );
  // 6,5 motor-hours × 8 ₼ is the backend's figure (AN-64).
  expect(await within(dialog).findByText(/^Sürücü haqqı: 52\s₼$/)).toBeInTheDocument();
  expect(within(dialog).getByText(/Elnur Məmmədov · 8\s₼\/motor-saat\./)).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );

  await user.click(
    within(rowOf('Sİ-011')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-011' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-011/ });
  expect(
    within(detail).getByText(
      // The backend keeps the pay, not the rate (b3.md R-3).
      t('fieldWork.detail.driverHoursAmount', {
        name: 'Elnur Məmmədov',
        hours: '6,50',
        amount: '52 ₼',
      }),
    ),
  ).toBeInTheDocument();
});

test('complete: a day-wage driver already charged that day gets the day-done box, no pay', async () => {
  // Another line of the same day already wrote the day wage of the driver (P:15000).
  const spray = db.workEntries.find((item) => item.docNo === 'Sİ-014')!;
  db.workEntries = [
    ...db.workEntries,
    {
      ...spray,
      id: 'we-charged',
      docNo: 'Sİ-099',
      status: 'COMPLETED',
      driverPay: {
        mode: 'DAILY',
        rate: 4000,
        hoursMilli: null,
        amount: 4000,
        financeDocNo: 'MS-099',
      },
    },
  ];
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-014')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  expect(
    await within(dialog).findByText(
      t('fieldWork.machine.driverDayDone', { name: 'Kamran Əliyev' }),
    ),
  ).toBeInTheDocument();
  expect(within(dialog).queryByText(/^Sürücü haqqı/)).not.toBeInTheDocument();
});

test('Q27 b: a role without money sees the driver pay amount but no rate (owner 2026-11-08)', async () => {
  type PreviewAnswer = {
    data: { driverPay: { hoursMilli: number | null; amount: number | null } | null };
  };
  const answers: PreviewAnswer[] = [];
  // MSW listeners return void: the body is read in a promise the listener does not hand back.
  const onResponse = ({ request, response }: { request: Request; response: Response }) => {
    if (request.url.endsWith('/complete-preview')) {
      void response
        .clone()
        .json()
        .then((body) => answers.push(body as PreviewAnswer));
    }
  };
  server.events.on('response:mocked', onResponse);
  try {
    const { user } = await openJournal('operator@shoomla.az');
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    await user.selectOptions(
      await within(drawer).findByLabelText(t('fieldWork.machine.machine'), { exact: false }),
      'mc-f1-mtz82',
    );
    const driver = within(drawer).getByLabelText(t('fieldWork.machine.driver'), { exact: false });
    expect(
      within(driver).getByRole('option', {
        name: t('fieldWork.machine.driverHourlyMasked', { name: 'Elnur Məmmədov' }),
      }),
    ).toBeInTheDocument();
    expect(
      within(driver).getByRole('option', {
        name: t('fieldWork.machine.driverDailyMasked', { name: 'Kamran Əliyev' }),
      }),
    ).toBeInTheDocument();
    await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));
    // A machine was picked: «Ləğv et» asks first (owner Q717 a, Q720 a; OB9a).
    await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));

    // Sİ-007: the detail leaves a driver's pay out without the money right (b3.md R-10), the hours stay.
    await user.click(
      within(rowOf('Sİ-007')).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-007' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-007/ });
    expect(
      await within(detail).findByText(
        t('fieldWork.detail.driverHoursMasked', { name: 'Elnur Məmmədov', hours: '6,50' }),
      ),
    ).toBeInTheDocument();
    expect(within(detail).queryByText(/× 8/)).not.toBeInTheDocument();
    await user.click(within(detail).getByRole('button', { name: t('common.actions.close') }));

    await user.click(
      within(rowOf('Sİ-011')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
        exact: false,
      }),
      '6,5',
    );
    await waitFor(() =>
      expect(answers.some((answer) => answer.data.driverPay?.hoursMilli === 6500)).toBe(true),
    );
    expect(answers.at(-1)?.data.driverPay?.amount).toBe(5_200);
    const box = await within(dialog).findByText(/^Sürücü haqqı/);
    expect(box.closest('p')).toHaveTextContent(
      `Sürücü haqqı: ${formatMoney(5_200)} — Elnur Məmmədov. İşçiyə borc (veriləcək) yazılır`.replaceAll(
        String.fromCharCode(160),
        ' ',
      ),
    );
    expect(box.closest('p')).not.toHaveTextContent('motor-saat');
  } finally {
    server.events.removeListener('response:mocked', onResponse);
  }
});

// ---- 15e-3 irrigation water fact (AN-68, AN-69) ----

test('irrigation completion needs the hours; the lake defaults to the one serving the parcel', async () => {
  // f1k1 irrigated by the second lake: the default is the parcel's lakeId, not the first lake (P:14970).
  db.parcels = db.parcels.map((parcel) =>
    parcel.id === 'f1k1' ? { ...parcel, lakeId: 'lake-f1-2' } : parcel,
  );
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  const lake = within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') });
  await waitFor(() => expect(lake).toHaveValue('lake-f1-2'));
  // Only the serving lake is marked (P:14973).
  expect(
    within(lake).getByRole('option', {
      name: t('fieldWork.water.lakeServing', { ...BASE_TERMS, name: 'Göl №2' }),
    }),
  ).toBeInTheDocument();
  expect(within(lake).getByRole('option', { name: 'Göl №1' })).toBeInTheDocument();
  expect(
    within(lake).getByRole('option', { name: t('fieldWork.water.noLake') }),
  ).toBeInTheDocument();

  // No hours: the submit stops with the amber warning (P:14978, P:15037).
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findByText(t('fieldWork.water.hoursMissing'))).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: t('fieldWork.complete.title') })).toBeInTheDocument();

  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  // The fact is part of the completion (owner Q538 b, FX2): the row shows it with the completed line.
  expect(
    await within(rowOf('Sİ-016')).findByText(
      t('fieldWork.water.line', { lake: 'Göl №2', hours: '4' }),
    ),
  ).toBeInTheDocument();
});

// Flipped in FX2 (owner Q538 b, backend cdf4568): the fact goes inside the completion; a refused lake keeps the dialog.
test('irrigation completion: «Göl yoxdur» goes out as `waterLakeId: null` in the completion; a lake refusal keeps the dialog (Q538 b)', async () => {
  const completes: Record<string, unknown>[] = [];
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries/:id/complete`, async ({ request }) => {
      completes.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'Rejected',
            rule: '3.10.5-fk',
            details: { field: 'waterLakeId' },
          },
        },
        { status: 422 },
      );
    }),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  const lake = within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') });
  await waitFor(() => expect(lake).toBeEnabled());
  await user.selectOptions(lake, 'none');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  // The refused lake says so under the select; the line stays pending.
  expect(await within(dialog).findByText(t('fieldWork.water.rejected'))).toBeInTheDocument();
  expect(completes).toHaveLength(1);
  expect(completes[0]).toMatchObject({ waterHoursMilli: 4000, waterLakeId: null });
  expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.PENDING'))).toBeInTheDocument();
});

test('detail: a correction keeps the untouched hours and a lake no longer offered', async () => {
  // Sİ-017 written on a lake that has since left the options, with hours that do not round to 2 decimals. FX2: the row
  // names the lake by id only (backend cdf4568); a lake the lakes read no longer lists has no name («—»).
  db.workEntries = db.workEntries.map((item) =>
    item.docNo === 'Sİ-017' ? { ...item, water: { lakeId: 'lake-gone', hoursMilli: 4_125 } } : item,
  );
  const bodies: { waterLakeId: string | null; waterHoursMilli: number }[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'PUT' && request.url.endsWith('/water')) {
      void request
        .clone()
        .json()
        .then((body) =>
          bodies.push(body as { waterLakeId: string | null; waterHoursMilli: number }),
        );
    }
  };
  server.events.on('request:start', onRequest);
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(
      within(rowOf('Sİ-017')).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-017' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-017/ });
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.correct') }));
    // Raw input string, unrounded (4125 -> «4,125»); the stored lake stays picked, labelled as unavailable.
    expect(within(detail).getByLabelText(t('fieldWork.water.hours'))).toHaveValue('4,125');
    const lake = within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') });
    await waitFor(() => expect(lake).toHaveValue('lake-gone'));
    expect(
      within(lake).getByRole('option', {
        name: t('fieldWork.water.lakeUnavailable', { name: '—' }),
      }),
    ).toBeInTheDocument();
    await user.type(within(detail).getByLabelText(t('fieldWork.water.reason')), 'Göl yoxlanılır');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    // The mock refuses the foreign lake (3.10.5-fk): the message is on the lake, not the hours.
    expect(await within(detail).findByText(t('fieldWork.water.rejected'))).toBeInTheDocument();
    expect(within(detail).queryByText(t('fieldWork.water.hoursMissing'))).not.toBeInTheDocument();
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ waterLakeId: 'lake-gone', waterHoursMilli: 4_125 });
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('journal: the water line under the fact, «Su yazılmayıb» for an irrigation without it', async () => {
  await openJournal('sahib@shoomla.az');
  expect(
    within(rowOf('Sİ-017')).getByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '4' })),
  ).toBeInTheDocument();
  expect(within(rowOf('Sİ-018')).getByText(t('fieldWork.water.missing'))).toBeInTheDocument();
  // Cancelled and pending irrigation lines carry no water line.
  expect(within(rowOf('Sİ-006')).queryByText(t('fieldWork.water.missing'))).not.toBeInTheDocument();
  expect(within(rowOf('Sİ-016')).queryByText(t('fieldWork.water.missing'))).not.toBeInTheDocument();
});

test('detail: the water fact is written, then corrected with a reason', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-018')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-018' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-018/ });
  expect(
    within(detail).getByText(t('fieldWork.water.missingDetail', BASE_TERMS)),
  ).toBeInTheDocument();

  await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
  const lake = within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') });
  await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
  // A first fact needs no reason (P:15142).
  expect(within(detail).queryByText(t('fieldWork.water.correctWarning'))).not.toBeInTheDocument();
  await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
  expect(await within(detail).findByText(t('fieldWork.water.hoursMissing'))).toBeInTheDocument();
  await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '3');
  await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
  expect(await screen.findByText(t('fieldWork.water.saved'))).toBeInTheDocument();
  expect(
    within(detail).getByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '3' })),
  ).toBeInTheDocument();

  // Correcting the written fact asks for a reason (Q30); the backend repeats the rule.
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.correct') }));
  expect(within(detail).getByText(t('fieldWork.water.correctWarning'))).toBeInTheDocument();
  const hours = within(detail).getByLabelText(t('fieldWork.water.hours'));
  expect(hours).toHaveValue('3');
  await user.clear(hours);
  await user.type(hours, '5');
  await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
  expect(await within(detail).findByText(t('validation.reasonTooShort'))).toBeInTheDocument();
  await user.type(within(detail).getByLabelText(t('fieldWork.water.reason')), 'Saat səhv yazılıb');
  await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
  expect(
    await within(detail).findByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '5' })),
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(
      within(rowOf('Sİ-018')).getByText(t('fieldWork.water.line', { lake: 'Göl №1', hours: '5' })),
    ).toBeInTheDocument(),
  );
});

test('Baxış reads the water fact but cannot write it', async () => {
  const { user } = await openJournal('baxis@shoomla.az');
  await user.click(
    within(rowOf('Sİ-018')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-018' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-018/ });
  expect(
    within(detail).getByText(t('fieldWork.water.missingDetail', BASE_TERMS)),
  ).toBeInTheDocument();
  expect(
    within(detail).queryByRole('button', { name: t('fieldWork.water.write') }),
  ).not.toBeInTheDocument();
});

/** Owner wage step (R-26): who assigned and who paid. */
async function pickWagePersons(
  user: Awaited<ReturnType<typeof openJournal>>['user'],
  dialog: HTMLElement,
) {
  await pick(
    user,
    within(dialog).getByLabelText(t('fieldWork.complete.assignedBy'), { exact: false }),
    'Elşən Quliyev',
  );
  await pick(
    user,
    within(dialog).getByLabelText(t('fieldWork.complete.paidBy'), { exact: false }),
    'Elçin Şəfa (siz)',
  );
}

test('a line dated in a closed season asks the reason in the note (R-07f)', async () => {
  const bodies: { lateReason?: string }[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.url.endsWith('/complete')) {
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body as { lateReason?: string }));
    }
  };
  server.events.on('request:start', onRequest);
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(
      within(rowOf('Sİ-025')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
    // The preview names the closed 2025 apple season before anything is typed.
    expect(
      await within(dialog).findByText(
        t('fieldWork.season.lateMsg', {
          date: '20.12.2025',
          product: 'Alma',
          start: '01.01.2025',
          end: '31.12.2025',
        }),
      ),
    ).toBeInTheDocument();
    // 10 rows for 2 heads: at the norm median, so R-27 stays out of the way.
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
    await pickWagePersons(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    expect(
      await within(dialog).findByText(t('fieldWork.season.lateReasonMissing')),
    ).toBeInTheDocument();
    expect(bodies).toHaveLength(0);

    await user.type(
      within(dialog).getByLabelText(t('fieldWork.complete.note'), { exact: false }),
      'Unudulmuş budama',
    );
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    await waitFor(() =>
      expect(
        within(rowOf('Sİ-025')).getByText(t('fieldWork.status.COMPLETED')),
      ).toBeInTheDocument(),
    );
    expect(bodies[0]?.lateReason).toBe('Unudulmuş budama');
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('a 422 R-07f before the preview answered lands under the note', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries/:id/complete-preview`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-025')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(
    await within(dialog).findByText(t('fieldWork.season.lateReasonMissing')),
  ).toBeInTheDocument();
  expect(
    within(dialog).getByText(t('fieldWork.season.lateServer', { date: '20.12.2025' })),
  ).toBeInTheDocument();
});

test('a harvest of a variety marked «yığım bitdi» needs a reason; the window is a warning only', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  // Control: Golden on Sİ-012 is neither done nor outside its window.
  await user.click(
    within(rowOf('Sİ-012')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  let dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '100');
  await within(dialog).findByText(t('fieldWork.complete.harvestTotal', { total: '100 kq' }));
  expect(within(dialog).queryByText(/yığım pəncərəsindən kənardır/)).not.toBeInTheDocument();
  expect(within(dialog).queryByLabelText(t('fieldWork.season.doneReason'))).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
  // The typed kg: «Bağla» asks first (owner Q717 a, Q720 a; OB9a).
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));

  await user.click(
    within(rowOf('Sİ-024')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '800');
  expect(
    await within(dialog).findByText(t('fieldWork.season.doneMsg', { sorts: 'Fuji' })),
  ).toBeInTheDocument();
  expect(
    within(dialog).getByText(
      t('fieldWork.season.windowMsg', { date: '24.10.2026', sorts: 'Fuji' }),
    ),
  ).toBeInTheDocument();
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(
    await within(dialog).findByText(t('fieldWork.season.doneReasonMissing')),
  ).toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.season.doneReason')),
    'Gec yetişən meyvə toplandı',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-024')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
});

test('a harvest inside the PHI waiting time asks a reason and gets the journal chip (R-30)', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-026')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  // Topaz sprayed on f1k3 on 21.10 with 14 days: the backend names the safe day.
  expect(
    await within(dialog).findByText(
      t('fieldWork.phi.warn', {
        ...BASE_TERMS,
        name: 'Topaz 100 EC',
        sprayed: '21.10.2026',
        days: 14,
        safe: '04.11.2026',
      }),
    ),
  ).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '700');
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findByText(t('fieldWork.phi.reasonMissing'))).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.phi.reason')), 'Yalnız şirəyə gedir');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-026')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  expect(
    within(rowOf('Sİ-026')).getByRole('button', { name: t('fieldWork.flags.phi') }),
  ).toBeInTheDocument();
});

test('PHI never blocks (owner Z-11 b): a 423 on the completion is the period lock, the line stays open', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries/:id/complete`, () =>
      HttpResponse.json(
        { error: { code: 'LOCKED', message: 'Locked', rule: 'R-52' } },
        { status: 423 },
      ),
    ),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-026')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '700');
  await user.type(
    await within(dialog).findByLabelText(t('fieldWork.phi.reason')),
    'Yalnız şirəyə gedir',
  );
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(
    await screen.findByText(t('fieldWork.complete.locked', { date: '26.10.2026' })),
  ).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
});

test('the PHI filter goes to the backend and the Sahib resolves and reopens the lot', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.selectOptions(
    screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }),
    'PHI',
  );
  await waitFor(() => expect(screen.queryByText('Sİ-001')).not.toBeInTheDocument());
  await user.click(within(rowOf('Sİ-027')).getByRole('button', { name: t('fieldWork.flags.phi') }));
  const detail = await screen.findByRole('dialog', { name: /Sİ-027/ });
  expect(within(detail).getByText(/Yalnız şirəyə gedir, MRL analizi edilib/)).toBeInTheDocument();

  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolve') }));
  await user.type(within(detail).getByLabelText(t('fieldWork.phi.resolveReason')), 'atıl');
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') }));
  expect(within(detail).getByText(t('fieldWork.phi.reasonShort'))).toBeInTheDocument();
  await user.type(
    within(detail).getByLabelText(t('fieldWork.phi.resolveReason')),
    'dı, partiya ayrıca satıldı',
  );
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') }));
  expect(await screen.findByText(t('fieldWork.phi.resolved'))).toBeInTheDocument();
  expect(
    within(detail).getByText(/HƏLL EDİLDİ: atıldı, partiya ayrıca satıldı/),
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(within(rowOf('Sİ-027')).getByText(t('fieldWork.flags.phiResolved'))).toBeInTheDocument(),
  );

  // «Geri al» asks first (owner rule 2026-10-29); closing the question keeps the resolution.
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.undo') }));
  const confirm = await screen.findByRole('dialog', {
    name: t('fieldWork.phi.undoTitle', { docNo: 'Sİ-027' }),
  });
  await user.click(within(confirm).getByRole('button', { name: t('common.actions.cancel') }));
  expect(within(detail).getByText(/HƏLL EDİLDİ/)).toBeInTheDocument();
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.undo') }));
  await user.click(
    within(
      await screen.findByRole('dialog', {
        name: t('fieldWork.phi.undoTitle', { docNo: 'Sİ-027' }),
      }),
    ).getByRole('button', { name: t('fieldWork.phi.undo') }),
  );
  expect(await screen.findByText(t('fieldWork.phi.undone'))).toBeInTheDocument();
  await waitFor(() =>
    expect(within(rowOf('Sİ-027')).getByText(t('fieldWork.flags.phi'))).toBeInTheDocument(),
  );
});

test('Q37 b: the Menecer resolves a PHI lot too (owner 2026-11-08; prototype Sahib only P:15306)', async () => {
  const { user } = await openJournal('menecer@shoomla.az');
  await user.click(within(rowOf('Sİ-027')).getByRole('button', { name: t('fieldWork.flags.phi') }));
  const detail = await screen.findByRole('dialog', { name: /Sİ-027/ });
  expect(within(detail).getByText(/satışda xəbərdarlıq verilir/)).toBeInTheDocument();
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolve') }));
  await user.type(
    within(detail).getByLabelText(t('fieldWork.phi.resolveReason')),
    'Partiya ayrıca satıldı',
  );
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') }));
  expect(await screen.findByText(t('fieldWork.phi.resolved'))).toBeInTheDocument();
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.undo') }));
  await user.click(
    within(
      await screen.findByRole('dialog', {
        name: t('fieldWork.phi.undoTitle', { docNo: 'Sİ-027' }),
      }),
    ).getByRole('button', { name: t('fieldWork.phi.undo') }),
  );
  expect(await screen.findByText(t('fieldWork.phi.undone'))).toBeInTheDocument();
});

test('Q37 b: the Operator and Baxış get no resolve, and the API refuses the Operator', async () => {
  for (const email of ['operator@shoomla.az', 'baxis@shoomla.az']) {
    const { user } = await openJournal(email);
    await user.click(
      within(rowOf('Sİ-027')).getByRole('button', { name: t('fieldWork.flags.phi') }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-027/ });
    expect(
      within(detail).queryByRole('button', { name: t('fieldWork.phi.resolve') }),
    ).not.toBeInTheDocument();
    cleanup();
  }
  signInAs('operator@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const refused = await fieldWorkApi
    .resolvePhi('we-22', { farmId: 'f1', reason: 'Partiya ayrıca satıldı' })
    .catch((error: unknown) => (isApiError(error) ? error.status : 'other'));
  expect(refused).toBe(403);
});

test('Q30 b: the Operator reads the water fact but cannot write it; the API refuses (owner 2026-11-08)', async () => {
  const { user } = await openJournal('operator@shoomla.az');
  await user.click(
    within(rowOf('Sİ-018')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-018' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-018/ });
  expect(
    within(detail).getByText(t('fieldWork.water.missingDetail', BASE_TERMS)),
  ).toBeInTheDocument();
  expect(
    within(detail).queryByRole('button', { name: t('fieldWork.water.write') }),
  ).not.toBeInTheDocument();
  signInAs('operator@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const refused = await fieldWorkApi
    // openapi `PutWorkEntryWaterRequestDTO` keys (backend cdf4568).
    .saveWater('we-13', { farmId: 'f1', waterLakeId: 'lake-f1-1', waterHoursMilli: 3000 })
    .catch((error: unknown) => (isApiError(error) ? error.status : 'other'));
  expect(refused).toBe(403);
});

test('Q30 b keeps the «Tamamla» path: the Operator completes irrigation with its water fact', async () => {
  const { user } = await openJournal('operator@shoomla.az');
  // The Operator has no wage step (R-21), so not the owner's `openComplete`.
  await user.click(
    within(rowOf('Sİ-016')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await waitFor(() =>
    expect(within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') })).toHaveValue(
      'lake-f1-1',
    ),
  );
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
});

test('Q30 b: the Menecer writes the water fact from the detail', async () => {
  const { user } = await openJournal('menecer@shoomla.az');
  await user.click(
    within(rowOf('Sİ-018')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-018' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-018/ });
  await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
  await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '2');
  await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
  expect(await screen.findByText(t('fieldWork.water.saved'))).toBeInTheDocument();
});

// ---- 15f-3 re-entry / wash (AN-74) ----

test('work inside a hand re-entry time asks its own reason, with no PHI chip', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-028')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  // Topaz sprayed on f1k3 on 21.10, hand re-entry 7 days.
  expect(
    await within(dialog).findByText(
      t('fieldWork.reEntry.warn', {
        ...BASE_TERMS,
        name: 'Topaz 100 EC',
        sprayed: '21.10.2026',
        mode: t('fieldWork.reEntry.mode.HAND'),
        days: 7,
        safe: '28.10.2026',
      }),
    ),
  ).toBeInTheDocument();
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findByText(t('fieldWork.reEntry.reasonMissing'))).toBeInTheDocument();
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.reEntry.reason')),
    'Qoruyucu geyimlə işlənib',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-028')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  // Its own flag (Q33): no PHI chip on a pruning line; the detail shows the stored reason.
  expect(within(rowOf('Sİ-028')).queryByText(t('fieldWork.flags.phi'))).not.toBeInTheDocument();
  await user.click(
    within(rowOf('Sİ-028')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-028' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-028/ });
  expect(
    within(detail).getByText(
      t('fieldWork.reEntry.detail', {
        kind: t('fieldWork.reEntry.detailKind.HAND'),
        reason: 'Qoruyucu geyimlə işlənib',
      }),
    ),
  ).toBeInTheDocument();
});

test('irrigation right after a spray warns about the wash; a machine line about machine re-entry', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-029')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  let dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  expect(
    await within(dialog).findByText(
      t('fieldWork.reEntry.wash', {
        name: 'Topaz 100 EC',
        sprayed: '21.10.2026',
        hours: 6,
        safe: '22.10.2026',
      }),
    ),
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));

  // f2: Topaz on f2k1 on 25.10, machine re-entry 3 days; Sİ-013 is a tractor line on 27.10.
  useFarmScopeStore.setState({ selection: 'f2' });
  await user.click(
    within((await screen.findByText('Sİ-013')).closest('tr')!).getByRole('button', {
      name: t('fieldWork.journal.complete'),
    }),
  );
  dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  expect(
    await within(dialog).findByText(
      t('fieldWork.reEntry.warn', {
        ...PARSEL_TERMS,
        name: 'Topaz 100 EC',
        sprayed: '25.10.2026',
        mode: t('fieldWork.reEntry.mode.MACHINE'),
        days: 3,
        safe: '28.10.2026',
      }),
    ),
  ).toBeInTheDocument();
});

test('the plan drawer warns about re-entry from the plan preview and still saves', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const date = within(drawer).getByLabelText(t('fieldWork.plan.date'), { exact: false });
  await user.clear(date);
  await user.type(date, '2026-10-24');
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.parcel', BASE_TERMS) }),
    /3-cü kvartal/,
  );
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Budama',
  );
  expect(
    await within(drawer).findByText(
      /^SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI — .*«Topaz 100 EC» 21\.10\.2026-də vurulub, əl işləri üçün çıxış 7 gün — 28\.10\.2026-dən təhlükəsizdir/,
    ),
  ).toBeInTheDocument();
  // A warning only: the plan is written.
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), '5 cərgə');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: t('fieldWork.plan.title') }),
    ).not.toBeInTheDocument(),
  );
});

// ---- 15f-4 agronomy recommendation diff (AN-75) ----

test('a spray that differs from its recommendation asks a reason; matching it asks none', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-031')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  const batches = () =>
    within(dialog).getAllByRole('combobox', { name: t('fieldWork.complete.materialPick') });
  await waitFor(() => expect(batches()).toHaveLength(1));
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '44');

  // Bordo instead of the recommended Topaz: both halves of the diff come from the backend.
  await pick(user, batches()[0]!, /^Bordo qarışığı/);
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '1');
  const diff = t('fieldWork.agronomy.diff', {
    no: 'AQ-001',
    parts: [
      t('fieldWork.agronomy.missing', { names: 'Topaz 100 EC' }),
      t('fieldWork.agronomy.extra', { names: 'Bordo qarışığı' }),
    ].join(' · '),
  });
  expect(await within(dialog).findByText(diff)).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(
    await within(dialog).findByText(t('fieldWork.agronomy.reasonMissing')),
  ).toBeInTheDocument();

  // Topaz matches the recommendation: the box goes away.
  await pick(user, batches()[0]!, /^Topaz 100 EC — 2,50 L/);
  await waitFor(() => expect(within(dialog).queryByText(diff)).not.toBeInTheDocument());
  expect(within(dialog).queryByLabelText(t('fieldWork.agronomy.reason'))).not.toBeInTheDocument();
});

test('Q38 b: a spray without material asks only the no-material reason; the diff keeps that reason (owner 2026-11-08)', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-031')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '44');
  // Nothing spent: the recommended Topaz is missing, but the no-material reason covers it (prototype asked both,
  // P:14940 + P:15094-15103).
  await user.click(within(dialog).getByLabelText(t('fieldWork.complete.noMaterial')));
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.complete.noMaterialPlaceholder')),
    'Hava imkan vermədi',
  );
  expect(within(dialog).queryByLabelText(t('fieldWork.agronomy.reason'))).not.toBeInTheDocument();
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-031')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  await user.click(
    within(rowOf('Sİ-031')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-031' }),
    }),
  );
  const detail = await screen.findByRole('dialog', { name: /Sİ-031/ });
  expect(
    within(detail).getByText(
      t('fieldWork.agronomy.detail', { no: 'AQ-001', reason: 'Hava imkan vermədi' }),
    ),
  ).toBeInTheDocument();
});

test('Q38 b: the API takes a no-material spray with the reason under both keys; without it the no-material field is refused', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const entry = db.workEntries.find((item) => item.docNo === 'Sİ-031')!;
  const base = {
    farmId: 'f1',
    actualMilli: 44_000,
    attendeeIds: [],
    wageStatus: 'PAYABLE' as const,
    assignedById: 'emp-f1-1',
  };
  const done = await fieldWorkApi.complete(entry.id, {
    ...base,
    materials: [],
    noMaterialReason: 'Hava imkan vermədi',
    agronomyReason: 'Hava imkan vermədi',
  });
  expect(done.agronomy?.reason).toBe('Hava imkan vermədi');
  // Unticking: a no-material spray without its reason is refused on that field only.
  db.workEntries = db.workEntries.map((item) => (item.id === entry.id ? entry : item));
  const refused = await fieldWorkApi
    .complete(entry.id, { ...base, materials: [] })
    .catch((error: unknown) => (isApiError(error) ? error.field : 'other'));
  expect(refused).toBe('noMaterialReason');
});

test('a 422 on the agronomy reason before the preview answered opens the box', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries/:id/complete-preview`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(
    within(rowOf('Sİ-031')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '44');
  // Bordo instead of the recommended Topaz (with no material the no-material reason covers the diff, Q38 b).
  const batch = await within(dialog).findByRole('combobox', {
    name: t('fieldWork.complete.materialPick'),
  });
  await pick(user, batch, /^Bordo qarışığı/);
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '1');
  await pickWagePersons(user, dialog);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(await within(dialog).findByText(t('fieldWork.agronomy.diffServer'))).toBeInTheDocument();
  expect(within(dialog).getByText(t('fieldWork.agronomy.reasonMissing'))).toBeInTheDocument();
});

// FW-07 (audit; map wiki/prototype/Field Work Complete Materials Logic.md §4, P:4782-4787, P:14934-14935) under owner
// Q537 a (Z-25 b, BW8g3): fertigation is the «Fertiqasiya» task; the evening tick and the `fertigation` key are gone.

test('Q537 a: a plain irrigation line has no fertigation tick, no material block and sends no `fertigation`', async () => {
  const bodies: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.endsWith('/complete')) {
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
    }
  };
  server.events.on('request:start', on);
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    const dialog = await openComplete(user, 'Sİ-016');
    expect(
      within(dialog).queryByRole('checkbox', { name: /^Suya gübrə \/ dərman qatılıb/ }),
    ).toBeNull();
    expect(within(dialog).queryByText(t('fieldWork.complete.materialsTitle'))).toBeNull();
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }),
      '4',
    );
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    await waitFor(() => expect(bodies).toHaveLength(1));
  } finally {
    server.events.removeListener('request:start', on);
  }
  expect(bodies[0]).not.toHaveProperty('fertigation');
});

test('Q537 a: an old line planned with fertigation asks its material, with no tick', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-016' ? { ...entry, fertigation: true } : entry,
  );
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  expect(
    await within(dialog).findByText(t('fieldWork.complete.materialsTitle')),
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByRole('checkbox', { name: /^Suya gübrə \/ dərman qatılıb/ }),
  ).toBeNull();
});

const useTask = (docNo: string, key: string) => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === docNo
      ? {
          ...entry,
          taskTypeId: `tt-${entry.farmId}-${key}`,
          // A line written with that task stores its name (R-25, owner Q249 a).
          taskName: TASK_TYPES.find((item) => item.id === `tt-${entry.farmId}-${key}`)!.name,
        }
      : entry,
  );
};

test('FW-07 G-3: an old line of the legacy «Fertiqasiya (suvarma+dərman)» asks its material, no tick (Q537 a)', async () => {
  useTask('Sİ-016', 'fertigate');
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  expect(
    await within(dialog).findByText(t('fieldWork.complete.materialsTitle')),
  ).toBeInTheDocument();
  expect(
    within(dialog).queryByRole('checkbox', { name: /^Suya gübrə \/ dərman qatılıb/ }),
  ).toBeNull();
});

test('FW-07 G-4: the system task «Fertiqasiya» has no checkbox, no no-material path and refuses without material (P:14933-14940)', async () => {
  useTask('Sİ-016', 'fertigation');
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  expect(
    within(dialog).queryByRole('checkbox', { name: /^Suya gübrə \/ dərman qatılıb/ }),
  ).toBeNull();
  expect(
    await within(dialog).findByText(
      'Fertiqasiya — suya qatılan gübrə/dərman yazılmalıdır (məcburi). Siyahıda yalnız gübrə və dərmanlar var.',
    ),
  ).toBeInTheDocument();
  expect(within(dialog).queryByText(t('fieldWork.complete.noMaterial'))).toBeNull();
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  expect(
    await screen.findByText(
      'Fertiqasiya — gübrə/dərman sərfi məcburidir. Gübrəsiz suvarma «Suvarma & Göllər» bölməsində yazılır.',
    ),
  ).toBeInTheDocument();
});

test('FW-07 G-2: with fertigation the default line is the first agrochemical batch (P:11026-11031)', async () => {
  // An inventory batch first in FIFO order: it must not be the default of a fertigation line.
  const isAgro = (batch: (typeof db.stockBatches)[number]) =>
    MATERIALS.find((item) => item.id === batch.materialId)?.category === 'AGROCHEMICAL';
  const other = db.stockBatches.find(
    (batch) =>
      batch.farmId === 'f1' && batch.inStockMilli > 0 && !batch.isSeedling && !isAgro(batch),
  )!;
  db.stockBatches = [other, ...db.stockBatches.filter((batch) => batch !== other)];
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-016' ? { ...entry, fertigation: true } : entry,
  );
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  const agro = db.stockBatches.find(
    (batch) =>
      batch.farmId === 'f1' &&
      batch.inStockMilli > 0 &&
      !batch.isSeedling &&
      MATERIALS.find((item) => item.id === batch.materialId)?.category === 'AGROCHEMICAL',
  )!;
  const name = MATERIALS.find((item) => item.id === agro.materialId)!.name;
  const pick = await within(dialog).findByRole('combobox', {
    name: t('fieldWork.complete.materialPick'),
  });
  expect((pick as HTMLInputElement).value).toContain(name);
});

test('FW-07: the journal adds « · fertiqasiya» to an irrigation line, not to the legacy task (P:11043)', async () => {
  useTask('Sİ-016', 'fertigate');
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-016' || entry.docNo === 'Sİ-029' ? { ...entry, fertigation: true } : entry,
  );
  await openJournal('sahib@shoomla.az');
  expect(within(rowOf('Sİ-016')).getByText('Fertiqasiya (suvarma+dərman)')).toBeInTheDocument();
  expect(
    within(rowOf('Sİ-029')).getByText(t('fieldWork.withFertigation', { task: 'Suvarma' })),
  ).toBeInTheDocument();
});

/** An inventory batch first in f1's FIFO order, as in the owner data («Parsinka (stolba)»). */
function inventoryFirst() {
  const isAgro = (batch: (typeof db.stockBatches)[number]) =>
    MATERIALS.find((item) => item.id === batch.materialId)?.category === 'AGROCHEMICAL';
  const other = db.stockBatches.find(
    (batch) =>
      batch.farmId === 'f1' && batch.inStockMilli > 0 && !batch.isSeedling && !isAgro(batch),
  )!;
  db.stockBatches = [other, ...db.stockBatches.filter((batch) => batch !== other)];
  const firstAgro = db.stockBatches.find(
    (batch) =>
      batch.farmId === 'f1' && batch.inStockMilli > 0 && !batch.isSeedling && isAgro(batch),
  )!;
  const name = (batch: typeof other) =>
    MATERIALS.find((item) => item.id === batch.materialId)!.name;
  return { other: name(other), agro: name(firstAgro) };
}
const materialPicks = (dialog: HTMLElement) =>
  within(dialog)
    .queryAllByRole('combobox', { name: t('fieldWork.complete.materialPick') })
    .map((input) => (input as HTMLInputElement).value);

test('FW-07 R2-2: the system task without the plan flag opens with no line (P:11027-11030)', async () => {
  inventoryFirst();
  useTask('Sİ-016', 'fertigation');
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  expect(await within(dialog).findByText(t('fieldWork.complete.fertSysGate'))).toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(materialPicks(dialog)).toHaveLength(0);
});

test('FW-07 R2-3: the legacy task without the plan flag seeds the first batch of any category (P:11027-11030)', async () => {
  const names = inventoryFirst();
  useTask('Sİ-016', 'fertigate');
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await waitFor(() => expect(materialPicks(dialog)).toHaveLength(1));
  expect(materialPicks(dialog)[0]).toContain(names.other);
});

test('FW-07 R2-4: the system task sends its material and no `fertigation` key (Q537 a; was the flag, P:15242)', async () => {
  useTask('Sİ-016', 'fertigation');
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-016' ? { ...entry, fertigation: true } : entry,
  );
  const bodies: unknown[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.endsWith('/complete')) {
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
    }
  };
  server.events.on('request:start', on);
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    const dialog = await openComplete(user, 'Sİ-016');
    await waitFor(() => expect(materialPicks(dialog)).toHaveLength(1));
    await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '12');
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }),
      '4',
    );
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    await waitFor(() => expect(bodies).toHaveLength(1));
  } finally {
    server.events.removeListener('request:start', on);
  }
  expect(bodies[0]).not.toHaveProperty('fertigation');
  expect(bodies[0]).toEqual(expect.objectContaining({ materials: [expect.any(Object)] }));
});

// FW-02 / FW-03 (audit; map wiki/prototype/Field Work Journal Logic.md, P:15240, P:14825, P:1404): the FAKT cell.
test('FW-02: the FAKT cell carries the harvest total and « · note», weights in tons from 1 000 kq (P:15240, OQ-15)', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-007' ? { ...entry, note: 'Yaxşı keyfiyyət' } : entry,
  );
  await openJournal('sahib@shoomla.az');
  expect(rowOf('Sİ-007').textContent).toContain(`${formatWeight(4_000_000)} · Yaxşı keyfiyyət`);
});

test('FW-03: a cancelled line shows «Ləğv: <reason>» in FAKT (P:14825)', async () => {
  await openJournal('sahib@shoomla.az');
  expect(
    within(rowOf('Sİ-006')).getByText('Ləğv: Yağış yağdı, iş təxirə salındı'),
  ).toBeInTheDocument();
});

test('FW-02 G-1: a line completed without material adds « · [materialsız: reason]» (P:15232-15233)', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-007'
      ? { ...entry, note: 'Külək zəif', noMaterialReason: 'Sifarişlə gəlib' }
      : entry,
  );
  await openJournal('sahib@shoomla.az');
  expect(rowOf('Sİ-007').textContent).toContain(' · Külək zəif · [materialsız: Sifarişlə gəlib]');
});

test('FW-02 G-3: the text search finds a quantity typed as plain digits (P:11013)', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.type(
    screen.getByRole('searchbox', {
      name: t('fieldWork.journal.search', { Term: 'Kvartal', term: 'kvartal' }),
    }),
    '4000',
  );
  await waitFor(() => expect(screen.queryByText('Sİ-012')).toBeNull());
  expect(screen.getByText('Sİ-007')).toBeInTheDocument();
});

test('FW-02 G-5: the detail «Axşam: fakt» holds the same text as the journal (P:4541-4544)', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByText('Sİ-006'));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Ləğv: Yağış yağdı, iş təxirə salındı')).toBeInTheDocument();
  expect(within(dialog).queryAllByText(/Yağış yağdı, iş təxirə salındı/)).toHaveLength(1);
});

// FW-04 (audit; map wiki/prototype/Field Work Detail Logic.md §3.2, P:4506-4540, P:15273-15295): the detail
// «İŞƏ GÖRƏ ÖDƏNİŞ» block of a piece-pay line. Mock Sİ-015: Budama, 0,20 ₼ per tree.
async function openPieceDetail(patch: Partial<(typeof db.workEntries)[number]> = {}) {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-015' ? { ...entry, ...patch } : entry,
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByText('Sİ-015'));
  return screen.findByRole('dialog');
}
const pieceBlock = (dialog: HTMLElement) =>
  within(dialog).getByRole('region', { name: 'İŞƏ GÖRƏ ÖDƏNİŞ' });

test('FW-04: a pending piece line shows the rate and «Tamamlamada hesablanır» (P:15284, P:4530-4536)', async () => {
  const dialog = await openPieceDetail();
  const block = pieceBlock(dialog);
  expect(within(block).getByText('Ağac başı qiymət')).toBeInTheDocument();
  expect(within(block).getByText('0,20 ₼')).toBeInTheDocument();
  expect(within(block).getByText('hər ağac üçün')).toBeInTheDocument();
  expect(within(block).getByText('Tamamlamada hesablanır')).toBeInTheDocument();
  expect(within(block).getByText('0,20 ₼ × görülən ağac')).toBeInTheDocument();
});

test('FW-04: a completed crew piece line shows the fact, rows, paid trees and the backend total (P:15285-15288)', async () => {
  const dialog = await openPieceDetail({
    status: 'COMPLETED',
    actualMilli: 3_000,
    rowRanges: [{ fromRow: 1, toRow: 3 }],
    piece: { mode: 'CREW', payQuantityMilli: 1_050_000, rows: [], rowRanges: null },
    wageTotal: 21_000,
  });
  const block = pieceBlock(dialog);
  expect(within(block).getByText('Görülən iş (fakt)')).toBeInTheDocument();
  expect(within(block).getByText('Budanan / işlənən cərgələr')).toBeInTheDocument();
  expect(within(block).getAllByText('3 cərgə').length).toBeGreaterThan(0);
  expect(within(block).getByText('Ödənilən ağac')).toBeInTheDocument();
  expect(block.textContent).toMatch(/1\s050 ağac/);
  expect(block.textContent).toMatch(/050\s\S+\s×\s0,20\s₼/);
  expect(within(block).getByText('Ümumi iş haqqı')).toBeInTheDocument();
  expect(block.textContent).toMatch(/210\s₼/);
});

test('FW-04: «Hər işçiyə ayrıca» lists each worker with the backend amount (P:4518-4529)', async () => {
  const dialog = await openPieceDetail({
    status: 'COMPLETED',
    actualMilli: 3_000,
    piece: {
      mode: 'EACH',
      payQuantityMilli: 1_050_000,
      rows: [
        { name: 'Rauf Hüseynov', quantityMilli: 600_000, amount: 12_000 },
        { name: 'Elşən Quliyev', quantityMilli: 450_000, amount: 9_000 },
      ],
      rowRanges: null,
    },
    wageTotal: 21_000,
  });
  const block = pieceBlock(dialog);
  expect(within(block).getByText('Hər işçiyə ayrıca')).toBeInTheDocument();
  expect(within(block).getByText('Rauf Hüseynov')).toBeInTheDocument();
  expect(within(block).getByText('120 ₼')).toBeInTheDocument();
  expect(within(block).getByText('2 işçi üzrə cəm')).toBeInTheDocument();
});

test('FW-04 G-6: a completed line shows the rows typed at completion (P:15278, P:15286)', async () => {
  const dialog = await openPieceDetail({
    status: 'COMPLETED',
    actualMilli: 3_000,
    rowRanges: null,
    piece: {
      mode: 'CREW',
      payQuantityMilli: 1_050_000,
      rows: [],
      rowRanges: [{ fromRow: 1, toRow: 3 }],
    },
    wageTotal: 21_000,
  });
  const block = pieceBlock(dialog);
  expect(within(block).getByText('Budanan / işlənən cərgələr')).toBeInTheDocument();
});

test('FW-04 G-7: the finance line «MS-n · verildi — kassadan çıxdı» / «veriləcək — işçi borcu» (P:4538, P:15293)', async () => {
  const done = {
    status: 'COMPLETED' as const,
    actualMilli: 3_000,
    piece: { mode: 'CREW' as const, payQuantityMilli: 1_050_000, rows: [], rowRanges: null },
    wageTotal: 21_000,
  };
  let dialog = await openPieceDetail({ ...done, wageStatus: 'PAID', wageDocNo: 'MS-079' });
  expect(
    within(pieceBlock(dialog)).getByText('MS-079 · verildi — kassadan çıxdı'),
  ).toBeInTheDocument();
  cleanup();
  dialog = await openPieceDetail({ ...done, wageStatus: 'PAYABLE', wageDocNo: 'MS-080' });
  expect(
    within(pieceBlock(dialog)).getByText('MS-080 · veriləcək — işçi borcu'),
  ).toBeInTheDocument();
});

test('FW-04 G-8: a role without the money sees no amounts: «—», not the per-worker sums (PF F-12)', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-015'
      ? {
          ...entry,
          status: 'COMPLETED' as const,
          actualMilli: 3_000,
          piece: {
            mode: 'EACH' as const,
            payQuantityMilli: 1_050_000,
            rows: [{ name: 'Rauf Hüseynov', quantityMilli: 1_050_000, amount: 21_000 }],
            rowRanges: null,
          },
          wageTotal: 21_000,
        }
      : entry,
  );
  const { user } = await openJournal('operator@shoomla.az');
  await user.click(screen.getByText('Sİ-015'));
  const block = pieceBlock(await screen.findByRole('dialog'));
  expect(block.textContent).not.toMatch(/210/);
  expect(within(block).queryByText('Tamamlamada hesablanır')).toBeNull();
});

test('FW-04 G-11: a piece line paid per unit of work shows «Qiymət — 1 cərgə» and «Ödənilən miqdar» (P:15284, P:15289)', async () => {
  const dialog = await openPieceDetail({
    pieceUnit: 'WORK',
    status: 'COMPLETED',
    actualMilli: 3_000,
    piece: { mode: 'CREW', payQuantityMilli: 3_000, rows: [], rowRanges: null },
    wageTotal: 60,
  });
  const block = pieceBlock(dialog);
  expect(within(block).getByText('Qiymət — 1 cərgə')).toBeInTheDocument();
  expect(within(block).getByText('Ödənilən miqdar')).toBeInTheDocument();
});

test('FW-04 G-11: a pending piece line with plan rows shows «Plan cərgələr» (P:15286)', async () => {
  const dialog = await openPieceDetail({ rowRanges: [{ fromRow: 1, toRow: 3 }] });
  const block = pieceBlock(dialog);
  expect(within(block).getByText('Plan cərgələr')).toBeInTheDocument();
  expect(within(block).getByText('cərgə 1–3')).toBeInTheDocument();
});

test('FW-04 G-15: the wage doc number is a new Məsrəf number, the one the expense list shows (P:15187-15197)', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  const dialog = await openComplete(user, 'Sİ-016');
  await user.type(within(dialog).getByLabelText(t('fieldWork.water.hours'), { exact: false }), '4');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
  await waitFor(() =>
    expect(within(rowOf('Sİ-016')).getByText(t('fieldWork.status.COMPLETED'))).toBeInTheDocument(),
  );
  const done = db.workEntries.find((entry) => entry.docNo === 'Sİ-016')!;
  expect(done.wageDocNo).toMatch(/^MS-\d{3}$/);
  // Not a number the finance seed already holds.
  expect(db.financeEvents.map((event) => event.docNo)).not.toContain(done.wageDocNo);
});

// FW-12 (audit; map wiki/prototype/Field Work Drawer Logic.md §6, §8 gate 8): the plan's attendance gate (N2).
const HEMYELI = 'wc-f1-hemyeli';
const attendanceOf = (
  day: string,
  crews: { categoryId: string; count: number }[],
  staffIds: string[] = [],
) => ({
  id: `att-f1-${day}`,
  farmId: 'f1',
  day,
  staffIds,
  crews: crews.map((crew) => ({ ...crew, gender: 'MALE' as const })),
  names: {},
  note: null,
  status: 'CONFIRMED' as const,
  updatedByName: 'Elçin Şəfa',
  updatedAt: `${day}T08:00:00.000Z`,
  approvedByName: null,
  approvedAt: null,
});
async function savePlanToday(user: ReturnType<typeof renderApp>['user'], drawer: HTMLElement) {
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
}

test('FW-12 I-1: more heads than came that day blocks the plan (P:14176-14178)', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 2 }])];
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await savePlanToday(user, drawer);
  // Gate FW-12 G-4: a toast, always in sight (P:7539-7545); red by its text (`_toastKind`, P:7538).
  const text = await screen.findByText(
    `«Həmyəlidən gələnlər» — bu işdə 4 nəfər yazılıb, amma ${formatDate(todayIso())} davamiyyətində 2 nəfər gəlib. Gəlməyən işə təyin olunmur — əvvəl davamiyyəti düzəlt (Davamiyyət tabeli).`,
  );
  expect(text.closest('[role="alert"]')).not.toBeNull();
});

test('FW-12 I-2, I-3: a day-over shows the box and needs a reason of 5 letters (P:5237, P:7523-7529, P:14179)', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 5 }])];
  const seed = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.crew.length > 0)!;
  db.workEntries.push({
    ...seed,
    id: 'we-day-over',
    planId: 'wp-day-over',
    docNo: 'Sİ-990',
    businessDate: todayIso(),
    status: 'PENDING',
    crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }],
    staffIds: [],
  });
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  expect(
    await within(drawer).findByText('Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *'),
  ).toBeInTheDocument();
  expect(
    within(drawer).getByText(
      '«Həmyəlidən gələnlər»: bu gün artıq 2 adam-gün yazılıb + bu iş 4 = 6, davamiyyətdə isə 5 nəfər gəlib. Gündəlik haqq artıq yazıla bilər. Məs. eyni adamlar günorta başqa işə keçib. Səbəb iş qeydində qalır.',
    ),
  ).toBeInTheDocument();
  await savePlanToday(user, drawer);
  // Gate FW-12 G-7: this text has no error word, so the prototype shows it green (`_toastKind`, P:7538). The figures
  // are the refusal's `items` (BW8g2, 3.6.5-day-over): no sum, the backend sends none.
  const text = await screen.findByText(
    `«Həmyəlidən gələnlər» — ${formatDate(todayIso())} günü artıq 2 adam-gün yazılıb, bu iş 4, davamiyyətdə 5 nəfər gəlib. Eyni adam iki işdə idisə — formada səbəb yazın.`,
  );
  expect(text.closest('[role="status"]')).not.toBeNull();
  await user.type(within(drawer).getByPlaceholderText('səbəb (ən azı 5 hərf)'), 'günorta keçdi');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: t('fieldWork.plan.title') }),
    ).not.toBeInTheDocument(),
  );
  expect(db.workEntries.at(-1)).toMatchObject({ dayOverReason: 'günorta keçdi' });
});

test('FW-12 I-4, I-5: monthly staff missing from the record, no record in the window (P:14181-14184)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const taskTypeId = TASK_TYPES.find(
    (item) => item.farmId === 'f1' && item.name === 'Ot biçini',
  )!.id;
  const plan = (businessDate: string, staffIds: string[]) =>
    fieldWorkApi.createPlan({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      businessDate,
      responsibleId: 'u-owner',
      payMode: 'DAILY',
      workers: [],
      staffIds,
      entries: [{ parcelId: 'f1k1', taskTypeId, planText: 'x' }],
    });
  const reason = async (call: Promise<unknown>) => {
    try {
      await call;
      return null;
    } catch (error) {
      return isApiError(error) ? { rule: error.rule, details: error.details } : 'other';
    }
  };
  // The backend's rule and field (BW8g2, BE work-plan.service.ts:409, :428): the staff index, the date.
  db.attendanceDays = [attendanceOf(todayIso(), [], ['emp-f1-1'])];
  expect(await reason(plan(todayIso(), ['emp-f1-2']))).toMatchObject({
    rule: '3.6.5-N2',
    details: { field: 'staffIds[0]' },
  });
  const yesterday = addDaysIso(todayIso(), -1);
  expect(await reason(plan(yesterday, ['emp-f1-1']))).toMatchObject({
    rule: '3.6.5-N2',
    details: { field: 'businessDate' },
  });
  // Older than the window, or no attendance at all: the plan passes.
  expect(await reason(plan(addDaysIso(todayIso(), -10), ['emp-f1-1']))).toBeNull();
  db.attendanceDays = [];
  expect(await reason(plan(yesterday, ['emp-f1-1']))).toBeNull();
});

test('FW-12 round 1: case order, the box follows the date and brigade, the reason only with a day-over (P:7523-7529, P:14179-14182, P:14207)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const taskTypeId = TASK_TYPES.find(
    (item) => item.farmId === 'f1' && item.name === 'Ot biçini',
  )!.id;
  const base = {
    farmId: 'f1',
    businessDate: todayIso(),
    responsibleId: 'u-owner',
    payMode: 'DAILY' as const,
    entries: [{ parcelId: 'f1k1', taskTypeId, planText: 'x' }],
  };
  const seed = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.crew.length > 0)!;
  db.workEntries.push({
    ...seed,
    id: 'we-day-over',
    planId: 'wp-day-over',
    docNo: 'Sİ-990',
    businessDate: todayIso(),
    status: 'PENDING',
    crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }],
    staffIds: [],
  });
  // Gate G-1: a day-over without a reason comes before a missing monthly name (P:14179-14182).
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 3 }], ['emp-f1-1'])];
  const answer = async (body: Record<string, unknown>) => {
    try {
      await fieldWorkApi.createPlan({
        clientUuid: crypto.randomUUID(),
        workers: [],
        staffIds: [],
        ...base,
        ...body,
      });
      return null;
    } catch (error) {
      return isApiError(error) ? { rule: error.rule, details: error.details } : 'other';
    }
  };
  // The backend checks the attendance first, the day-over after it (BE work-plan.service.ts:428, :450; owner Q442 b,
  // BW8g2): a missing monthly name is answered before a day-over (the prototype asked the day-over first, P:14179).
  expect(
    await answer({
      workers: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE' }],
      staffIds: ['emp-f1-2'],
    }),
  ).toMatchObject({ rule: '3.6.5-N2', details: { field: 'staffIds[0]' } });
  expect(
    await answer({ workers: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE' }] }),
  ).toMatchObject({
    rule: '3.6.5-day-over',
    details: {
      field: 'dayOverReason',
      items: [{ categoryId: HEMYELI, used: 2, need: 2, came: 3 }],
    },
  });
  // Gate G-9: one category over and another a day-over: the box names the second (P:7528).
  db.attendanceDays = [
    attendanceOf(todayIso(), [
      { categoryId: HEMYELI, count: 3 },
      { categoryId: 'wc-f1-goyler', count: 1 },
    ]),
  ];
  const preview = await fieldWorkApi.previewPlan({
    ...base,
    workers: [
      { categoryId: 'wc-f1-goyler', headcount: 2, gender: 'MALE' },
      { categoryId: HEMYELI, headcount: 2, gender: 'MALE' },
    ],
    staffIds: [],
  });
  expect(preview.dayOver).toMatchObject({ categoryName: 'Həmyəlidən gələnlər', used: 2, need: 2 });
  // Gate G-5: no day-over, no reason stored (P:14207).
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 20 }])];
  expect(
    await answer({
      workers: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE' }],
      dayOverReason: 'ab cd',
    }),
  ).toBeNull();
  expect(db.workEntries.at(-1)?.dayOverReason ?? null).toBeNull();
});

test('FW-12 G-3, G-8: the box leaves at once on another date or an empty brigade (P:7523)', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 5 }])];
  const seed = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.crew.length > 0)!;
  db.workEntries.push({
    ...seed,
    id: 'we-day-over',
    planId: 'wp-day-over',
    docNo: 'Sİ-990',
    businessDate: todayIso(),
    status: 'PENDING',
    crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }],
    staffIds: [],
  });
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const title = 'Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *';
  expect(await within(drawer).findByText(title)).toBeInTheDocument();
  const date = within(drawer).getByLabelText(t('fieldWork.plan.date'), { exact: false });
  fireEvent.change(date, { target: { value: addDaysIso(todayIso(), -10) } });
  expect(within(drawer).queryByText(title)).toBeNull();
  fireEvent.change(date, { target: { value: todayIso() } });
  expect(await within(drawer).findByText(title)).toBeInTheDocument();
  await user.clear(within(drawer).getAllByLabelText(t('fieldWork.plan.headcount'))[0]!);
  expect(within(drawer).queryByText(title)).toBeNull();
});

test('FW-12 R2-1, R2-2: the box follows an attendance write; a typed reason goes with the save (P:7523, P:14207)', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 5 }])];
  const seed = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.crew.length > 0)!;
  db.workEntries.push({
    ...seed,
    id: 'we-day-over',
    planId: 'wp-day-over',
    docNo: 'Sİ-990',
    businessDate: todayIso(),
    status: 'PENDING',
    crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }],
    staffIds: [],
  });
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  let drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const title = 'Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *';
  expect(await within(drawer).findByText(title)).toBeInTheDocument();
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));
  // 20 more came: written through the attendance dialog, which refreshes the plan preview. The same category and
  // gender is one line (a second one is refused, 3.6.4-14-crew, BW8g5): its count goes from 5 to 25.
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  const [count] = within(dialog).getAllByLabelText(t('fieldWork.attendance.count'));
  await user.clear(count!);
  await user.type(count!, '25');
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.save') }));
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
    ).toBeNull(),
  );
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.journal') }));
  await user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
  drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await waitFor(() => expect(within(drawer).queryByText(title)).toBeNull());
});

test('FW-12 R2-2: a reason typed before a brigade change still goes with an immediate save (P:14179, P:14207)', async () => {
  db.attendanceDays = [attendanceOf(todayIso(), [{ categoryId: HEMYELI, count: 4 }])];
  const seed = db.workEntries.find((entry) => entry.farmId === 'f1' && entry.crew.length > 0)!;
  db.workEntries.push({
    ...seed,
    id: 'we-day-over',
    planId: 'wp-day-over',
    docNo: 'Sİ-990',
    businessDate: todayIso(),
    status: 'PENDING',
    crew: [{ categoryId: HEMYELI, headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }],
    staffIds: [],
  });
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await within(drawer).findByText('Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *');
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await user.type(within(drawer).getByPlaceholderText('səbəb (ən azı 5 hərf)'), 'günorta keçdi');
  const heads = within(drawer).getAllByLabelText(t('fieldWork.plan.headcount'))[0]!;
  await user.clear(heads);
  await user.type(heads, '3');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: t('fieldWork.plan.title') }),
    ).not.toBeInTheDocument(),
  );
  expect(db.workEntries.at(-1)).toMatchObject({ dayOverReason: 'günorta keçdi' });
});

// FW-01a (audit FW-01; map wiki/prototype/Field Work Journal Logic.md §4, §8): «Bütün bağlar» is one merged journal.
test('FW-01a: «Bütün bağlar» lists every orchard in one journal with merged kvartal options (P:8364, P:11005-11016)', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  // The counter chip shows with a filter (the default range is one): the total covers every orchard of the Sahib (the
  // seed's f4 lines, DS gate G-8, are sezon@'s).
  const sahibFarms = USERS.find((item) => item.email === 'sahib@shoomla.az')!.farms.map(
    (farm) => farm.id,
  );
  const total = db.workEntries.filter((entry) => sahibFarms.includes(entry.farmId)).length;
  expect(await screen.findByText(new RegExp(` / ${String(total)} qeyd$`))).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  // Quba Bağı and Şamaxı Bağı rows side by side.
  expect(await screen.findByText('Sİ-001')).toBeInTheDocument();
  expect(screen.getByText('Sİ-030')).toBeInTheDocument();
  const options = within(
    screen.getByRole('combobox', {
      name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
    }),
  )
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(new Set(options).size).toBe(options.length);
});

test('FW-01a round 1: each orchard names its own kvartals, options from the rows sorted, filters survive a farm switch (P:11009, P:11043, P:8652)', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  // Gate G-1: Şamaxı Bağı calls its kvartals «parsel» (its own term).
  const shamakhi = (await screen.findByText('Sİ-030')).closest('tr')!;
  expect(shamakhi.textContent).toMatch(/parsel/);
  // Gate G-4: options are the row names, distinct and sorted; a kvartal with no row is not offered.
  const select = screen.getByRole('combobox', {
    name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
  });
  const labels = within(select)
    .getAllByRole('option')
    .slice(1)
    .map((option) => option.textContent);
  expect(labels).toEqual(labels.toSorted((a, b) => a.localeCompare(b, 'az', { numeric: true })));
  const rowNames = new Set(
    screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => row.textContent),
  );
  for (const label of labels) {
    expect([...rowNames].some((text) => text.includes(label))).toBe(true);
  }
  // Gate G-3: a status filter stays when the header farm changes.
  await user.selectOptions(
    screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }),
    'COMPLETED',
  );
  useFarmScopeStore.setState({ selection: 'f1' });
  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') })).toHaveValue(
      'COMPLETED',
    ),
  );
});

test('FW-01a round 2: a kept kvartal name waits for the new view names, an absent one reads nothing (G-15, G-16)', async () => {
  const sent: string[] = [];
  let slow = false;
  server.use(
    http.get(`${env.apiBaseUrl}/v1/work-entries`, async ({ request }) => {
      const params = new URL(request.url).searchParams;
      sent.push(params.get('parcelIds') ?? '');
      // The every-line read (no range, no kvartal) of the next view answers late.
      if (slow && !params.get('from') && !params.get('parcelIds')) await delay(300);
      return undefined;
    }),
  );
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  const row = (await screen.findByText('Sİ-030')).closest('tr')!;
  const select = screen.getByRole('combobox', {
    name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
  });
  const name = within(select)
    .getAllByRole('option')
    .map((option) => option.textContent)
    .find((label) => label && row.textContent.includes(label))!;
  await user.selectOptions(select, name);
  await screen.findByText('Sİ-030');
  // G-15: switching to Şamaxı Bağı keeps the name; no empty state while its names load.
  slow = true;
  useFarmScopeStore.setState({ selection: 'f2' });
  const empty = t('fieldWork.journal.empty');
  for (let tick = 0; tick < 6; tick += 1) {
    expect(screen.queryByText(empty)).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  expect(await screen.findByText('Sİ-030')).toBeInTheDocument();
  // G-16: Quba Bağı has no kvartal of that name: an empty journal without a made-up id read.
  slow = false;
  useFarmScopeStore.setState({ selection: 'f1' });
  expect(await screen.findByText(empty)).toBeInTheDocument();
  expect(sent).not.toContain('-');
});

test('FW-01a round 2: equal kvartal names of two orchards are one option filtering both (I-3, P:11009)', async () => {
  // Şamaxı Bağı in the default term: its «Alma bağı · 1-ci parsel» (f2k3) reads like Quba's f1k1.
  const term = FARM_SETTINGS.f2!.terminologyL2;
  FARM_SETTINGS.f2!.terminologyL2 = null;
  try {
    const seed = db.workEntries.find((entry) => entry.docNo === 'Sİ-030')!;
    db.workEntries.push({ ...seed, id: 'we-merge', docNo: 'Sİ-099', parcelId: 'f2k3' });
    const quba = db.workEntries.find((entry) => entry.parcelId === 'f1k1')!.docNo;
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await findJournal();
    await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
    await screen.findByText('Sİ-099');
    const select = screen.getByRole('combobox', {
      name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
    });
    const labels = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(labels.filter((label) => label === 'Alma bağı · 1-ci kvartal')).toHaveLength(1);
    await user.selectOptions(select, 'Alma bağı · 1-ci kvartal');
    expect(await screen.findByText('Sİ-099')).toBeInTheDocument();
    expect(screen.getByText(quba)).toBeInTheDocument();
    expect(screen.queryByText('Sİ-030')).toBeNull();
  } finally {
    FARM_SETTINGS.f2!.terminologyL2 = term;
  }
});

test('FW-01a round 2: the search and the dates stay on a farm switch; the attendance tab opens there (I-8, I-11)', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const from = screen.getByLabelText(t('fieldWork.journal.from'));
  fireEvent.change(from, { target: { value: '2026-10-01' } });
  await user.type(
    screen.getByLabelText(t('fieldWork.journal.search', { Term: 'Kvartal', term: 'kvartal' })),
    'Budama',
  );
  useFarmScopeStore.setState({ selection: 'f1' });
  await waitFor(() =>
    expect(
      screen.getByLabelText(t('fieldWork.journal.search', { Term: 'Kvartal', term: 'kvartal' })),
    ).toHaveValue('Budama'),
  );
  expect(screen.getByLabelText(t('fieldWork.journal.from'))).toHaveValue('2026-10-01');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await user.click(await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }));
  // FW-01b: the attendance of every orchard, no notice.
  expect(await screen.findByText(t('fieldWork.attendance.todayTitle'))).toBeInTheDocument();
});

test('FW-01a round 2: one orchard catalogue failing shows its retry; a new line number follows the seed (I-10, I-12)', async () => {
  // I-12: the seed's highest «Sİ-n» is the sequence start, so a new plan never repeats one.
  const highest = Math.max(...db.workEntries.map((entry) => Number(entry.docNo.slice(3))));
  expect(db.docSequence).toBeGreaterThanOrEqual(highest);
  server.use(
    http.get(`${env.apiBaseUrl}/v1/task-types`, ({ request }) =>
      new URL(request.url).searchParams.get('farmId') === 'f2'
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 })
        : undefined,
    ),
  );
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  expect(
    (await screen.findAllByRole('button', { name: t('common.actions.retry') })).length,
  ).toBeGreaterThan(0);
});

// Field-work check order (FW-12 gate G-13): the prototype checks the lock (P:14159), then the implement (P:14160), then
// the harvest date (P:14161-14166).
test('plan order: a locked day answers the lock before the implement and the R-17 harvest checks (P:14159-14166)', async () => {
  const lock = FARM_SETTINGS.f1!.lockDate;
  FARM_SETTINGS.f1!.lockDate = '2026-10-31';
  try {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const taskOf = (name: string) =>
      TASK_TYPES.find((item) => item.farmId === 'f1' && item.name === name)!.id;
    const statusOf = async (businessDate: string, taskTypeId: string, implementId?: string) => {
      try {
        await fieldWorkApi.createPlan({
          clientUuid: crypto.randomUUID(),
          farmId: 'f1',
          businessDate,
          responsibleId: 'u-owner',
          payMode: 'DAILY',
          workers: [],
          staffIds: ['emp-f1-1'],
          entries: [
            {
              parcelId: 'f1k1',
              taskTypeId,
              planText: 'x',
              ...(implementId ? { implementId } : {}),
            },
          ],
        });
        return 201;
      } catch (error) {
        return isApiError(error) ? error.status : 0;
      }
    };
    expect(await statusOf('2026-10-20', taskOf('Ot biçini'), 'mc-f1-sprayer')).toBe(423);
    expect(await statusOf('1990-01-01', taskOf('Məhsul yığımı'))).toBe(423);
    // Lock before N2 (check-order gate G-8): 25.10 has a record with Elşən only; Rauf in the staff is an N2 case.
    const staffOn = async (businessDate: string) => {
      try {
        await fieldWorkApi.createPlan({
          clientUuid: crypto.randomUUID(),
          farmId: 'f1',
          businessDate,
          responsibleId: 'u-owner',
          payMode: 'DAILY',
          workers: [],
          staffIds: ['emp-f1-2'],
          entries: [{ parcelId: 'f1k1', taskTypeId: taskOf('Ot biçini'), planText: 'x' }],
        });
        return 201;
      } catch (error) {
        return isApiError(error) ? error.status : 0;
      }
    };
    expect(await staffOn('2026-10-25')).toBe(423);
  } finally {
    FARM_SETTINGS.f1!.lockDate = lock;
  }
});

test('plan drawer: on a locked day «Saxla» says the lock before the implement banner (P:14159-14160)', async () => {
  const lock = FARM_SETTINGS.f1!.lockDate;
  FARM_SETTINGS.f1!.lockDate = todayIso();
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    await pick(
      user,
      within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
      'Ot biçini',
    );
    await user.selectOptions(
      within(drawer).getByLabelText(t('fieldWork.machine.implement'), { exact: false }),
      'mc-f1-sprayer',
    );
    await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
    expect(
      await screen.findByText(
        t('common.errors.periodLocked', { farm: 'Quba Bağı', date: formatDate(todayIso()) }),
      ),
    ).toBeInTheDocument();
    expect(within(drawer).getByRole('alert')).not.toHaveFocus();
  } finally {
    FARM_SETTINGS.f1!.lockDate = lock;
  }
});

test('plan drawer: a missing piece rate answers before the lock (check-order gate G-2, P:14158-14159)', async () => {
  const lock = FARM_SETTINGS.f1!.lockDate;
  FARM_SETTINGS.f1!.lockDate = todayIso();
  try {
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    await user.click(within(drawer).getByRole('button', { name: t('fieldWork.plan.payPiece') }));
    await pick(
      user,
      within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
      'Ot biçini',
    );
    await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
    expect(
      await within(drawer).findByText(t('fieldWork.plan.errors.pieceRate')),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Dövr bağlıdır/)).toBeNull();
  } finally {
    FARM_SETTINGS.f1!.lockDate = lock;
  }
});

test('plan drawer: the created toast names the doc of one line «İş qeydi yaradıldı — Sİ-n», else the count (FW-12 gate O-1, P:14212)', async () => {
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  await within(drawer)
    .findByText('Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *')
    .catch(() => null);
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  const reason = within(drawer).queryByPlaceholderText('səbəb (ən azı 5 hərf)');
  if (reason) await user.type(reason, 'günorta keçdi');
  const next = `Sİ-${String(db.docSequence + 1).padStart(3, '0')}`;
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  expect(await screen.findByText(`İş qeydi yaradıldı — ${next}`)).toBeInTheDocument();
  // Several lines (one per kvartal): the count (measured «2 iş qeydi yaradıldı»).
  expect(t('fieldWork.plan.created', { count: 2, docNo: 'Sİ-001' })).toBe('2 iş qeydi yaradıldı');
});

test("journal order: lines saved together keep the plan's row order (openapi list, owner Q539 a; was the higher number first)", async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const taskTypeId = TASK_TYPES.find(
    (item) => item.farmId === 'f1' && item.name === 'Ot biçini',
  )!.id;
  const line = (parcelId: string) => ({ parcelId, taskTypeId, planText: 'x' });
  const created = await fieldWorkApi.createPlan({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: addDaysIso(todayIso(), 1),
    responsibleId: 'u-owner',
    payMode: 'DAILY',
    workers: [],
    staffIds: ['emp-f1-1'],
    entries: [line('f1k1'), line('f1k2')],
  });
  const [first, second] = created.entries.map((entry) => entry.docNo);
  const journal = await fieldWorkApi.journal('f1', {
    from: '',
    to: '',
    parcelId: '',
    status: '',
    group: '',
  });
  const docs = journal.map((entry) => entry.docNo);
  expect(docs.indexOf(first!)).toBeLessThan(docs.indexOf(second!));
});

test('journal range: an old pending line stays only while the dates are untouched (FW-01 gate G-7, P:10998-11004)', async () => {
  const old = db.workEntries.find((entry) => entry.docNo === 'Sİ-025')!;
  expect(old.status).toBe('PENDING');
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  // The default range keeps the old pending line (`fwIsDefault0`).
  expect(await screen.findByText('Sİ-025')).toBeInTheDocument();
  // A date the user set is a plain range: the line dated 20.12.2025 drops out.
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.from')), {
    target: { value: addDaysIso(todayIso(), -20) },
  });
  await waitFor(() => expect(screen.queryByText('Sİ-025')).toBeNull());
  // «Təmizlə» shows every line again.
  await user.click(screen.getByRole('button', { name: t('common.actions.clear') }));
  expect(await screen.findByText('Sİ-025')).toBeInTheDocument();
});

test('journal range: the dates and filters survive leaving the module (journal range gate G-1, P:6973, P:11019-11022)', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  // A fixed date inside the seed's PENDING lines (2026-10-21 .. 10-27), after Sİ-025 (2025-12-20): a date counted
  // back from today ran past the newest seed line as days passed (failed from 2026-11-17). The to date is fixed too:
  // on 2026-11-20 the default from (a month back) was 2026-10-20 itself, so changing only from changed nothing.
  const from = '2026-10-20';
  const to = '2026-10-31';
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.from')), { target: { value: from } });
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.to')), { target: { value: to } });
  fireEvent.change(screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }), {
    target: { value: 'PENDING' },
  });
  await waitFor(() => expect(screen.queryByText('Sİ-025')).toBeNull());
  // Leave the module and come back (a new mount).
  cleanup();
  renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  expect(screen.getByLabelText(t('fieldWork.journal.from'))).toHaveValue(from);
  expect(screen.getByLabelText(t('fieldWork.journal.to'))).toHaveValue(to);
  expect(screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') })).toHaveValue(
    'PENDING',
  );
  await waitFor(() => expect(screen.getAllByRole('row').length).toBeGreaterThan(1));
  expect(screen.queryByText('Sİ-025')).toBeNull();
});

test('journal range: the to date, a reversed range and «Bütün bağlar» are plain ranges too (journal range gate G-2, P:11004)', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  expect(await screen.findByText('Sİ-025')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.to')), {
    target: { value: addDaysIso(todayIso(), -1) },
  });
  await waitFor(() => expect(screen.queryByText('Sİ-025')).toBeNull());
  // Reversed: the warning, no lines.
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.from')), {
    target: { value: addDaysIso(todayIso(), 5) },
  });
  expect(await screen.findByText(t('fieldWork.journal.rangeReversed'))).toBeInTheDocument();
  // «Bütün bağlar» keeps the changed range: still no old pending line.
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await waitFor(() => expect(screen.queryByText('Sİ-025')).toBeNull());
});

test('journal range closeout: the tab and the attendance month survive leaving the module (gate G-5, G-6, P:14521-14522, P:14546)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  fireEvent.change(await screen.findByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-10' },
  });
  cleanup();
  renderApp(MODULE_PATHS.fieldWork);
  expect(await screen.findByLabelText(t('fieldWork.attendance.month'))).toHaveValue('2026-10');
  // A header farm switch keeps the month too.
  useFarmScopeStore.setState({ selection: 'f2' });
  await waitFor(() =>
    expect(screen.getByLabelText(t('fieldWork.attendance.month'))).toHaveValue('2026-10'),
  );
});

test('Q66 b: a sign-out clears the journal and attendance view for the next user (owner 2026-11-08)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.from')), {
    target: { value: addDaysIso(todayIso(), -20) },
  });
  fireEvent.change(screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }), {
    target: { value: 'PENDING' },
  });
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  fireEvent.change(await screen.findByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-09' },
  });
  await user.click(screen.getByRole('button', { name: t('auth.logout') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  cleanup();

  signInAs('menecer@shoomla.az');
  const next = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  expect(screen.getByLabelText(t('fieldWork.journal.from'))).toHaveValue(
    defaultJournalView().filters.from,
  );
  expect(screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') })).toHaveValue(
    '',
  );
  await next.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  expect(await screen.findByLabelText(t('fieldWork.attendance.month'))).toHaveValue(
    todayIso().slice(0, 7),
  );
});

test('Q66 b: the session ending on its own (refresh refused) clears the view too', () => {
  useSessionStore.getState().startSession('token-before-expiry');
  useJournalViewStore.getState().setView({ search: 'Sİ-01', tab: 'attendance' });
  // What `createSessionBridge` does when the refresh is refused.
  useSessionStore.getState().endSession();
  expect(useJournalViewStore.getState().view).toBeNull();
});

test('journal range closeout: an emptied date, a future pending line, a range with a status (gate G-2, P:11004)', async () => {
  const future = db.workEntries.find((entry) => entry.docNo === 'Sİ-011')!;
  db.workEntries.push({
    ...future,
    id: 'we-future',
    docNo: 'Sİ-098',
    businessDate: addDaysIso(todayIso(), 5),
  });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  // The default range keeps a future pending line too (`fwIsDefault0`).
  expect(await screen.findByText('Sİ-098')).toBeInTheDocument();
  // An emptied «to» means no upper limit: the future line stays, the old one is out of the from date.
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.to')), { target: { value: '' } });
  await waitFor(() => expect(screen.queryByText('Sİ-025')).toBeNull());
  expect(screen.getByText('Sİ-098')).toBeInTheDocument();
  // A status with the range: only pending lines of the range.
  fireEvent.change(screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }), {
    target: { value: 'COMPLETED' },
  });
  await waitFor(() => expect(screen.queryByText('Sİ-098')).toBeNull());
  // A reversed range lists nothing.
  fireEvent.change(screen.getByLabelText(t('fieldWork.journal.to')), {
    target: { value: addDaysIso(todayIso(), -40) },
  });
  expect(await screen.findByText(t('fieldWork.journal.rangeReversed'))).toBeInTheDocument();
  await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(1));
});

test('plan drawer: after a backend refusal the focus is on the field or back on «Saxla», never the page body (check-order gate G-5)', async () => {
  let answer: 'R-17' | 'N2' = 'R-17';
  server.use(
    http.post(`${env.apiBaseUrl}/v1/work-entries`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'refused',
            rule: answer,
            details: answer === 'R-17' ? { field: 'date' } : { case: 'NO_RECORD' },
          },
        },
        { status: 422 },
      ),
    ),
  );
  const { user } = await openJournal('sahib@shoomla.az');
  await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('fieldWork.plan.title') }));
  await pick(user, drawer.getByRole('combobox', { name: t('fieldWork.plan.task') }), 'Ot biçini');
  await user.type(drawer.getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  const reason = drawer.queryByPlaceholderText('səbəb (ən azı 5 hərf)');
  if (reason) await user.type(reason, 'günorta keçdi');
  await user.click(drawer.getByRole('button', { name: t('common.actions.save') }));
  // R-17: the date field that the answer names.
  await waitFor(() => expect(document.activeElement).toHaveAttribute('type', 'date'));
  answer = 'N2';
  // A browser drops the focus of a button that turns disabled to the body a few ms later (Chrome measured 2026-11-08:
  // disabled at 67 ms, BODY at 72 ms); jsdom keeps it, which hid the bug (live focus stayed on BODY). Do the same.
  const save = drawer.getByRole('button', { name: t('common.actions.save') });
  const observer = new MutationObserver(() => {
    if (!save.hasAttribute('disabled')) return;
    setTimeout(() => {
      if (document.activeElement === save) save.blur();
    }, 5);
  });
  observer.observe(save, { attributes: true, attributeFilter: ['disabled'] });
  await user.click(save);
  await waitFor(() => expect(save).not.toBeDisabled());
  await waitFor(() => expect(document.activeElement).toBe(save));
  observer.disconnect();
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

describe('S4 request buttons', () => {
  test('RB-61: the plan save sends one POST, busy, the drawer cannot be cancelled meanwhile', async () => {
    const posts = recordRequests('POST', /\/v1\/work-entries$/);
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    await waitFor(() => expect(within(drawer).getAllByText('100 ₼')).toHaveLength(2));
    await pick(
      user,
      within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
      'Ot biçini',
    );
    await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
    const save = within(drawer).getByRole('button', { name: t('common.actions.save') });
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(within(drawer).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: t('fieldWork.plan.title') })).toBeNull(),
    );
    expect(posts).toHaveLength(1);
  });

  test('RB-56: «Ləğv et» sends one cancel, busy, the dialog cannot be left meanwhile', async () => {
    const posts = recordRequests('POST', /\/cancel$/);
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(
      within(rowOf('Sİ-011')).getByRole('button', {
        name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false }),
      'Yağış yağdı',
    );
    const submit = within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') });
    await slowDoubleClick(submit);
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(within(dialog).getByRole('button', { name: t('fieldWork.cancel.back') })).toBeDisabled();
    await waitFor(() =>
      expect(
        within(rowOf('Sİ-011')).getByText(t('fieldWork.status.CANCELLED')),
      ).toBeInTheDocument(),
    );
    expect(posts).toHaveLength(1);
  });

  test('RB-57: «İşi tamamla» sends one complete, busy, the dialog cannot be closed meanwhile', async () => {
    const posts = recordRequests('POST', /\/complete$/);
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(
      within(rowOf('Sİ-012')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '1500');
    const [assignedBy, paidBy] = within(dialog).getAllByRole('combobox').slice(1);
    await pick(user, assignedBy!, 'Elşən Quliyev');
    await pick(user, paidBy!, 'Elçin Şəfa (siz)');
    const submit = within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') });
    await slowDoubleClick(submit);
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(within(dialog).getByRole('button', { name: t('common.actions.close') })).toBeDisabled();
    await waitFor(() =>
      expect(
        within(rowOf('Sİ-012')).getByText(t('fieldWork.status.COMPLETED')),
      ).toBeInTheDocument(),
    );
    expect(posts).toHaveLength(1);
  }, 20_000);

  test('RB-58: the water «Yadda saxla» sends one PUT with the spinner', async () => {
    const puts = recordRequests('PUT', /\/water$/);
    const { user } = await openJournal('sahib@shoomla.az');
    await user.click(
      within(rowOf('Sİ-018')).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-018' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-018/ });
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
    const lake = within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') });
    await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
    await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '3');
    const release = holdRequests('put', '/v1/work-entries/:id/water');
    const save = within(detail).getByRole('button', { name: t('common.actions.save') });
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(save.querySelector('[data-spinner]')).not.toBeNull();
    // Gate G-2: «Bağla» waits for the answer.
    await waitFor(() =>
      expect(
        within(detail)
          .getAllByRole('button', { name: t('common.actions.close') })
          .at(-1),
      ).toBeDisabled(),
    );
    release();
    expect(await screen.findByText(t('fieldWork.water.saved'))).toBeInTheDocument();
    expect(puts).toHaveLength(1);
  });

  test('RB-59, RB-60: the PHI resolve and its undo each send one request with the spinner', async () => {
    // The mark and its undo (openapi `POST …/phi-resolution`, `POST …/phi-reopen`, BW8g4).
    const puts = recordRequests('POST', /\/phi-resolution$/);
    const deletes = recordRequests('POST', /\/phi-reopen$/);
    const { user } = await openJournal('sahib@shoomla.az');
    await user.selectOptions(
      screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }),
      'PHI',
    );
    await waitFor(() => expect(screen.queryByText('Sİ-001')).not.toBeInTheDocument());
    await user.click(
      within(rowOf('Sİ-027')).getByRole('button', { name: t('fieldWork.flags.phi') }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-027/ });
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolve') }));
    await user.type(
      within(detail).getByLabelText(t('fieldWork.phi.resolveReason')),
      'Partiya ayrıca satıldı',
    );
    const release = holdRequests('post', '/v1/work-entries/:id/phi-resolution');
    const confirm = within(detail).getByRole('button', { name: t('fieldWork.phi.resolveConfirm') });
    await slowDoubleClick(confirm);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(confirm.querySelector('[data-spinner]')).not.toBeNull();
    expect(
      within(detail).getByRole('button', { name: t('fieldWork.phi.resolveCancel') }),
    ).toBeDisabled();
    await waitFor(() =>
      expect(
        within(detail)
          .getAllByRole('button', { name: t('common.actions.close') })
          .at(-1),
      ).toBeDisabled(),
    );
    release();
    expect(await screen.findByText(t('fieldWork.phi.resolved'))).toBeInTheDocument();
    expect(puts).toHaveLength(1);

    await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.undo') }));
    const ask = await screen.findByRole('dialog', {
      name: t('fieldWork.phi.undoTitle', { docNo: 'Sİ-027' }),
    });
    const undo = within(ask).getByRole('button', { name: t('fieldWork.phi.undo') });
    await slowDoubleClick(undo);
    expect(undo).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByText(t('fieldWork.phi.undone'))).toBeInTheDocument();
    expect(deletes).toHaveLength(1);
  });
});
