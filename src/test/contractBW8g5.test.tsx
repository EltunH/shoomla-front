// Group BW8g, sub-slice BW8g5 (docs/inventory/drafts/bw8g-field-work-attendance.md «BW8g5», rows G5-1 .. G5-18): the
// attendance days, their approval and the monthly tabel move to the backend contract (api/openapi.json at 82533ed).
// The days waiting for the Sahib are one every-page read of the orchard's days kept by the row's `status` (D-g2; the
// backend has no `status` filter, BR-47); a day row parses exactly `AttendanceDayResponseDTO` (the writer, the
// approver and the names are the mock's extras, «—» without them, AN-298 / AN-299); the write leaves out an empty note
// and a missing gender; the window and the crew refusals are `3.6.4-14` / `3.6.4-14-crew`; the tabel parses exactly
// `AttendanceResponseDTO` (came, unassigned, idle, over, the calendar and the line list are BR-47 extras).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatDateTime, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type Body = Record<string, unknown>;
type DayDto = ApiSchemas['AttendanceDayResponseDTO'];
type ReportDto = ApiSchemas['AttendanceResponseDTO'];

const HEMYELI = 'wc-f1-hemyeli';
const today = () => todayIso();
const daysBack = (count: number) => addDaysIso(todayIso(), -count);

/** Every request of this method whose path matches, with its query and body, from now to the end of the test. */
function requestsOf(method: string, path: RegExp) {
  const seen: { url: URL; body: Body | null }[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    const entry: { url: URL; body: Body | null } = { url, body: null };
    seen.push(entry);
    if (method === 'GET') return;
    void request
      .clone()
      .json()
      .then((body: Body) => {
        entry.body = body;
      })
      .catch(() => undefined);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
/** The query of a request as a plain object (each key once). */
const queryOf = (url: URL) => Object.fromEntries(url.searchParams.entries());

const errorOf = (status: number, code: string, rule: string, details: Body = {}) =>
  HttpResponse.json({ error: { code, message: rule, requestId: 'r', rule, details } }, { status });

const userId = (email: string) => USERS.find((item) => item.email === email)!.id;

/** The mock backend called straight, as the given user. */
async function call(email: string, method: string, path: string, body?: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(userId(email)).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = (await response.json().catch(() => null)) as {
    data?: unknown;
    error?: { code?: string; rule?: string; details?: Body };
  } | null;
  return { status: response.status, json };
}

/** A day row exactly as the backend sends it (no names, no writer, no approver name). */
const dayDto = (patch: Partial<DayDto> = {}): DayDto => ({
  id: 'att-dto-1',
  createdAt: `${today()}T07:00:00.000Z`,
  updatedAt: `${today()}T07:30:00.000Z`,
  farmId: 'f1',
  day: today(),
  staffIds: ['emp-f1-1', 'emp-f1-2'],
  crews: [{ categoryId: HEMYELI, gender: 'MALE', count: 6 }],
  note: null,
  status: 'CONFIRMED',
  approvedBy: null,
  approvedAt: null,
  ...patch,
});
/** The days read answered with these rows (by `from` / `to` when asked), each page at once. */
function serveDays(rows: DayDto[]) {
  server.use(
    http.get(`${v1}/attendance-days`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const [from, to] = [query.get('from') ?? '', query.get('to') ?? ''];
      const data = rows.filter((row) => (!from || row.day >= from) && (!to || row.day <= to));
      return HttpResponse.json({
        data,
        meta: { page: 1, limit: 100, total: data.length, totalCapped: false },
      });
    }),
  );
}
/** A stored mock record (the mock's own type: the frontend extras included). */
const stored = (day: string, patch: Body = {}) => ({
  id: `att-f1-${day}`,
  farmId: 'f1',
  day,
  staffIds: ['emp-f1-1'],
  crews: [] as { categoryId: string; gender: 'MALE' | 'FEMALE' | null; count: number }[],
  names: {} as Record<string, string>,
  note: null,
  status: 'CONFIRMED' as 'CONFIRMED' | 'PENDING',
  updatedByName: 'Rəşad Hüseynov',
  updatedAt: `${day}T08:00:00.000Z`,
  approvedByName: null,
  approvedAt: null,
  ...patch,
});
/** The tabel answered with this report, exactly as given. */
function serveReport(report: ReportDto) {
  server.use(http.get(`${v1}/work-entries/attendance`, () => HttpResponse.json({ data: report })));
}

async function openAttendance(email = 'sahib@shoomla.az') {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await app.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  return app;
}
async function openDialog(email = 'sahib@shoomla.az') {
  const app = await openAttendance(email);
  await app.user.click(
    await screen.findByRole('button', { name: t('fieldWork.attendance.write') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.attendance.dialogTitle') });
  return { ...app, dialog };
}
const dayInput = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(t('fieldWork.attendance.day'));
const saveButton = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: t('fieldWork.attendance.save') });
type CardTitle =
  | 'fieldWork.attendance.staffTitle'
  | 'fieldWork.attendance.crewTitle'
  | 'fieldWork.attendance.dayTitle';
const card = async (title: CardTitle) =>
  (await screen.findByRole('heading', { name: t(title) })).closest('section')!;
const toMonth = (value: string) =>
  fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), { target: { value } });

