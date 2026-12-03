import { http } from 'msw';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { alertsOf } from '../alerts';
import { attendanceReport } from '../attendance';
import { db } from '../db';
import { apiError, ok } from '../respond';
import { roleOn } from '../roles';
import { accountFromRequest, guard, heldFarmsOf } from '../session';
import { employeeBalanceRows, wageRows } from './finance';

// The İdarə paneli reads of the mock backend (group DS) beside `/dashboard/summary` (in `./finance.ts`): each answer is
// derived from the mock's own data through the helpers the alerts and finance reads use, in the real DTO's shape
// (backend `dashboard.service.ts`).

const v1 = `${env.apiBaseUrl}/v1`;
/** DASHBOARD READ (BE `rbac-matrix.ts`): Sahib, Menecer, Mühasib, Baxış; Aqronom and Operator get 403. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** The windows `belowNormDays` takes (BE `ALERTS_LIMIT.windowDays`) and its default (`defaultWindowDays`). */
const WINDOWS = [0, 1, 7, 30];
const DEFAULT_WINDOW = 7;

export const dashboardHandlers = [
  // openapi `GET /v1/dashboard/monthly-chart` (DTO `dashboard-chart-response.dto.ts`, service :109-125): the year's
  // twelve months, each the confirmed INCOME / EXPENSE records dated in it (the same simple sums as the summary's
  // income and expense in `./finance.ts`), with the running totals from January; every figure null after the current
  // month; no farm in scope: `year` null and no months.
  http.get(`${v1}/dashboard/monthly-chart`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    if (scoped.length === 0) return ok({ year: null, months: [] });
    const farmIds = scoped.map((farm) => farm.id);
    const today = todayIso();
    const year = today.slice(0, 4);
    const currentMonth = Number(today.slice(5, 7));
    const sumOf = (kind: 'INCOME' | 'EXPENSE', month: string) =>
      db.financeEvents
        .filter(
          (item) =>
            item.kind === kind &&
            item.status !== 'VOID' &&
            farmIds.includes(item.farmId) &&
            item.businessDate.startsWith(month),
        )
        .reduce((sum, item) => sum + item.amount, 0);
    let cumulativeIncome = 0;
    let cumulativeExpense = 0;
    const months = Array.from({ length: 12 }, (_, index) => {
      const month = `${year}-${String(index + 1).padStart(2, '0')}`;
      if (index + 1 > currentMonth) {
        return {
          month,
          income: null,
          expense: null,
          cumulativeIncome: null,
          cumulativeExpense: null,
        };
      }
      const income = sumOf('INCOME', month);
      const expense = sumOf('EXPENSE', month);
      cumulativeIncome += income;
      cumulativeExpense += expense;
      return { month, income, expense, cumulativeIncome, cumulativeExpense };
    });
    return ok({ year: Number(year), months });
  }),

  // openapi `GET /v1/dashboard/signals` (DTO `dashboard-signals-response.dto.ts`, service :140-165): the alerts' own
  // debt_overdue_in / norma_below / machine_service_due rows counted, the employees' salaries owed + the open wages,
  // and the month's tabel (every dashboard reader reads the tabel in the default roles: `attendanceMonth` always).
  http.get(`${v1}/dashboard/signals`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const account = accountFromRequest(request);
    const scoped = heldFarmsOf(request);
    if (!account) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    if (!scoped) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    const asked = new URL(request.url).searchParams.get('belowNormDays');
    const days = asked === null ? DEFAULT_WINDOW : Number(asked);
    if (!WINDOWS.includes(days)) {
      return apiError(422, 'VALIDATION', 'belowNormDays must be one of 0, 1, 7, 30');
    }
    const farmIds = scoped.map((farm) => farm.id);
    const rows = alertsOf(
      farmIds,
      { asked: days, userId: account.id, ownerOn: (id) => roleOn(account, id) === 'OWNER' },
      () => [],
    );
    const of = (code: string) => rows.filter((row) => row.code === code);
    const overdue = of('debt_overdue_in');
    const belowNorm = of('norma_below');
    const serviceDue = of('machine_service_due');
    const owedStaff = employeeBalanceRows(farmIds).filter((row) => row.amount < 0);
    const openWages = wageRows(farmIds, todayIso())
      .flatMap((row) => row.items)
      .filter((item) => item.kind === 'WAGE' && item.remaining < 0);
    const owed =
      -owedStaff.reduce((sum, row) => sum + row.amount, 0) -
      openWages.reduce((sum, item) => sum + item.remaining, 0);
    const month = todayIso().slice(0, 7);
    const sheet = attendanceReport(farmIds, month, db.workEntries, db.attendanceDays, false);
    const staffDays = sheet.staff.reduce((sum, row) => sum + row.days, 0);
    const crewHeadDays = sheet.dayWage.reduce((sum, row) => sum + row.headDays, 0);
    return ok({
      overdueReceivables: {
        on: overdue.length > 0,
        partyCount: new Set(overdue.map((row) => row.partyId)).size,
        amountOpen: overdue.reduce((sum, row) => sum + Number(row.amountOpen ?? 0), 0),
      },
      belowNorm: { on: belowNorm.length > 0, count: belowNorm.length, days },
      serviceDue: {
        on: serviceDue.length > 0,
        machineCount: new Set(serviceDue.map((row) => row.machineId)).size,
      },
      employeeDebt: {
        on: owed > 0,
        amount: owed,
        employeeCount: owedStaff.length,
        wageRowCount: openWages.length,
      },
      attendanceMonth: {
        month: farmIds.length > 0 ? month : null,
        workerDays: staffDays + crewHeadDays,
        crewHeadDays,
        staffDays,
      },
    });
  }),
];
