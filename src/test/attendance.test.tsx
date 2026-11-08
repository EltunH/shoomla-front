import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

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
  // The seed writes today's attendance (FW-12); this test starts from an unwritten day.
  db.attendanceDays = db.attendanceDays.filter((item) => item.day !== todayIso());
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
  // Gate FW-08 G-2: «SAHİB» in capitals (P:14594).
  expect(
    await screen.findByText(`Keçmiş günə yazıldı — SAHİB təsdiqi gözləyir (${formatDate(day)})`),
  ).toBeInTheDocument();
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
  // Gate FW-08 G-3: «⚠ » and the time of the write (P:14602).
  expect(
    within(dialog).getByText(
      `⚠ SAHİB TƏSDİQİ GÖZLƏYİR — keçmiş günə yazılıb: Rəşad Hüseynov · ${formatDateTime(`${day}T08:00:00.000Z`)}`,
    ),
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.approve') }));
  await waitFor(() => expect(db.attendanceDays[0]?.status).toBe('CONFIRMED'));
});

// FW-08 (audit; map wiki/prototype/Field Work Attendance Dialog Logic.md §1, §3, §6, §7; P:14579-14595, P:16892).
async function openDialog(email = 'sahib@shoomla.az') {
  const app = await openAttendance(email);
  await app.user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  return { ...app, dialog };
}
const saveButton = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: t('fieldWork.attendance.save') });

test('FW-08: an untouched dialog keeps «Saxla» grey but clickable and says «Dəyişiklik yoxdur» (P:14583, P:16892)', async () => {
  db.attendanceDays = [];
  const { user, dialog } = await openDialog();
  expect(saveButton(dialog)).toBeEnabled();
  expect(saveButton(dialog)).toHaveClass('bg-disabled');
  await user.click(saveButton(dialog));
  // Gate FW-08 G-1: a red error toast, like the prototype's `_toastKind` (P:7538).
  expect(
    (await screen.findByText('Dəyişiklik yoxdur — saxlamağa ehtiyac qalmadı.')).closest(
      '[role="alert"]',
    ),
  ).not.toBeNull();
  expect(
    screen.getByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
  ).toBeInTheDocument();
});

test('FW-08: an empty day is saved with «Boş gün yazıldı …» once something was touched (P:14594)', async () => {
  db.attendanceDays = [];
  const { user, dialog } = await openDialog();
  // Tick and untick: still a change (P:14580), the day stays empty.
  await user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.clear') }));
  await user.click(saveButton(dialog));
  expect(
    await screen.findByText(`Boş gün yazıldı — ${formatDate(todayIso())} heç kim gəlməyib`),
  ).toBeInTheDocument();
});

test('FW-08: a saved day says «Bu tarixin qeydi göstərilir …», a change turns it into «DÜZƏLİŞ kimi yazılacaq» (P:14603-14604)', async () => {
  const { user, dialog } = await openDialog();
  await user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
  );
  await user.click(saveButton(dialog));
  await screen.findByText(`Davamiyyət yadda saxlandı — ${formatDate(todayIso())}`);
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const again = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  expect(
    within(again).getByText(
      /^Bu tarixin qeydi göstərilir — Elçin Şəfa · .*\. Dəyişməsən heç nə yazılmır\.$/,
    ),
  ).toBeInTheDocument();
  // The note is not prefilled from the record (P:16885).
  expect(within(again).getByPlaceholderText(t('fieldWork.attendance.note'))).toHaveValue('');
  await user.type(within(again).getByPlaceholderText(t('fieldWork.attendance.note')), 'yağış');
  expect(
    within(again).getByText(
      `Dəyişiklik var — saxlasan ${formatDate(todayIso())} qeydinə DÜZƏLİŞ kimi yazılacaq (auditə düşür).`,
    ),
  ).toBeInTheDocument();
});

test('FW-08: a day outside the window: red banner, a click on «Saxla» says why (P:14582, P:14602)', async () => {
  const { user, dialog } = await openDialog();
  fireEvent.change(within(dialog).getByLabelText(t('fieldWork.attendance.day')), {
    target: { value: addDaysIso(todayIso(), -5) },
  });
  expect(saveButton(dialog)).toBeEnabled();
  await user.click(saveButton(dialog));
  expect(
    await screen.findByText(/^Davamiyyət yalnız bu gün \+ 3 gün geriyə yazılır/),
  ).toBeInTheDocument();
});

test('FW-08: the summary counts the day-wage heads, not the lines (P:14576, P:1278)', async () => {
  db.attendanceDays = [];
  const { user, dialog } = await openDialog();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.addCrew') }));
  const counts = within(dialog).getAllByLabelText(t('fieldWork.attendance.count'));
  await user.type(counts[counts.length - 1]!, '5');
  expect(within(dialog).getByText(/günəmuzd 5 nəfər/)).toBeInTheDocument();
});

// FW-08 gate round 1 (docs/inventory/gates/fieldwork-attendance-save.md).
const dayInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(t('fieldWork.attendance.day'));
const record = (day: string, status: 'PENDING' | 'CONFIRMED') => ({
  id: `att-f1-${day}`,
  farmId: 'f1',
  day,
  staffIds: ['emp-f1-1'],
  crews: [],
  note: null,
  status,
  updatedByName: 'Rəşad Hüseynov',
  updatedAt: `${day}T08:00:00.000Z`,
  approvedByName: null,
  approvedAt: null,
});