describe('G5-1 .. G5-5 the day rows', () => {
  test('G5-1: the window read is `?farmId=f1&from=<today−3>&to=<today>&page=1&limit=100`', async () => {
    const reads = requestsOf('GET', /\/v1\/attendance-days$/);
    await openAttendance();
    await screen.findByText(/^Bu gün: /);
    expect(reads.map((item) => queryOf(item.url))).toContainEqual({
      farmId: 'f1',
      from: daysBack(3),
      to: today(),
      page: '1',
      limit: '100',
    });
  });

  test('G5-2: the waiting days are one every-page read `?farmId=f1` (no status, no dates); a 10-day-old one is approvable', async () => {
    const old = daysBack(10);
    db.attendanceDays = [stored(old, { status: 'PENDING' })];
    const reads = requestsOf('GET', /\/v1\/attendance-days$/);
    const approves = requestsOf('POST', /\/v1\/attendance-days\/[^/]+\/approve$/);
    const { user } = await openAttendance();
    expect(
      await screen.findByText(t('fieldWork.attendance.pendingBadge', { count: 1 })),
    ).toBeInTheDocument();
    const queries = reads.map((item) => queryOf(item.url));
    expect(queries.some((query) => 'status' in query)).toBe(false);
    expect(queries).toContainEqual({ farmId: 'f1', page: '1', limit: '100' });
    await user.click(screen.getByRole('button', { name: t('fieldWork.attendance.write') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('fieldWork.attendance.dialogTitle'),
    });
    fireEvent.change(dayInput(dialog), { target: { value: old } });
    await user.click(
      within(dialog).getByRole('button', { name: t('fieldWork.attendance.approve') }),
    );
    expect(await screen.findByText(t('fieldWork.attendance.approved'))).toBeInTheDocument();
    await waitFor(() =>
      expect(approves.map((item) => item.body)).toEqual([
        { farmId: 'f1', updatedAt: db.attendanceDays[0]!.updatedAt },
      ]),
    );
    expect(approves[0]!.url.pathname).toBe(`/v1/attendance-days/${old}/approve`);
  });

  test('G5-2: the mock refuses `status` on the days read', async () => {
    const refused = await call(
      'sahib@shoomla.az',
      'GET',
      '/attendance-days?farmId=f1&status=PENDING',
    );
    expect(refused.status).toBe(422);
    expect(JSON.stringify(refused.json?.error?.details)).toContain('status');
  });

  test('G5-3: today’s record without the writer’s name says «—»; with the name sent it shows', async () => {
    serveDays([dayDto()]);
    await openAttendance();
    expect(
      await screen.findByText(
        t('fieldWork.attendance.todayFilled', { staff: 2, crews: 6, who: '—' }),
      ),
    ).toBeInTheDocument();
  });

  test('G5-3: a writer’s name in the answer still shows', async () => {
    serveDays([{ ...dayDto(), updatedByName: 'Elşən Quliyev' } as DayDto]);
    await openAttendance();
    expect(await screen.findByText(/^Bu gün: .* — Elşən Quliyev$/)).toBeInTheDocument();
  });

  test('G5-4: a record without names: a category no longer listed shows «—», a listed one its list name', async () => {
    serveDays([
      dayDto({
        crews: [
          { categoryId: 'wc-f1-gone', gender: 'MALE', count: 2 },
          { categoryId: HEMYELI, gender: 'FEMALE', count: 3 },
        ],
      }),
    ]);
    const { dialog } = await openDialog();
    const selects = within(dialog).getAllByLabelText(t('fieldWork.plan.category'));
    expect(selects[0]).toHaveDisplayValue('—');
    expect(selects[1]).toHaveDisplayValue('Həmyəlidən gələnlər');
  });

  test('G5-4: with the record’s own names in the answer a deleted category keeps its name', async () => {
    serveDays([
      {
        ...dayDto({ crews: [{ categoryId: 'wc-f1-gone', gender: 'MALE', count: 2 }] }),
        names: { 'wc-f1-gone': 'Köhnə briqada' },
      } as DayDto,
    ]);
    const { dialog } = await openDialog();
    expect(within(dialog).getByLabelText(t('fieldWork.plan.category'))).toHaveDisplayValue(
      'Köhnə briqada',
    );
  });

  test('G5-5: a crew line without a gender parses, says «cins seçilməyib» and is saved without `gender`', async () => {
    db.attendanceDays = [
      stored(today(), { crews: [{ categoryId: HEMYELI, gender: null, count: 4 }] }),
    ];
    const puts = requestsOf('PUT', /\/v1\/attendance-days\/[^/]+$/);
    const { user, dialog } = await openDialog();
    expect(within(dialog).getByText(t('fieldWork.attendance.noGender'))).toBeInTheDocument();
    for (const gender of ['MALE', 'FEMALE'] as const) {
      expect(
        within(dialog).getByRole('button', { name: t(`fieldWork.gender.${gender}`) }),
      ).toHaveAttribute('aria-pressed', 'false');
    }
    await user.type(within(dialog).getByLabelText(t('fieldWork.attendance.note')), 'yağış');
    await user.click(saveButton(dialog));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(puts[0]?.body).toBeTruthy());
    expect(puts[0]!.body!.crews).toEqual([{ categoryId: HEMYELI, count: 4 }]);
  });

  test('G5-5: the mock stores a missing gender as null and answers the DTO keys', async () => {
    const before = db.attendanceDays.find((item) => item.farmId === 'f1' && item.day === today())!;
    const saved = await call('sahib@shoomla.az', 'PUT', `/attendance-days/${today()}`, {
      farmId: 'f1',
      staffIds: [],
      crews: [{ categoryId: HEMYELI, count: 2 }],
      updatedAt: before.updatedAt,
    });
    expect(saved.status).toBe(200);
    const data = saved.json?.data as DayDto;
    expect(data.crews).toEqual([{ categoryId: HEMYELI, gender: null, count: 2 }]);
    expect(data.note).toBeNull();
  });
});

