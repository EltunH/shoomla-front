import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { EMPLOYEES, staffName, WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { settingsResponse } from '@/mocks/handlers/farmSettings';
import { ok } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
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
      t('fieldWork.attendance.todayFilled', { staff: 4, crews: 0, who: '—' }),
    ),
  ).toBeInTheDocument();
});

test('a past day written by the Operator waits for the Sahib', async () => {
  const day = yesterday();
  // No seeded record may already sit on that day, whatever today is.
  db.attendanceDays = [];
  const operator = await openAttendance('operator@shoomla.az');
  // The Operator writes the day records and reads the month sheet too (owner Q121 a, FW-19d).
  expect(screen.getByLabelText(t('fieldWork.attendance.month'))).toBeInTheDocument();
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
      names: {},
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
      `⚠ SAHİB TƏSDİQİ GÖZLƏYİR — keçmiş günə yazılıb: — · ${formatDateTime(`${day}T08:00:00.000Z`)}`,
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
      /^Bu tarixin qeydi göstərilir — — · .*\. Dəyişməsən heç nə yazılmır\.$/,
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
  names: {},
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
  // The typed note: «Ləğv et» asks first (owner Q717 a, Q720 a; OB9a).
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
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
      return ok({ ...settingsResponse(farmId), lockDate: todayIso() });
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

// FW-01b (audit FW-01; maps wiki/prototype/Field Work Attendance Logic.md §2-§5, Attendance Dialog Logic.md §1, §3):
// «Bütün bağlar» shows the attendance of every orchard in scope instead of the notice.
/** A header orchard change; the act flushes the remount before the next lookup (owner Q407 b tests switch a lot). */
async function pickHeader(selection: string) {
  await act(async () => {
    useFarmScopeStore.setState({ selection });
    await Promise.resolve();
  });
}

async function openAllFarmsAttendance() {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  return openAttendance('sahib@shoomla.az');
}

test('FW-01b: «Bütün bağlar» today card of the first orchard, pending over every orchard, no «Davamiyyət yaz» (P:1211-1215, P:14605; owner Q407 b)', async () => {
  // A pending past day on Şamaxı Bağı next to Quba's 26.10 one.
  db.attendanceDays.push({
    ...db.attendanceDays.find((item) => item.farmId === 'f2')!,
    id: 'att-f2-pending',
    day: yesterday(),
    status: 'PENDING',
    approvedByName: null,
    approvedAt: null,
  });
  await openAllFarmsAttendance();
  expect(await screen.findByText(t('fieldWork.attendance.todayTitle'))).toBeInTheDocument();
  expect(
    await screen.findByText(t('fieldWork.attendance.pendingBadge', { count: 2 })),
  ).toBeInTheDocument();
  // The today line is the record of the first orchard in scope, Quba Bağı (P:14554).
  const qubaStaff = EMPLOYEES.filter((person) => person.farmId === 'f1').length;
  expect(
    await screen.findByText(new RegExp(`^Bu gün: ${String(qubaStaff)} daimi`)),
  ).toBeInTheDocument();
  // Owner Q407 b (OQ-2 c): no dialog and so no «Bağ» select there (the prototype offers both, P:1175, P:1228-1232).
  expect(
    screen.queryByRole('button', { name: t('fieldWork.attendance.write') }),
  ).not.toBeInTheDocument();
});

test('FW-01b (Q407 b): Şamaxı picked in the header writes its own record only (P:14595)', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user } = await openAttendance('sahib@shoomla.az');
  await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
  );
  await user.type(dialog.getByPlaceholderText(t('fieldWork.attendance.note')), 'düzəliş');
  await user.click(dialog.getByRole('button', { name: t('fieldWork.attendance.save') }));
  await waitFor(() =>
    expect(db.attendanceDays.find((item) => item.id === 'att-f2-today')?.note).toBe('düzəliş'),
  );
  expect(db.attendanceDays.find((item) => item.id === 'att-f1-today')?.note).toBeNull();
});