test('FW-08 G-4: a pending day older than the window is approved from the red banner (P:1238-1240)', async () => {
  const day = addDaysIso(todayIso(), -6);
  db.attendanceDays = [record(day, 'PENDING')];
  const { user, dialog } = await openDialog();
  fireEvent.change(dayInput(dialog), { target: { value: day } });
  const banner = within(dialog)
    .getByText(/^Bu tarix yazı pəncərəsindən kənardır/)
    .closest('div');
  if (!banner) throw new Error('no banner');
  await user.click(within(banner).getByRole('button', { name: t('fieldWork.attendance.approve') }));
  await waitFor(() => expect(db.attendanceDays[0]?.status).toBe('CONFIRMED'));
});

test('FW-08 G-5: a saved day outside the window shows its record (P:14556-14558)', async () => {
  const day = addDaysIso(todayIso(), -6);
  db.attendanceDays = [record(day, 'CONFIRMED')];
  const { dialog } = await openDialog();
  fireEvent.change(dayInput(dialog), { target: { value: day } });
  expect(await within(dialog).findByText(/^1 daimi işçi · günəmuzd 0 nəfər$/)).toBeInTheDocument();
});

test('FW-08 G-6, G-9, G-10: the note survives a date change, the last date reopens, an empty date is today (P:14606, P:14595, P:14614, P:14555)', async () => {
  db.attendanceDays = [];
  const { user, dialog } = await openDialog();
  const note = within(dialog).getByPlaceholderText(t('fieldWork.attendance.note'));
  await user.type(note, 'yağış');
  fireEvent.change(dayInput(dialog), { target: { value: yesterday() } });
  expect(note).toHaveValue('yağış');
  fireEvent.change(dayInput(dialog), { target: { value: '' } });
  expect(dayInput(dialog)).toHaveValue(todayIso());
  fireEvent.change(dayInput(dialog), { target: { value: yesterday() } });
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.cancel') }));
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const again = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  expect(dayInput(again)).toHaveValue(yesterday());
});

test('FW-08 G-7: day-wage rows of 0, negative or text are dropped silently on save (P:14584)', async () => {
  db.attendanceDays = [];
  const { user, dialog } = await openDialog();
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.addCrew') }));
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.addCrew') }));
  const counts = within(dialog).getAllByLabelText(t('fieldWork.attendance.count'));
  await user.type(counts.at(-2)!, '-3');
  await user.type(counts.at(-1)!, 'abc');
  await user.click(saveButton(dialog));
  expect(
    await screen.findByText(`Boş gün yazıldı — ${formatDate(todayIso())} heç kim gəlməyib`),
  ).toBeInTheDocument();
  expect(db.attendanceDays[0]?.crews).toEqual([]);
});

test('FW-08 G-11: the period lock is checked before anything else (P:14582, P:7758)', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/farm-settings`, ({ request }) => {
      const farmId = new URL(request.url).searchParams.get('farmId') ?? '';
      return ok({ ...FARM_SETTINGS[farmId], lockDate: todayIso() });
    }),
  );
  const { user, dialog } = await openDialog();
  await user.click(saveButton(dialog));
  expect(
    await screen.findByText(
      t('common.errors.periodLocked', { farm: 'Quba Bağı', date: formatDate(todayIso()) }),
    ),
  ).toBeInTheDocument();
  expect(screen.queryByText('Dəyişiklik yoxdur — saxlamağa ehtiyac qalmadı.')).toBeNull();
});

test.each([
  ['+3', 3],
  ['3abc', 3],
  ['1 000', 1000],
  ['2.5.1', 251],
])(
  'FW-08 R2-1: a day-wage count «%s» is read like the prototype (%d heads, P:8379-8382)',
  async (typed, heads) => {
    db.attendanceDays = [];
    const { user, dialog } = await openDialog();
    await user.click(
      within(dialog).getByRole('button', { name: t('fieldWork.attendance.addCrew') }),
    );
    const counts = within(dialog).getAllByLabelText(t('fieldWork.attendance.count'));
    await user.type(counts.at(-1)!, typed);
    expect(within(dialog).getByText(new RegExp(`günəmuzd ${heads} nəfər`))).toBeInTheDocument();
    await user.click(saveButton(dialog));
    await screen.findByText(`Davamiyyət yadda saxlandı — ${formatDate(todayIso())}`);
    expect(db.attendanceDays[0]?.crews.map((crew) => crew.count)).toEqual([heads]);
  },
);

test('FW-08 R2-2: a slow per-day read does not overwrite edits made meanwhile', async () => {
  const day = addDaysIso(todayIso(), -6);
  db.attendanceDays = [record(day, 'CONFIRMED')];
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`${env.apiBaseUrl}/v1/attendance-days`, async ({ request }) => {
      if (new URL(request.url).searchParams.get('from') !== day) return undefined;
      await gate;
      return undefined;
    }),
  );
  const { user, dialog } = await openDialog();
  fireEvent.change(dayInput(dialog), { target: { value: day } });
  await user.click(
    within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
  );
  const ticked = within(dialog).getByText(/^\d+ daimi işçi · /).textContent;
  release();
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(within(dialog).getByText(/^\d+ daimi işçi · /).textContent).toBe(ticked);
  expect(ticked).not.toMatch(/^1 daimi/);
});
