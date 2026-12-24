import { onTestFinished } from 'vitest';
import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { EMPLOYEES, WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { createQueryClient } from '@/shared/api/queryClient';
import { env } from '@/shared/config/env';

// BF gate round 1, G-13 and G-9 (docs/inventory/gates/bf-group.md «bf2b-alerts-finance.md»): every «Maliyyə» alert is
// derived on read from the mock's own ledger (map `Alerts Logic.md` §3, P:14765 «həll olunan özü itir»), so its figures
// equal the module read the same mock serves, and solving the cause drops the row and the summary count.

const v1 = `${env.apiBaseUrl}/v1`;
type Row = Record<string, unknown> & { code: string; farmId: string; severity: string };
type Json = { data?: unknown; error?: { code: string } };

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  // A 204 (the lot close) has no body.
  return response.status === 204 ? {} : ((await response.json()) as Json);
}
const get = async <T,>(path: string, email = 'sahib@shoomla.az') =>
  (await send(email, 'GET', path)).data as T;
const alerts = (farmId = 'f1', email = 'sahib@shoomla.az') =>
  get<Row[]>(`/alerts?farmId=${farmId}&limit=100`, email);
const total = async (farmId = 'f1') =>
  (await get<{ total: number }>(`/alerts/summary?farmId=${farmId}`)).total;
const of = (rows: Row[], ...codes: string[]) => rows.filter((row) => codes.includes(row.code));