test('FW-01b: the monthly sheet of every orchard: one staff card, one row per day, a category its orchard’s own (P:14617-14623, P:1318-1334; b4.md F-2)', async () => {
  await openAllFarmsAttendance();
  const staffCard = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
  ).closest('section')!;
  expect(
    await within(staffCard).findByRole('button', { name: /Elşən Quliyev/ }),
  ).toBeInTheDocument();
  expect(within(staffCard).getByRole('button', { name: /Vasif Məmmədov/ })).toBeInTheDocument();
  const dayCard = screen
    .getByRole('heading', { name: t('fieldWork.attendance.dayTitle') })
    .closest('section')!;
  // Today was written on both orchards: one row, 20 of each day-wage category per orchard.
  expect(within(dayCard).getAllByText(formatDate(todayIso()))).toHaveLength(1);
  const line = within(dayCard).getByText(/Həmyəlidən gələnlər \(Quba Bağı\) — kişi × 20/);
  expect(line).toHaveTextContent('Həmyəlidən gələnlər (Şamaxı Bağı) — kişi × 20');
});

test('FW-01b round 1: the dialog day survives a tab and a header change; the today line counts heads (G-1, G-2, P:14614, P:16889-16890)', async () => {
  const { user } = await openAllFarmsAttendance();
  // G-2: «Bu gün: {n} daimi · {g} günəmuzd — {who}», g = the heads of the day-wage rows (4 × 20 on Quba).
  const qubaStaff = EMPLOYEES.filter((person) => person.farmId === 'f1').length;
  expect(
    await screen.findByText(
      t('fieldWork.attendance.todayFilled', { staff: qubaStaff, crews: 80, who: '—' }),
    ),
  ).toBeInTheDocument();
  // G-1 on an orchard (owner Q407 b: «Bütün bağlar» has no dialog): Şamaxı, yesterday, «Ləğv et».
  await pickHeader('f2');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: t('fieldWork.attendance.write') })).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
  );
  fireEvent.change(dialog.getByLabelText(t('fieldWork.attendance.day')), {
    target: { value: yesterday() },
  });
  await user.click(dialog.getByRole('button', { name: t('common.actions.cancel') }));
  // To «Jurnal» and back, then to «Bütün bağlar» and back to Şamaxı.
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.journal') }));
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  await pickHeader(ALL_FARMS);
  await screen.findByText(t('fieldWork.attendance.todayTitle'));
  await pickHeader('f2');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: t('fieldWork.attendance.write') })).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const again = within(
    await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
  );
  expect(again.getByLabelText(t('fieldWork.attendance.day'))).toHaveValue(yesterday());
});

test('FW-01b round 1: the merged day row and the day-wage card are sorted by their text (G-3, P:14630-14634, P:14543)', async () => {
  await openAllFarmsAttendance();
  const dayCard = (
    await screen.findByRole('heading', { name: t('fieldWork.attendance.dayTitle') })
  ).closest('section')!;
  const staff = EMPLOYEES.filter((person) => ['f1', 'f2'].includes(person.farmId) && person.active)
    .map(staffName)
    .sort();
  const crews = ['Alətli işçi', 'Göylərdən', 'Həmyəlidən gələnlər', 'Qonaqkənddən']
    .flatMap((name) => [`${name} (Quba Bağı)`, `${name} (Şamaxı Bağı)`])
    .map((name) => t('fieldWork.attendance.crewCount', { name: `${name} — kişi`, count: 20 }))
    .sort();
  expect(
    await within(dayCard).findByText(`${staff.join(', ')} · ${crews.join(' · ')}`, {
      exact: false,
    }),
  ).toBeInTheDocument();
});

test('FW-01b round 1 (Q407 b): a pending day of Şamaxı shows its banner and «Təsdiqlə» there only (G-4, P:14556, P:14598-14601)', async () => {
  db.attendanceDays.push({
    ...db.attendanceDays.find((item) => item.farmId === 'f2')!,
    id: 'att-f2-pending',
    day: yesterday(),
    status: 'PENDING',
    updatedByName: 'Rəşad Hüseynov',
    approvedByName: null,
    approvedAt: null,
  });
  // Quba has no pending record that day: no approve.
  const { user } = await openAttendance('sahib@shoomla.az');
  await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
  const quba = within(
    await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
  );
  fireEvent.change(quba.getByLabelText(t('fieldWork.attendance.day')), {
    target: { value: yesterday() },
  });
  expect(quba.queryByRole('button', { name: t('fieldWork.attendance.approve') })).toBeNull();
  await user.click(quba.getByRole('button', { name: t('common.actions.cancel') }));
  await pickHeader('f2');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: t('fieldWork.attendance.write') })).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') }),
  );
  await user.click(await dialog.findByRole('button', { name: t('fieldWork.attendance.approve') }));
  await waitFor(() =>
    expect(db.attendanceDays.find((item) => item.id === 'att-f2-pending')?.status).toBe(
      'CONFIRMED',
    ),
  );
});

