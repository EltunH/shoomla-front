import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);

async function openAttendance(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  return app;
}

const yesterday = () => addDaysIso(todayIso(), -1);

test('the October sheet shows the backend joins of attendance and work facts', async () => {
  const { user } = await openAttendance('sahib@shoomla.az');
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
    target: { value: '2026-10' },
  });

  // 20.10: 6 harvesters came, 8 were written to work - the backend's «over» line.
  // Waiting for it also waits for the October answer: the sheet opens on the current month.
  expect(
    await screen.findByText(
      t('fieldWork.attendance.over', {
        list: t('fieldWork.attendance.overLine', {
          name: 'Həmyəlidən gələnlər',
          came: 6,
          worked: 8,
          difference: 2,
        }),
      }),
    ),
  ).toBeInTheDocument();
  const staffCard = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
  // Elşən Quliyev came on 22.10 and 25.10 but worked only on 22.10.
  const elsen = within(staffCard).getByRole('button', { name: /Elşən Quliyev/ });
  expect(
    within(elsen).getByText(t('fieldWork.attendance.cameDays', { count: 2 })),
  ).toBeInTheDocument();
  expect(
    within(elsen).getByText(t('fieldWork.attendance.unassignedDays', { count: 1 })),
  ).toBeInTheDocument();

  // Staff month: the lines he worked on open the work detail.
  await user.click(elsen);
  const month = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
  await user.click(within(month).getByRole('button', { name: /Sİ-008/ }));
  expect(await screen.findByRole('dialog', { name: /Sİ-008/ })).toBeInTheDocument();
});

test('the brigade records today; the record shows on the today card', async () => {
  const { user } = await openAttendance('sahib@shoomla.az');
  expect(screen.getByText(t('fieldWork.attendance.todayEmpty'))).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  await user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
  );
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.save') }));

  // f1 staff: Elşən, Rauf and the two drivers (15e-2, AN-63) - drivers are employees too.
  expect(
    await screen.findByText(
      t('fieldWork.attendance.todayFilled', { staff: 4, crews: '—', who: 'Elçin Şəfa' }),
    ),
  ).toBeInTheDocument();
});

test('a past day written by the Operator waits for the Sahib', async () => {
  const day = yesterday();
  // No seeded record may already sit on that day, whatever today is.
  db.attendanceDays = [];
  const operator = await openAttendance('operator@shoomla.az');
  // The Operator writes the day records but has no monthly sheet (PF F-11).
  expect(screen.queryByLabelText(t('fieldWork.attendance.month'))).not.toBeInTheDocument();
  await operator.user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  fireEvent.change(within(dialog).getByLabelText(t('fieldWork.attendance.day')), {
    target: { value: day },
  });
  await operator.user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
  );
  await operator.user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.attendance.save') }),
  );
  await waitFor(() =>
    expect(db.attendanceDays.find((item) => item.day === day)).toMatchObject({
      status: 'PENDING',
      updatedByName: 'Rəşad Hüseynov',
    }),
  );
});

test('the Sahib approves a pending day from the dialog', async () => {
  const day = yesterday();
  db.attendanceDays = [
    {
      id: 'att-f1-test',
      farmId: 'f1',
      day,
      staffIds: ['emp-f1-1'],
      crews: [],
      note: null,
      status: 'PENDING',
      updatedByName: 'Rəşad Hüseynov',
      updatedAt: `${day}T08:00:00.000Z`,
      approvedByName: null,
      approvedAt: null,
    },
  ];
  const { user } = await openAttendance('sahib@shoomla.az');
  expect(
    await screen.findByText(t('fieldWork.attendance.pendingBadge', { count: 1 })),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  fireEvent.change(within(dialog).getByLabelText(t('fieldWork.attendance.day')), {
    target: { value: day },
  });
  expect(
    within(dialog).getByText(
      t('fieldWork.attendance.pending', { who: 'Rəşad Hüseynov', when: formatDate(day) }),
    ),
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.approve') }));
  await waitFor(() => expect(db.attendanceDays[0]?.status).toBe('CONFIRMED'));
});