describe('G-13: the «Maliyyə» alerts equal the module reads', () => {
  test('salary_pending: one row per pending month, as `/finance/salaries/pending` (P:14660)', async () => {
    const pending = await get<
      { month: string; employeeCount: number; amount: number; dueOn: string; overdueDays: number }[]
    >('/finance/salaries/pending?farmId=f1&limit=100');
    expect(pending.length).toBeGreaterThan(0);
    const rows = of(await alerts(), 'salary_pending');
    expect(
      rows.map((row) => ({
        month: row.salaryMonth,
        count: row.count,
        amount: row.amountOpen,
        due: row.dueDate,
        late: row.overdueDays,
        severity: row.severity,
      })),
    ).toEqual(
      pending.map((item) => ({
        month: item.month,
        count: item.employeeCount,
        amount: item.amount,
        due: item.dueOn,
        late: item.overdueDays,
        severity: item.overdueDays > 0 ? 'RED' : 'AMBER',
      })),
    );
  });

  test('debt_overdue_out / debt_due_today_out: the registry parties of `/balances/today`, the whole balance owed (P:14665-14669)', async () => {
    const today = await get<{
      payables: { partyId: string; overdueDays: number; partyTotal: number }[];
    }>('/balances/today?farmId=f1');
    expect(today.payables.length).toBeGreaterThan(0);
    const rows = of(await alerts(), 'debt_overdue_out', 'debt_due_today_out');
    for (const item of today.payables) {
      expect(rows.filter((row) => row.partyId === item.partyId)).toEqual([
        expect.objectContaining({
          code: item.overdueDays > 0 ? 'debt_overdue_out' : 'debt_due_today_out',
          severity: item.overdueDays > 0 ? 'RED' : 'AMBER',
          overdueDays: item.overdueDays,
          dueDate: addDaysIso(todayIso(), -item.overdueDays),
          amountOpen: item.partyTotal,
        }),
      ]);
    }
    // A registry party has a row only when `/balances/today` lists it (no fixed AgroKimya 92 days, Yara today).
    const registry = new Set(db.parties.map((party) => party.id));
    expect(
      rows
        .filter((row) => registry.has(String(row.partyId)))
        .every((row) => today.payables.some((item) => item.partyId === row.partyId)),
    ).toBe(true);
  });

  test('debt_overdue_in / debt_due_today_in: the earliest due of the open nisyə, its sum (P:14667, P:14670)', async () => {
    const nisye = await get<
      { partyId: string; dueDate: string | null; open: number; farmId: string }[]
    >('/balances/nisye?farmId=f1&limit=100');
    const now = todayIso();
    const parties = [...new Set(nisye.map((item) => item.partyId))];
    const expected = parties.flatMap((partyId) => {
      const own = nisye.filter((item) => item.partyId === partyId);
      const first = own
        .map((item) => item.dueDate)
        .filter((day): day is string => day !== null && day <= now)
        .toSorted()[0];
      if (!first) return [];
      const late = Math.round((Date.parse(now) - Date.parse(first)) / 86_400_000);
      return [
        {
          code: late > 0 ? 'debt_overdue_in' : 'debt_due_today_in',
          partyId,
          dueDate: first,
          overdueDays: late,
          amountOpen: own.reduce((sum, item) => sum + item.open, 0),
        },
      ];
    });
    expect(expected.length).toBeGreaterThan(0);
    const rows = of(await alerts(), 'debt_overdue_in', 'debt_due_today_in');
    expect(
      rows.map(({ code, partyId, dueDate, overdueDays, amountOpen }) => ({
        code,
        partyId,
        dueDate,
        overdueDays,
        amountOpen,
      })),
    ).toEqual(expect.arrayContaining(expected));
    expect(rows).toHaveLength(expected.length);
  });

  test('wage_payday_today: only when `/finance/payroll-today` has a wage group due today (P:14664)', async () => {
    const payroll = await get<{ wages: { today: boolean }[] }>('/finance/payroll-today?farmId=f1');
    const rows = of(await alerts(), 'wage_payday_today');
    expect(rows).toHaveLength(payroll.wages.some((group) => group.today) ? 1 : 0);
  });

  test('wage_payday_today: a crew line due today gives the row, its figure the crew’s payroll group (P:9264-9265)', async () => {
    // Qonaqkənddən pays on its own schedule, on the first of its weekdays on or after the work day (as BE
    // `wage_due_on_category`, AM1): paid on today's weekday, a line dated today is due today.
    const entry = db.workEntries.find(
      (item) =>
        item.crew[0]?.categoryId === 'wc-f1-qonaqkend' &&
        item.wageStatus === 'PAYABLE' &&
        (item.status === 'COMPLETED' || item.status === 'PARTIAL'),
    )!;
    const category = WORKER_CATEGORIES.find((item) => item.id === 'wc-f1-qonaqkend')!;
    category.schedule = {
      mode: 'WEEKDAYS',
      weekdays: [new Date(`${todayIso()}T12:00:00Z`).getUTCDay()],
    };
    db.wageDates.set(entry.id, todayIso());
    const payroll = await get<{
      wages: { scheduleCategoryId: string | null; open: number; today: boolean }[];
    }>('/finance/payroll-today?farmId=f1');
    const group = payroll.wages.find((item) => item.scheduleCategoryId === 'wc-f1-qonaqkend')!;
    expect(group.today).toBe(true);
    expect(of(await alerts(), 'wage_payday_today')).toEqual([
      expect.objectContaining({
        businessDate: todayIso(),
        count: 1,
        names: ['Qonaqkənddən'],
        amountOpen: group.open,
      }),
    ]);
  });

  test('period_lock_changed: the unseen lock notice of the farm, as the lock dialog reads it; «Gördüm» drops it (P:14657, G-9)', async () => {
    // The seed has no notice (`fixtures.ts` f1 `lockDate: null`): no row the lock dialog would deny.
    expect(of(await alerts(), 'period_lock_changed')).toEqual([]);
    ACCOUNTS['u-man']!.periodLockDelegate = true;
    onTestFinished(() => {
      ACCOUNTS['u-man']!.periodLockDelegate = false;
    });
    const lockDate = addDaysIso(todayIso(), -10);
    const moved = await send('menecer@shoomla.az', 'PUT', '/farm-settings/lock-date/forward', {
      farmId: 'f1',
      lockDate,
      updatedAt: FARM_SETTINGS.f1?.updatedAt,
    });
    expect(moved.error).toBeUndefined();
    const notice = (
      await get<{ lockNotice: { byUserId: string; at: string; oldDate: string | null } }>(
        '/farm-settings?farmId=f1',
      )
    ).lockNotice;
    const before = await total();
    expect(of(await alerts(), 'period_lock_changed')).toEqual([
      expect.objectContaining({
        userId: notice.byUserId,
        userName: USERS.find((user) => user.id === notice.byUserId)?.name,
        lockDateOld: notice.oldDate,
        lockDateNew: lockDate,
        noticeAt: notice.at,
      }),
    ]);
    // The notice is the Sahib's (openapi:54385).
    expect(of(await alerts('f1', 'menecer@shoomla.az'), 'period_lock_changed')).toEqual([]);
    const seen = await send('sahib@shoomla.az', 'PUT', '/farm-settings/lock-notice', {
      farmId: 'f1',
      at: notice.at,
    });
    expect(seen.error).toBeUndefined();
    expect(of(await alerts(), 'period_lock_changed')).toEqual([]);
    expect(await total()).toBe(before - 1);
  });

  test('salary_start_missing / payday_missing: from the farm settings and the staff cards (P:14661-14662)', async () => {
    // Şamaxı has monthly staff and no start month (`fixtures.ts` f2 `salaryStart: null`).
    expect(of(await alerts('f2'), 'salary_start_missing')).toHaveLength(1);
    const before = await total('f2');
    const set = await send('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
      farmId: 'f2',
      month: '2026-10',
    });
    expect(set.error).toBeUndefined();
    expect(of(await alerts('f2'), 'salary_start_missing')).toEqual([]);
    // The start month drops the start row; the month's salaries now wait (`/salaries/pending` decides how many).
    const pending = await get<unknown[]>('/finance/salaries/pending?farmId=f2&limit=100');
    expect(await total('f2')).toBe(before - 1 + pending.length);
    // Every monthly employee of Quba Bağı has a pay day: no payday row (the fixed «2 işçi» row is gone).
    expect(of(await alerts(), 'payday_missing')).toEqual([]);
    // A card without a pay day gives the row; writing the day back drops it.
    const person = EMPLOYEES.find((item) => item.id === 'emp-f1-1')!;
    const payday = person.payday;
    onTestFinished(() => {
      person.payday = payday;
    });
    person.payday = null;
    expect(of(await alerts(), 'payday_missing')).toEqual([
      expect.objectContaining({
        count: 1,
        employeeIds: ['emp-f1-1'],
        names: [`${person.name} ${person.surname ?? ''}`.trim()],
      }),
    ]);
    person.payday = payday;
    expect(of(await alerts(), 'payday_missing')).toEqual([]);
  });

  test('maya_incomplete: the Maya read has no unpriced use, so no row (P:14671)', async () => {
    const overview = await get<{ unpriced: unknown }>('/finance/maya/overview?farmId=f1');
    expect(overview.unpriced).toBeNull();
    expect(of(await alerts(), 'maya_incomplete')).toEqual([]);
  });

  test('sales_exceed_harvest: the open seasons’ product balance below zero (P:14674)', async () => {
    const seasons = db.seasons.filter((item) => item.farmId === 'f1' && item.status === 'OPEN');
    const expected = [];
    for (const season of seasons) {
      const read = await get<{
        varieties: {
          varietyId: string;
          harvestGram: number;
          soldGram: number;
          balanceGram: number;
        }[];
      }>(`/finance/product-balance?farmId=f1&seasonId=${season.id}`);
      for (const line of read.varieties.filter((item) => item.balanceGram < 0)) {
        expected.push({
          seasonId: season.id,
          varietyId: line.varietyId,
          harvestedGram: line.harvestGram,
          soldGram: line.soldGram,
          balanceGram: line.balanceGram,
        });
      }
    }
    const rows = of(await alerts(), 'sales_exceed_harvest');
    expect(
      rows.map(({ seasonId, varietyId, harvestedGram, soldGram, balanceGram }) => ({
        seasonId,
        varietyId,
        harvestedGram,
        soldGram,
        balanceGram,
      })),
    ).toEqual(expected);
  });

  test('shipment_open_long: the open loads past their reminder, one row each up to three (P:14713-14715)', async () => {
    const read = await get<{
      rows: {
        id: string;
        docNo: string;
        ageDays: number;
        reminderDays: number;
        isOverdue: boolean;
      }[];
    }>('/finance/shipments?farmId=f1&status=OPEN&limit=100');
    const over = read.rows.filter((row) => row.isOverdue);
    const rows = of(await alerts(), 'shipment_open_long');
    expect(over.length).toBeLessThanOrEqual(3);
    expect(
      rows.map(({ saleId, docNo, ageDays, thresholdDays, count }) => ({
        saleId,
        docNo,
        ageDays,
        thresholdDays,
        count,
      })),
    ).toEqual(
      over.map((row) => ({
        saleId: row.id,
        docNo: row.docNo,
        ageDays: row.ageDays,
        thresholdDays: row.reminderDays,
        count: 1,
      })),
    );
  });

  test('lot_open_long / lot_maya_incomplete: the storage lot cards; closing the lot drops its rows (P:14716-14720)', async () => {
    type Lot = {
      id: string;
      docNo: string;
      ageDays: number;
      warnDays: number;
      isOverdue: boolean;
      isComplete: boolean;
      remainingGram: number;
      location: { name: string };
    };
    const read = await get<{ rows: Lot[] }>('/finance/storage-lots?farmId=f1&status=OPEN');
    const rows = await alerts();
    for (const lot of read.rows) {
      const open = of(rows, 'lot_open_long').filter((row) => row.lotId === lot.id);
      expect(open).toEqual(
        lot.isOverdue
          ? [
              expect.objectContaining({
                docNo: lot.docNo,
                ageDays: lot.ageDays,
                thresholdDays: lot.warnDays,
                leftGram: lot.remainingGram,
                place: lot.location.name,
              }),
            ]
          : [],
      );
      // The linked costs are the card's, not the list row's.
      const card = await get<{ expenses: { amount: number }[] }>(
        `/finance/storage-lots/${lot.id}?farmId=f1`,
      );
      const cost = card.expenses.reduce((sum, line) => sum + line.amount, 0);
      const maya = of(rows, 'lot_maya_incomplete').filter((row) => row.lotId === lot.id);
      expect(maya).toEqual(
        cost > 0 && !lot.isComplete
          ? [expect.objectContaining({ docNo: lot.docNo, amountOpen: cost })]
          : [],
      );
    }
    const flagged = read.rows.find(
      (lot) => lot.isOverdue || of(rows, 'lot_maya_incomplete').some((row) => row.lotId === lot.id),
    );
    // The seed's LT-001 is past its 90 days.
    if (!flagged) throw new Error('no lot with an alert in the seed');
    const before = await total();
    const dropped = rows.filter(
      (row) =>
        (row.code === 'lot_open_long' || row.code === 'lot_maya_incomplete') &&
        row.lotId === flagged.id,
    ).length;
    const closed = await send(
      'sahib@shoomla.az',
      'POST',
      `/finance/storage-lots/${flagged.id}/close`,
      {
        farmId: 'f1',
      },
    );
    expect(closed.error).toBeUndefined();
    expect((await alerts()).filter((row) => row.lotId === flagged.id)).toEqual([]);
    expect(await total()).toBe(before - dropped);
  });
});