describe('G5-6 .. G5-10 the write', () => {
  test('G5-6: a first write of today sends `{farmId, staffIds, crews}` only (no `note: null`, no `updatedAt`)', async () => {
    db.attendanceDays = db.attendanceDays.filter((item) => item.day !== today());
    const puts = requestsOf('PUT', /\/v1\/attendance-days\/[^/]+$/);
    const { user, dialog } = await openDialog();
    await user.click(within(dialog).getByLabelText(t('fieldWork.attendance.staffSearch')));
    await user.click(within(dialog).getByRole('button', { name: 'Elşən Quliyev' }));
    await user.click(within(dialog).getByRole('button', { name: 'Rauf Hüseynov' }));
    await user.click(
      within(dialog).getByRole('button', { name: t('fieldWork.attendance.addCrew') }),
    );
    await user.selectOptions(
      within(dialog).getByLabelText(t('fieldWork.plan.category')),
      'Həmyəlidən gələnlər',
    );
    await user.type(within(dialog).getByLabelText(t('fieldWork.attendance.count')), '6');
    await user.click(saveButton(dialog));
    expect(
      await screen.findByText(t('fieldWork.attendance.saved', { date: formatDate(today()) })),
    ).toBeInTheDocument();
    await waitFor(() => expect(puts[0]?.body).toBeTruthy());
    expect(puts[0]!.url.pathname).toBe(`/v1/attendance-days/${today()}`);
    expect(puts[0]!.body).toEqual({
      farmId: 'f1',
      staffIds: ['emp-f1-1', 'emp-f1-2'],
      crews: [{ categoryId: HEMYELI, gender: 'MALE', count: 6 }],
    });
  });

  test('G5-6: the mock refuses a day outside the window by rule 3.6.4-14', async () => {
    const refused = await call('sahib@shoomla.az', 'PUT', `/attendance-days/${daysBack(5)}`, {
      farmId: 'f1',
      staffIds: [],
      crews: [],
    });
    expect([refused.status, refused.json?.error?.rule]).toEqual([422, '3.6.4-14']);
  });

  test('G5-7: a rewrite carries the read `updatedAt`; changed meanwhile → 409 toast, the days read again', async () => {
    const before = db.attendanceDays.find((item) => item.farmId === 'f1' && item.day === today())!;
    const puts = requestsOf('PUT', /\/v1\/attendance-days\/[^/]+$/);
    const reads = requestsOf('GET', /\/v1\/attendance-days$/);
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByLabelText(t('fieldWork.attendance.note')), 'düzəliş');
    db.attendanceDays = db.attendanceDays.map((item) =>
      item.id === before.id ? { ...item, updatedAt: '2099-01-01T00:00:00.000Z' } : item,
    );
    const readsBefore = reads.length;
    await user.click(saveButton(dialog));
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
    await waitFor(() => expect(puts[0]?.body).toBeTruthy());
    expect(puts[0]!.body).toMatchObject({ updatedAt: before.updatedAt, note: 'düzəliş' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(reads.length).toBeGreaterThan(readsBefore));
  });

  test('G5-8: a 422 `3.6.4-14` shows the window error on the day', async () => {
    server.use(
      http.put(`${v1}/attendance-days/:day`, () =>
        errorOf(422, 'VALIDATION', '3.6.4-14', { earliest: daysBack(3), today: today() }),
      ),
    );
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByLabelText(t('fieldWork.attendance.note')), 'x');
    await user.click(saveButton(dialog));
    expect(await within(dialog).findByText(t('fieldWork.attendance.outside'))).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('G5-9: the same category and gender on two lines: 422 `3.6.4-14-crew` on the second line', async () => {
    db.attendanceDays = db.attendanceDays.filter((item) => item.day !== today());
    const { user, dialog } = await openDialog();
    const add = within(dialog).getByRole('button', { name: t('fieldWork.attendance.addCrew') });
    await user.click(add);
    await user.click(add);
    const selects = within(dialog).getAllByLabelText(t('fieldWork.plan.category'));
    const counts = within(dialog).getAllByLabelText(t('fieldWork.attendance.count'));
    for (const [index, select] of selects.entries()) {
      await user.selectOptions(select, 'Həmyəlidən gələnlər');
      await user.type(counts[index]!, String(index + 2));
    }
    await user.click(saveButton(dialog));
    const error = await within(dialog).findByText(t('fieldWork.attendance.crewTwice'));
    // The second line's row carries the error.
    expect(error.closest('div')).toContainElement(selects[1]!);
    expect(error.closest('div')).not.toContainElement(selects[0]!);
    expect(db.attendanceDays.some((item) => item.day === today() && item.farmId === 'f1')).toBe(
      false,
    );
  });

  test('G5-10: a 423 period lock says the lock toast', async () => {
    server.use(
      http.put(`${v1}/attendance-days/:day`, () =>
        errorOf(423, 'LOCKED', 'R-52', { farmId: 'f1', lockDate: daysBack(1) }),
      ),
    );
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByLabelText(t('fieldWork.attendance.note')), 'x');
    await user.click(saveButton(dialog));
    expect(
      await screen.findByText(
        t('common.errors.periodLocked', { farm: 'Quba Bağı', date: formatDate(daysBack(1)) }),
      ),
    ).toBeInTheDocument();
  });
});

