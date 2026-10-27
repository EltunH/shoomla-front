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
  expect(docNos.slice(0, 3)).toEqual(['Sİ-012', 'Sİ-011', 'Sİ-009']);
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
    screen.getByText(t('fieldWork.journal.counter', { shown: 1, total: 12 })),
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
  expect(
    await within(drawer).findByText(t('fieldWork.plan.wageFooter', { count: 4 })),
  ).toBeInTheDocument();
});