test('FW-01b nits: crews sort by the key «{cat}|{gender}», idle lists by category name (gate R2-1, R2-2, P:14630-14635)', async () => {
  // Names chosen so the key order, the text order and the id order differ.
  const names = new Map(WORKER_CATEGORIES.map((item) => [item.id, item.name]));
  WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-goyler')!.name = 'Göy';
  WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-hemyeli')!.name = 'Göylər';
  WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-aletli')!.name = 'Zəmi';
  // Records keep the name they were written with (owner Q450 a, AN-280): these are written under the new names.
  const [days, entries] = [db.attendanceDays, db.workEntries];
  const renamed = (stored: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(stored).map(([id, name]) => [
        id,
        WORKER_CATEGORIES.find((item) => item.id === id)?.name ?? name,
      ]),
    );
  db.attendanceDays = days.map((item) => ({ ...item, names: renamed(item.names) }));
  db.workEntries = entries.map((item) => ({ ...item, names: renamed(item.names) }));
  try {
    await openAttendance('sahib@shoomla.az');
    const dayCard = (
      await screen.findByRole('heading', { name: t('fieldWork.attendance.dayTitle') })
    ).closest('section')!;
    const crew = (name: string) =>
      t('fieldWork.attendance.crewCount', { name: `${name} — kişi`, count: 20 });
    // Key order: «Göylər|Kişi» < «Göy|Kişi» < «Qonaqkənddən|Kişi» < «Zəmi|Kişi» (the text order puts «Göy —» first).
    expect(
      await within(dayCard).findByText(
        [crew('Göylər'), crew('Göy'), crew('Qonaqkənddən'), crew('Zəmi')].join(' · '),
        { exact: false },
      ),
    ).toBeInTheDocument();
    // Idle by category name: Göy, Göylər, Qonaqkənddən, Zəmi (the ids would give Zəmi first).
    const idle = within(dayCard).getByText(/nəfər işsiz/);
    const order = ['Göy:', 'Göylər:', 'Qonaqkənddən:', 'Zəmi:'].map((name) =>
      idle.textContent.indexOf(name),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
  } finally {
    for (const item of WORKER_CATEGORIES) item.name = names.get(item.id)!;
    [db.attendanceDays, db.workEntries] = [days, entries];
  }
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.

describe('S4 request buttons', () => {
  test('RB-54: «Saxla» sends one PUT, busy, the dialog cannot be cancelled meanwhile', async () => {
    db.attendanceDays = [];
    const puts = recordRequests('PUT', '/v1/attendance-days/');
    const { user, dialog } = await openDialog();
    await user.click(
      within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
    );
    await slowDoubleClick(saveButton(dialog));
    expect(saveButton(dialog)).toHaveAttribute('aria-busy', 'true');
    expect(within(dialog).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(puts).toHaveLength(1);
  });

  test('RB-55: «Təsdiqlə» sends one approve with the spinner', async () => {
    const day = yesterday();
    db.attendanceDays = [
      {
        id: 'att-f1-test',
        farmId: 'f1',
        day,
        staffIds: ['emp-f1-1'],
        crews: [],
        names: {},
        note: null,
        status: 'PENDING',
        updatedByName: 'Rəşad Hüseynov',
        updatedAt: `${day}T08:00:00.000Z`,
        approvedByName: null,
        approvedAt: null,
      },
    ];
    const posts = recordRequests('POST', /\/approve$/);
    const { dialog } = await openDialog();
    fireEvent.change(within(dialog).getByLabelText(t('fieldWork.attendance.day')), {
      target: { value: day },
    });
    const approve = within(dialog).getByRole('button', { name: t('fieldWork.attendance.approve') });
    const release = holdRequests('post', '/v1/attendance-days/:day/approve');
    await slowDoubleClick(approve);
    expect(approve).toHaveAttribute('aria-busy', 'true');
    // Gate G-3: «Ləğv et» waits for the approve too.
    expect(within(dialog).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    release();
    await waitFor(() => expect(db.attendanceDays[0]?.status).toBe('CONFIRMED'));
    expect(posts).toHaveLength(1);
  });
});