describe('G5-11, G5-12 approval', () => {
  test('G5-11: Operator writes yesterday → PENDING; the Sahib approves `{farmId}` → CONFIRMED with `approvedBy`', async () => {
    const day = daysBack(1);
    db.attendanceDays = [];
    const written = await call('operator@shoomla.az', 'PUT', `/attendance-days/${day}`, {
      farmId: 'f1',
      staffIds: ['emp-f1-1'],
      crews: [],
    });
    expect((written.json?.data as DayDto | undefined)?.status).toBe('PENDING');
    const approves = requestsOf('POST', /\/approve$/);
    const { user, dialog } = await openDialog();
    fireEvent.change(dayInput(dialog), { target: { value: day } });
    await user.click(
      within(dialog).getByRole('button', { name: t('fieldWork.attendance.approve') }),
    );
    expect(await screen.findByText(t('fieldWork.attendance.approved'))).toBeInTheDocument();
    await waitFor(() =>
      expect(approves.map((item) => item.body)).toEqual([
        { farmId: 'f1', updatedAt: db.attendanceDays[0]!.updatedAt },
      ]),
    );
    const read = await call(
      'sahib@shoomla.az',
      'GET',
      `/attendance-days?farmId=f1&from=${day}&to=${day}`,
    );
    expect(read.json?.data).toEqual([
      expect.objectContaining({ day, status: 'CONFIRMED', approvedBy: 'u-owner' }),
    ]);
  });

  test('G5-11: approved meanwhile: «Təsdiqlə» again → 409 toast', async () => {
    const day = daysBack(1);
    db.attendanceDays = [stored(day, { status: 'PENDING' })];
    const { user, dialog } = await openDialog();
    fireEvent.change(dayInput(dialog), { target: { value: day } });
    const approve = within(dialog).getByRole('button', { name: t('fieldWork.attendance.approve') });
    const first = await call('sahib@shoomla.az', 'POST', `/attendance-days/${day}/approve`, {
      farmId: 'f1',
      updatedAt: db.attendanceDays[0]!.updatedAt,
    });
    expect(first.status).toBe(200);
    await user.click(approve);
    expect(await screen.findByText(t('common.errors.stale'))).toBeInTheDocument();
  });

  test('G5-11: the Menecer sees the pending day without «Təsdiqlə»', async () => {
    const day = daysBack(1);
    db.attendanceDays = [stored(day, { status: 'PENDING' })];
    const { dialog } = await openDialog('menecer@shoomla.az');
    fireEvent.change(dayInput(dialog), { target: { value: day } });
    expect(
      within(dialog).getByText(
        t('fieldWork.attendance.pendingOther', {
          who: '—',
          when: formatDateTime(`${day}T08:00:00.000Z`),
        }),
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('button', { name: t('fieldWork.attendance.approve') }),
    ).toBeNull();
  });

  test('G5-12: an approved record without the names: writer and approver «—»', async () => {
    const day = daysBack(1);
    const row = dayDto({
      id: 'att-dto-2',
      day,
      updatedAt: `${day}T08:00:00.000Z`,
      approvedBy: 'u-someone',
      approvedAt: `${day}T09:00:00.000Z`,
    });
    serveDays([dayDto(), row]);
    const { dialog } = await openDialog();
    fireEvent.change(dayInput(dialog), { target: { value: day } });
    expect(
      within(dialog).getByText(
        t('fieldWork.attendance.shown', {
          who: '—',
          when: formatDateTime(row.updatedAt),
          approved: t('fieldWork.attendance.shownApproved', { who: '—' }),
        }),
      ),
    ).toBeInTheDocument();
  });

  test('G5-12: approved by me (`approvedBy` = my id) names me', async () => {
    const day = daysBack(1);
    const row = dayDto({
      id: 'att-dto-3',
      day,
      updatedAt: `${day}T08:00:00.000Z`,
      approvedBy: 'u-owner',
      approvedAt: `${day}T09:00:00.000Z`,
    });
    serveDays([dayDto(), row]);
    const { dialog } = await openDialog();
    fireEvent.change(dayInput(dialog), { target: { value: day } });
    expect(
      within(dialog).getByText(
        t('fieldWork.attendance.shown', {
          who: '—',
          when: formatDateTime(row.updatedAt),
          approved: t('fieldWork.attendance.shownApproved', { who: 'Elçin Şəfa' }),
        }),
      ),
    ).toBeInTheDocument();
  });
});

const staffRow = (
  row: Pick<ReportDto['staff'][number], 'employeeId' | 'name' | 'days' | 'entries'> &
    Partial<ReportDto['staff'][number]>,
): ReportDto['staff'][number] => ({
  farmId: 'f1',
  position: null,
  isDriver: false,
  cameDays: 0,
  unassignedDays: 0,
  dayMarks: [],
  lines: [],
  ...row,
});
/** November 2026 exactly as the backend sends it, a month without attendance records. */
const REPORT: ReportDto = {
  month: '2026-11',
  staff: [
    staffRow({
      employeeId: 'emp-f1-1',
      name: 'Elşən Quliyev',
      position: 'Briqadir',
      days: 3,
      entries: 4,
    }),
    staffRow({
      employeeId: 'emp-f1-3',
      name: 'Elnur Məmmədov',
      isDriver: true,
      days: 1,
      entries: 1,
    }),
    staffRow({ employeeId: 'emp-gone', name: 'Silinmiş İşçi', days: 2, entries: 2 }),
  ],
  dayWage: [
    { farmId: 'f1', categoryId: HEMYELI, gender: 'MALE', headDays: 12, earned: 30_000 },
    { farmId: 'f1', categoryId: 'wc-f1-goyler', gender: null, headDays: 5 },
  ],
  days: [
    {
      date: '2026-11-03',
      employeeIds: ['emp-f1-1'],
      dayWage: [{ farmId: 'f1', categoryId: HEMYELI, gender: 'MALE', heads: 4 }],
      came: null,
      unassignedStaffIds: [],
      idle: [],
      over: [],
    },
  ],
  names: {},
};

describe('G5-13 .. G5-16 the tabel', () => {
  test('G5-13: `GET /v1/work-entries/attendance?farmId=f1&month=2026-11`; staff rows by their own name, position and driver mark', async () => {
    serveReport(REPORT);
    const reads = requestsOf('GET', /\/v1\/work-entries\/attendance$/);
    await openAttendance();
    toMonth('2026-11');
    const staff = await card('fieldWork.attendance.staffTitle');
    const elsen = await within(staff).findByRole('button', { name: /Elşən Quliyev/ });
    expect(within(elsen).getByText('Briqadir')).toBeInTheDocument();
    expect(
      within(elsen).getByText(t('fieldWork.attendance.workDays', { count: 3 })),
    ).toBeInTheDocument();
    expect(
      within(elsen).getByText(t('fieldWork.attendance.workCount', { count: 4 })),
    ).toBeInTheDocument();
    expect(within(staff).queryByText(/gün gəlib|gün təyinatsız/)).toBeNull();
    const elnur = within(staff).getByRole('button', { name: /Elnur Məmmədov/ });
    expect(within(elnur).getByText(t('fieldWork.attendance.driver'))).toBeInTheDocument();
    // The staff rows only: the card title's «i» (LT) is a button too.
    const rows = within(staff).getAllByRole('button', { name: /gün işdə/ });
    expect(rows).toHaveLength(3);
    // A deleted person keeps the row by name; no position = the monthly mark.
    const deleted = within(staff).getByRole('button', { name: /Silinmiş İşçi/ });
    expect(within(deleted).getByText(t('fieldWork.detail.monthly'))).toBeInTheDocument();
    expect(reads.map((item) => queryOf(item.url))).toContainEqual({
      farmId: 'f1',
      month: '2026-11',
    });
  });

  test('G5-14: the day-wage card: «N adam-gün» from `headDays`, ₼ only where `earned` is sent', async () => {
    serveReport(REPORT);
    await openAttendance();
    toMonth('2026-11');
    const crews = await card('fieldWork.attendance.crewTitle');
    expect(
      await within(crews).findByText(t('fieldWork.attendance.personDays', { count: 12 })),
    ).toBeInTheDocument();
    expect(
      within(crews).getByText(t('fieldWork.attendance.personDays', { count: 5 })),
    ).toBeInTheDocument();
    // The DOM text is whitespace-normalised (the no-break space of the amount reads as a space).
    expect(within(crews).getByText(formatMoney(30_000).replace(/ /g, ' '))).toBeInTheDocument();
    expect(within(crews).getAllByText(/₼/)).toHaveLength(1);
    expect(within(crews).getByText(t('fieldWork.attendance.noGender'))).toBeInTheDocument();
  });

  test('G5-15: a day row: staff from `employeeIds`, crews from `dayWage` heads; no came / unassigned / idle / over', async () => {
    serveReport(REPORT);
    await openAttendance();
    toMonth('2026-11');
    const days = await card('fieldWork.attendance.dayTitle');
    expect(await within(days).findByText(formatDate('2026-11-03'))).toBeInTheDocument();
    expect(within(days).getByText('Elşən Quliyev')).toBeInTheDocument();
    expect(
      within(days).getByText(
        t('fieldWork.attendance.crewCount', { name: 'Həmyəlidən gələnlər — kişi', count: 4 }),
      ),
    ).toBeInTheDocument();
    expect(within(days).queryByText(t('fieldWork.attendance.came'))).toBeNull();
    expect(within(days).queryByText(/gəlib, iş faktında yoxdur|Artıq yazılıb/)).toBeNull();
  });

  test('G5-16: a staff month without records or lines: an empty calendar and the empty text', async () => {
    serveReport(REPORT);
    const { user } = await openAttendance();
    toMonth('2026-11');
    const staff = await card('fieldWork.attendance.staffTitle');
    await user.click(await within(staff).findByRole('button', { name: /Elşən Quliyev/ }));
    const month = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    expect(within(month).getAllByRole('img')).toHaveLength(30);
    expect(within(month).getByText(t('fieldWork.attendance.staffEmpty'))).toBeInTheDocument();
  });

  test('G5-16: the line list names the task as it was written', async () => {
    serveReport({
      ...REPORT,
      staff: [
        staffRow({
          employeeId: 'emp-f1-1',
          name: 'Elşən Quliyev',
          days: 1,
          entries: 1,
          lines: [
            {
              id: 'we-1',
              farmId: 'f1',
              docNo: 'Sİ-001',
              businessDate: '2026-11-03',
              taskTypeId: 'tt-f1-harvest',
              taskName: 'Köhnə yığım',
              parcelId: 'f1k3',
              parcelNo: 3,
            },
          ],
        }),
      ],
    });
    const { user } = await openAttendance();
    toMonth('2026-11');
    const staff = await card('fieldWork.attendance.staffTitle');
    await user.click(await within(staff).findByRole('button', { name: /Elşən Quliyev/ }));
    const month = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    const line = within(month).getByRole('button', { name: /Sİ-001/ });
    expect(line.textContent).toMatch(/Köhnə yığım — /);
  });

  test('G5-16: the mock tabel (extras) opens a staff month with its lines as before', async () => {
    const { user } = await openAttendance();
    toMonth('2026-10');
    const staff = await card('fieldWork.attendance.staffTitle');
    await within(staff).findByText(t('fieldWork.attendance.cameDays', { count: 2 }));
    await user.click(within(staff).getByRole('button', { name: /Elşən Quliyev/ }));
    const month = await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    expect(within(month).getByRole('button', { name: /Sİ-008/ })).toBeInTheDocument();
    expect(within(month).getAllByRole('img').length).toBeGreaterThan(27);
  });

  test('G5-13: the mock answers the DTO keys (staff `days` / `entries` counts, `headDays`, day `date`)', async () => {
    const report = await call(
      'sahib@shoomla.az',
      'GET',
      '/work-entries/attendance?farmId=f1&month=2026-10',
    );
    const data = report.json?.data as ReportDto;
    expect(data.month).toBe('2026-10');
    const elsen = data.staff.find((row) => row.employeeId === 'emp-f1-1')!;
    expect([typeof elsen.days, typeof elsen.entries]).toEqual(['number', 'number']);
    expect(data.dayWage.every((row) => typeof row.headDays === 'number')).toBe(true);
    expect(data.dayWage.every((row) => typeof row.earned === 'number')).toBe(true);
    expect(
      data.days.every((row) => typeof row.date === 'string' && Array.isArray(row.dayWage)),
    ).toBe(true);
    expect(data.days.flatMap((row) => row.dayWage).every((row) => 'heads' in row)).toBe(true);
  });

  test('G5-1: the mock day rows carry every `AttendanceDayResponseDTO` key; a seeded approval names its approver id', async () => {
    const read = await call('sahib@shoomla.az', 'GET', '/attendance-days?farmId=f1');
    const rows = read.json?.data as DayDto[];
    const keys = [
      'id',
      'createdAt',
      'updatedAt',
      'farmId',
      'day',
      'staffIds',
      'crews',
      'note',
      'status',
      'approvedBy',
      'approvedAt',
    ];
    for (const row of rows) for (const key of keys) expect(row).toHaveProperty(key);
    expect(rows.find((row) => row.day === '2026-10-25')?.approvedBy).toBe('u-owner');
  });
});

describe('G5-17, G5-18 rights and «Bütün bağlar»', () => {
  test('G5-17: the Operator’s and the Aqronom’s tabel leave `earned` out; the Viewer and the Aqronom read the days', async () => {
    for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az']) {
      const report = await call(email, 'GET', '/work-entries/attendance?farmId=f1&month=2026-10');
      expect(report.status).toBe(200);
      const rows = (report.json?.data as ReportDto | undefined)?.dayWage ?? [];
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.some((row) => 'earned' in row)).toBe(false);
    }
    for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
      expect((await call(email, 'GET', '/attendance-days?farmId=f1')).status).toBe(200);
    }
  });

  test('G5-17: a real 403 on the tabel: that card’s error state, the today card still renders', async () => {
    server.use(
      http.get(`${v1}/work-entries/attendance`, () => errorOf(403, 'FORBIDDEN_SCOPE', 'rbac')),
    );
    await openAttendance('operator@shoomla.az');
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(screen.getByText(t('fieldWork.attendance.todayTitle'))).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: t('fieldWork.attendance.write') }),
    ).toBeInTheDocument();
  });

  test('G5-17: a real 403 on the days: the day card’s error state, the tabel still renders', async () => {
    server.use(http.get(`${v1}/attendance-days`, () => errorOf(403, 'FORBIDDEN_SCOPE', 'rbac')));
    await openAttendance('baxis@shoomla.az');
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(await card('fieldWork.attendance.staffTitle')).toBeInTheDocument();
  });

  test('G5-18: «Bütün bağlar» reads both with `farmId=all` (the waiting days without `status`), no write controls', async () => {
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const days = requestsOf('GET', /\/v1\/attendance-days$/);
    const sheets = requestsOf('GET', /\/v1\/work-entries\/attendance$/);
    await openAttendance();
    expect(await screen.findByText(/^Bu gün: /)).toBeInTheDocument();
    await waitFor(() => expect(sheets.length).toBeGreaterThan(0));
    const queries = days.map((item) => queryOf(item.url));
    expect(queries.length).toBeGreaterThanOrEqual(2);
    expect(queries.every((query) => query.farmId === 'all')).toBe(true);
    expect(queries.some((query) => 'status' in query)).toBe(false);
    expect(queries).toContainEqual({ farmId: 'all', page: '1', limit: '100' });
    expect(sheets.every((item) => item.url.searchParams.get('farmId') === 'all')).toBe(true);
    expect(screen.queryByRole('button', { name: t('fieldWork.attendance.write') })).toBeNull();
  });

  test('G5-18: a 422 on the «Bütün bağlar» days read: the card’s error state, no write controls', async () => {
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    server.use(http.get(`${v1}/attendance-days`, () => errorOf(422, 'VALIDATION', 'farmId')));
    await openAttendance();
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t('fieldWork.attendance.write') })).toBeNull();
  });
});
