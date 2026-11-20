import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 FW-19 (owner answer docs/OWNER_QUESTIONS_2026-11-03.md:443; group question file
// docs/questions/fw19-owner-answers.md). FW-19a: the Aqronom reads «Sahə işləri», view only
// (docs/inventory/drafts/fieldwork-aqronom-view.md B-1 .. B-12).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const AQRONOM = 'aqronom@shoomla.az';
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;
const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });

async function openJournal(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

const openEntry = async (user: ReturnType<typeof renderApp>['user'], docNo: string) => {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
};

test('FW-19a B-1: the Aqronom lands on «Bağlar & Torpaq» and the nav lists «Sahə işləri»', async () => {
  signInAs(AQRONOM);
  const { router } = renderApp('/');
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  expect(
    await within(nav).findByRole('link', { name: t('shell.nav.fieldWork') }),
  ).toBeInTheDocument();
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
});

test('FW-19a B-2, B-3: the journal with the banner, no «Yeni iş qeydi», a pending row with the eye only', async () => {
  await openJournal(AQRONOM);
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('fieldWork.add') })).not.toBeInTheDocument();
  const row = rowOf('Sİ-011');
  expect(
    within(row).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-011' }),
    }),
  ).toBeInTheDocument();
  expect(
    within(row).queryByRole('button', { name: t('fieldWork.journal.complete') }),
  ).not.toBeInTheDocument();
  expect(
    within(row).queryByRole('button', {
      name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
    }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('FW-19a I-8 (Q120 a): the Aqronom sees the wages masked, as the Operator', async () => {
  await openJournal(AQRONOM);
  expect(screen.queryByText('67,50 ₼')).not.toBeInTheDocument();
});

test('FW-19a B-4: the detail of a pending line has no «Tamamla»', async () => {
  const { user } = await openJournal(AQRONOM);
  const detail = await openEntry(user, 'Sİ-011');
  expect(
    within(detail).queryByRole('button', { name: t('fieldWork.journal.complete') }),
  ).not.toBeInTheDocument();
});

test('FW-19a B-5, B-6: no water write and no PHI resolve in the detail', async () => {
  const { user } = await openJournal(AQRONOM);
  const water = await openEntry(user, 'Sİ-018');
  expect(
    within(water).getByText(t('fieldWork.water.missingDetail', BASE_TERMS)),
  ).toBeInTheDocument();
  expect(
    within(water).queryByRole('button', { name: t('fieldWork.water.write') }),
  ).not.toBeInTheDocument();
  await user.click(within(water).getByRole('button', { name: t('common.actions.close') }));
  const phi = await openEntry(user, 'Sİ-027');
  expect(
    within(phi).queryByRole('button', { name: t('fieldWork.phi.resolve') }),
  ).not.toBeInTheDocument();
});

test('FW-19a B-9: «Bütün bağlar» gives the Aqronom the merged journal, eye only', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await openJournal(AQRONOM);
  expect(screen.queryByRole('button', { name: t('fieldWork.add') })).not.toBeInTheDocument();
  expect(screen.queryAllByRole('button', { name: t('fieldWork.journal.complete') })).toHaveLength(
    0,
  );
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('FW-19a B-10: a failed list read shows the error state with retry', async () => {
  server.use(
    http.get(`${v1}/work-entries`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  signInAs(AQRONOM);
  renderApp(MODULE_PATHS.fieldWork);
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
});

test('FW-19a B-11: the Mühasib still has no «Sahə işləri»', async () => {
  signInAs('muhasib@shoomla.az');
  const { router } = renderApp(MODULE_PATHS.fieldWork);
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.fieldWork));
  expect(
    within(nav).queryByRole('link', { name: t('shell.nav.fieldWork') }),
  ).not.toBeInTheDocument();
});

// FW-19b: the Operator cancels a pending plan (docs/inventory/drafts/fieldwork-operator-cancel.md B-1 .. B-9).
const OPERATOR = 'operator@shoomla.az';
const cancelButton = (docNo: string) =>
  within(rowOf(docNo)).queryByRole('button', {
    name: t('fieldWork.journal.cancelEntry', { docNo }),
  });
const openCancel = async (user: ReturnType<typeof renderApp>['user'], docNo: string) => {
  await user.click(cancelButton(docNo)!);
  return screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
};

test('FW-19b B-1, B-2: the Operator gets the ✕ on a pending row only', async () => {
  await openJournal(OPERATOR);
  expect(cancelButton('Sİ-011')).toBeInTheDocument();
  expect(cancelButton('Sİ-001')).not.toBeInTheDocument();
});

test('FW-19b B-3 .. B-5: the reason gate, one request with the trimmed reason, the row turns «ləğv»', async () => {
  const seen = recordRequests('POST', '/cancel');
  const { user } = await openJournal(OPERATOR);
  const dialog = await openCancel(user, 'Sİ-011');
  const submit = within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') });
  const reason = within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false });
  expect(submit).toBeDisabled();
  await user.type(reason, '  ab ');
  expect(submit).toBeDisabled();
  await user.clear(reason);
  await user.type(reason, ' Yağış yağdı ');
  await user.click(submit);
  await waitFor(() =>
    expect(within(rowOf('Sİ-011')).getByText(t('fieldWork.status.CANCELLED'))).toBeInTheDocument(),
  );
  expect(seen).toHaveLength(1);
  expect(
    screen.queryByRole('dialog', { name: t('fieldWork.cancel.title') }),
  ).not.toBeInTheDocument();
  expect(cancelButton('Sİ-011')).not.toBeInTheDocument();
});

test('FW-19b B-6: a double click sends one cancel', async () => {
  const seen = recordRequests('POST', '/cancel');
  const { user } = await openJournal(OPERATOR);
  const dialog = await openCancel(user, 'Sİ-011');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false }),
    'Yağış',
  );
  await slowDoubleClick(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
  await waitFor(() => expect(seen).toHaveLength(1));
});