describe('G-9: the bell count follows a solved cause', () => {
  test('a successful write marks every alert read stale, so the bell and the list read the derived rows again', async () => {
    // Live B-stale (fix run): the booking dropped the row in the mock, but the app kept the 30 s fresh list and bell.
    const client = createQueryClient();
    const key = ['alerts', 'summary', { farmId: 'f1', belowNormDays: null, seen: false }];
    client.setQueryData(key, { total: 41 });
    await client
      .getMutationCache()
      .build(client, { mutationFn: () => Promise.resolve('booked') })
      .execute(undefined);
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  });

  test('gate BF G-22: the logout (an «auth» mutation) does not re-read the alerts with the ended session', async () => {
    const client = createQueryClient();
    const key = ['alerts', 'summary', { farmId: 'f1', belowNormDays: null, seen: false }];
    client.setQueryData(key, { total: 41 });
    await client
      .getMutationCache()
      .build(client, { mutationKey: ['auth', 'logout'], mutationFn: () => Promise.resolve() })
      .execute(undefined);
    expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  });

  test('booking the oldest pending salary month drops its row and `/alerts/summary` total by one', async () => {
    const pending = await get<{ month: string }[]>('/finance/salaries/pending?farmId=f1&limit=100');
    const month = pending[0]!.month;
    const before = await total();
    const beforeRows = await alerts();
    expect(before).toBe(beforeRows.length);
    expect(of(beforeRows, 'salary_pending').map((row) => row.salaryMonth)).toContain(month);
    const staff = await get<{ employeeId: string; booked: unknown }[]>(
      `/finance/salaries?farmId=f1&month=${month}&limit=100`,
    );
    const booked = await send('sahib@shoomla.az', 'POST', '/finance/salaries/calculate', {
      clientUuid: 'bf-gate-r1-g9-salary',
      farmId: 'f1',
      month,
      assignedById: 'emp-f1-1',
      rows: staff
        .filter((row) => row.booked === null)
        .map((row) => ({ employeeId: row.employeeId })),
    });
    expect(booked.error).toBeUndefined();
    const after = await get<{ month: string }[]>('/finance/salaries/pending?farmId=f1&limit=100');
    expect(after.map((item) => item.month)).not.toContain(month);
    const rows = await alerts();
    expect(of(rows, 'salary_pending').map((row) => row.salaryMonth)).not.toContain(month);
    // The booked salaries are now debts to the employees (P:9115 `_salDueOf`): the bell is the list it heads.
    const debts = (list: Row[]) => of(list, 'debt_overdue_out', 'debt_due_today_out').length;
    expect(await total()).toBe(before - 1 + debts(rows) - debts(beforeRows));
    expect(await total()).toBe(rows.length);
  });
});