test('FW-19b B-7: a refused cancel (403) shows the error and keeps the dialog', async () => {
  server.use(
    http.post(`${v1}/work-entries/:id/cancel`, () =>
      HttpResponse.json({ error: { code: 'FORBIDDEN_SCOPE', message: 'no' } }, { status: 403 }),
    ),
  );
  const { user } = await openJournal(OPERATOR);
  const dialog = await openCancel(user, 'Sİ-011');
  await user.type(
    within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false }),
    'Yağış',
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: t('fieldWork.cancel.title') })).toBeInTheDocument();
  await waitFor(() =>
    expect(
      within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }),
    ).toBeEnabled(),
  );
});

// FW-19c: the attendance tab for Baxış and Aqronom, view only (docs/inventory/drafts/fieldwork-attendance-viewers.md).
async function openAttendanceAs(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const tab = screen.getByRole('button', { name: t('fieldWork.tabs.attendance') });
  await app.user.click(tab);
  return { ...app, tab };
}
const crewCard = async () =>
  (await screen.findByRole('heading', { name: t('fieldWork.attendance.crewTitle') })).closest(
    'section',
  )!;
const toOctober = () =>
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-10' },
  });

test.each(['baxis@shoomla.az', AQRONOM])(
  'FW-19c B-1, B-2: %s opens the tab: today card, month sheet, no write, no approve',
  async (email) => {
    const { tab } = await openAttendanceAs(email);
    expect(tab).toBeEnabled();
    expect(tab).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText(t('fieldWork.attendance.todayTitle'))).toBeInTheDocument();
    expect(screen.getByLabelText(t('fieldWork.attendance.month'))).toBeInTheDocument();
    expect(await crewCard()).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: t('fieldWork.attendance.write') }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: t('fieldWork.attendance.approve') }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  },
);

test('FW-19c B-3 (Q122 a): a view role reads «Bu gün hələ yazılmayıb» without the button name', async () => {
  db.attendanceDays = db.attendanceDays.filter((item) => item.day !== todayIso());
  await openAttendanceAs('baxis@shoomla.az');
  expect(await screen.findByText(t('fieldWork.attendance.todayEmptyView'))).toBeInTheDocument();
  expect(screen.queryByText(t('fieldWork.attendance.todayEmpty'))).not.toBeInTheDocument();
});

test('FW-19c B-4: a pending day shows the badge to Baxış', async () => {
  await openAttendanceAs('baxis@shoomla.az');
  expect(
    await screen.findByText(t('fieldWork.attendance.pendingBadge', { count: 1 })),
  ).toBeInTheDocument();
});

test('FW-19c I-6: the sheet shows Baxış the ₼ sums', async () => {
  await openAttendanceAs('baxis@shoomla.az');
  toOctober();
  await waitFor(async () => expect((await crewCard()).textContent).toMatch(/₼/));
});

test('FW-19c I-6 (Q120 a): the sheet hides the ₼ sums from the Aqronom', async () => {
  await openAttendanceAs(AQRONOM);
  toOctober();
  const card = await crewCard();
  await within(card).findAllByText(/adam-gün/);
  expect(card.textContent).not.toMatch(/₼/);
});

test('FW-19c B-6: a staff row opens the staff month', async () => {
  const { user } = await openAttendanceAs('baxis@shoomla.az');
  toOctober();
  const staff = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
  await user.click(await within(staff).findByRole('button', { name: /Elşən Quliyev/ }));
  expect(await screen.findByRole('dialog', { name: 'Elşən Quliyev' })).toBeInTheDocument();
});

test('FW-19c B-7: a failed day read shows the error state', async () => {
  server.use(
    http.get(`${v1}/attendance-days`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  await openAttendanceAs('baxis@shoomla.az');
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
});

// FW-19d (owner Q121 a): the Operator reads the month sheet with the ₼ sums masked
// (docs/inventory/drafts/fieldwork-attendance-operator-sheet.md).
test('FW-19d B-1, B-2: the Operator gets the month sheet without the ₼ sums', async () => {
  await openAttendanceAs(OPERATOR);
  expect(screen.getByRole('button', { name: t('fieldWork.attendance.write') })).toBeInTheDocument();
  toOctober();
  const card = await crewCard();
  await within(card).findAllByText(/adam-gün/);
  expect(card.textContent).not.toMatch(/₼/);
});

test('FW-19d B-3: the Operator opens a staff month', async () => {
  const { user } = await openAttendanceAs(OPERATOR);
  toOctober();
  const staff = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
  await user.click(await within(staff).findByRole('button', { name: /Elşən Quliyev/ }));
  expect(await screen.findByRole('dialog', { name: 'Elşən Quliyev' })).toBeInTheDocument();
});

test('FW-19d B-4: a failed sheet read shows the error state', async () => {
  server.use(
    http.get(`${v1}/work-entries/attendance`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  await openAttendanceAs(OPERATOR);
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
});
