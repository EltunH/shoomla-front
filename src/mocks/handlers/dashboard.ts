import { getResponse, http } from 'msw';
import type { Role } from '@/features/auth';
import { todayIso } from '@/features/plantings';
import type { ApiSchemas } from '@/shared/api';
import { env } from '@/shared/config/env';
import { alertsOf } from '../alerts';
import { attendanceReport } from '../attendance';
import { db } from '../db';
import { varietyNameOf } from '../plantings';
import { apiError, ok } from '../respond';
import { roleOn } from '../roles';
import { accountFromRequest, guard, heldFarmsOf, toggleOnRequest } from '../session';
import { inJournalOrder } from './fieldWork';
import { employeeBalanceRows, financeHandlers, wageDue, wageRows, writeOffRows } from './finance';

// The İdarə paneli reads of the mock backend (group DS) : each answer is
// derived from the mock's own data through the helpers the alerts and finance reads use, in the real DTO's shape
// (backend `dashboard.service.ts`).

const v1 = `${env.apiBaseUrl}/v1`;
/** DASHBOARD READ (BE `rbac-matrix.ts`): Sahib, Menecer, Mühasib, Baxış; Aqronom and Operator get 403. */
const READERS: readonly Role[] = ['OWNER', 'MANAGER', 'ACCOUNTANT', 'VIEWER'];
/** The windows `belowNormDays` takes (BE `ALERTS_LIMIT.windowDays`) and its default (`defaultWindowDays`). */
const WINDOWS = [0, 1, 7, 30];
const DEFAULT_WINDOW = 7;
/** The field-work readers of the default roles (BE `rbac-matrix.ts` FIELD_WORK READ; the mock's journal READERS). */
const FIELD_WORK_READERS: readonly Role[] = [
  'OWNER',
  'MANAGER',
  'ACCOUNTANT',
  'OPERATOR',
  'VIEWER',
  'AGRONOMIST',
];
/** «Son əməliyyatlar» rows: 1 .. 20, default 5 (BE `DASHBOARD_LIMIT`). */
const RECENT_MIN = 1;
const RECENT_MAX = 20;
const RECENT_DEFAULT = 5;

/** The `data` the finance mock answers the same caller on a path. */
async function financeRead<T>(request: Request, path: string) {
  const { search } = new URL(request.url);
  const response = await getResponse(
    financeHandlers,
    new Request(`${v1}${path}${search}`, { headers: request.headers }),
  );
  return response?.ok ? ((await response.json()) as { data: T }).data : null;
}
type Summary = ApiSchemas['DashboardSummaryResponseDTO'];
type FinanceSummary = Omit<Summary, 'receivable' | 'payable' | 'lossYear'> & {
  cash: number;
  capexAllYears: number;
  receivable: Omit<
    ApiSchemas['DashboardReceivableDTO'],
    'crewAdvances' | 'interFarm' | 'grandTotal'
  >;
  payable: Omit<ApiSchemas['DashboardPayableDTO'], 'interFarm' | 'grandTotal'>;
};

/** W17b: money only with «Pul məbləğlərini görür» on every covered farm; else its keys are left out. */
const seesMoneyOn = (request: Request, farmIds: readonly string[]) =>
  farmIds.length === 0 || toggleOnRequest(request, 'finance.SEE_MONEY', farmIds);

export const dashboardHandlers = [
  // openapi `GET /v1/dashboard/summary` (DTO `dashboard-summary-response.dto.ts`): the finance mock's sums, with the
  // inter-farm debts of `/balances/summary`, the cards' `grandTotal` and «Olacaq pul» over it (BR-107), and the year's
  // Ziyan rows (`lossYear`, BR-112). The mock has no crew advance.
  http.get(`${v1}/dashboard/summary`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    const farmIds = scoped.map((farm) => farm.id);
    const year = Number(todayIso().slice(0, 4));
    const losses = writeOffRows(farmIds).filter((row) => row.businessDate.startsWith(String(year)));
    const lossYear = {
      count: losses.length,
      trees: losses.reduce((sum, row) => sum + (row.treeCount ?? 0), 0),
    };
    if (!seesMoneyOn(request, farmIds))
      return ok({
        cashByFarm: farmIds.map((farmId) => ({ farmId })),
        year,
        lossYear,
      } satisfies Summary);
    const base = await financeRead<FinanceSummary>(request, '/dashboard/summary');
    const debts = await financeRead<{ receivableInterFarm: number; payableInterFarm: number }>(
      request,
      '/balances/summary',
    );
    if (!base || !debts) return apiError(500, 'INTERNAL', 'The finance mock did not answer');
    const receivable = {
      ...base.receivable,
      crewAdvances: 0,
      interFarm: debts.receivableInterFarm,
      grandTotal: base.receivable.total + debts.receivableInterFarm,
    };
    const payable = {
      ...base.payable,
      interFarm: debts.payableInterFarm,
      grandTotal: base.payable.total + debts.payableInterFarm,
    };
    const initialInvestment = farmIds.reduce(
      (sum, farmId) => sum + (db.initialCapital.get(farmId) ?? 0),
      0,
    );
    return ok({
      ...base,
      receivable,
      payable,
      expected: base.cash + receivable.grandTotal - payable.grandTotal,
      initialInvestment,
      capexTotal: base.capexAllYears + initialInvestment,
      lossYear: { ...lossYear, value: losses.reduce((sum, row) => sum + (row.value ?? 0), 0) },
    } satisfies Summary);
  }),

  // openapi `GET /v1/dashboard/monthly-chart` (DTO `dashboard-chart-response.dto.ts`, service :109-125): the year's
  // twelve months, each the confirmed INCOME / EXPENSE records dated in it (the same simple sums as the summary's
  // income and expense in `./finance.ts`), with the running totals from January; every figure null after the current
  // month; no farm in scope: `year` null and no months.
  http.get(`${v1}/dashboard/monthly-chart`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    if (scoped.length === 0) return ok({ year: null, months: [], crossMonth: null });
    const farmIds = scoped.map((farm) => farm.id);
    if (!seesMoneyOn(request, farmIds))
      return apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action');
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
    let wasBelow = false;
    let crossMonth: string | null = null;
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
      // BR-113: the first month, February on, whose income reaches an expense above 0 it was below the month before.
      if (wasBelow && cumulativeIncome >= cumulativeExpense) crossMonth ??= month;
      wasBelow = cumulativeIncome < cumulativeExpense;
      return { month, income, expense, cumulativeIncome, cumulativeExpense };
    });
    const netToDate = cumulativeIncome - cumulativeExpense;
    return ok({ year: Number(year), months, netToDate, crossMonth });
  }),

  // openapi `GET /v1/dashboard/season-yield` (DTO `dashboard-season-yield-response.dto.ts`, BE `maya.repo.ts:102-121`):
  // for each farm and product the season the farm's day falls in, its COMPLETED and PARTIAL harvest lines summed by
  // variety (`season_harvest`), every parcel's; no season or no harvest, no row; most grams first.
  http.get(`${v1}/dashboard/season-yield`, async ({ request }) => {
    const denied = await guard(request, READERS);
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    const today = todayIso();
    const sums = new Map<
      string,
      {
        farmId: string;
        productId: string;
        seasonId: string;
        varietyId: string;
        harvestGram: number;
      }
    >();
    for (const season of db.seasons) {
      if (!scoped.some((farm) => farm.id === season.farmId)) continue;
      if (season.startOn > today || (season.endOn !== null && season.endOn < today)) continue;
      for (const entry of db.workEntries) {
        if (entry.farmId !== season.farmId || !['COMPLETED', 'PARTIAL'].includes(entry.status))
          continue;
        const parcel = db.parcels.find((item) => item.id === entry.parcelId);
        if (parcel?.productId !== season.productId) continue;
        if (entry.businessDate < season.startOn) continue;
        if (season.endOn !== null && entry.businessDate > season.endOn) continue;
        for (const line of entry.harvest) {
          const key = `${season.id}|${line.varietyId}`;
          const row = sums.get(key) ?? {
            farmId: season.farmId,
            productId: season.productId,
            seasonId: season.id,
            varietyId: line.varietyId,
            harvestGram: 0,
          };
          sums.set(key, { ...row, harvestGram: row.harvestGram + line.quantityGram });
        }
      }
    }
    const items = [...sums.values()].toSorted(
      (a, b) =>
        b.harvestGram - a.harvestGram ||
        a.farmId.localeCompare(b.farmId) ||
        a.productId.localeCompare(b.productId) ||
        a.varietyId.localeCompare(b.varietyId),
    );
    const totalGram = items.reduce((sum, row) => sum + row.harvestGram, 0);
    return ok({
      totalGram,
      items: items.map((row) => ({
        ...row,
        sharePct: totalGram > 0 ? Math.round((row.harvestGram / totalGram) * 100) : 0,
        varietyName: varietyNameOf(row.varietyId) ?? '',
      })),
    });
  }),

  // openapi `GET /v1/dashboard/recent-operations` (DTO `dashboard-recent-response.dto.ts`, BE service :167-178, repo
  // `work-entry.repo.ts:145-167`): the journal's latest `limit` rows of the farms in its order, cancelled ones too; a
  // caller whose role does not read field work is refused (403 `FORBIDDEN_SCOPE`, as the journal's guard).
  http.get(`${v1}/dashboard/recent-operations`, async ({ request }) => {
    const denied =
      (await guard(request, READERS)) ??
      (await guard(request, FIELD_WORK_READERS, { module: 'fieldWork' }));
    if (denied) return denied;
    const scoped = heldFarmsOf(request);
    if (!scoped) return apiError(403, 'FORBIDDEN_SCOPE', 'Farm outside the user scope');
    const asked = new URL(request.url).searchParams.get('limit');
    const limit = asked === null ? RECENT_DEFAULT : Number(asked);
    if (!Number.isInteger(limit) || limit < RECENT_MIN || limit > RECENT_MAX) {
      return apiError(422, 'VALIDATION', 'limit must be an integer 1 .. 20');
    }
    const farmIds = scoped.map((farm) => farm.id);
    const items = inJournalOrder(db.workEntries.filter((entry) => farmIds.includes(entry.farmId)))
      .slice(0, limit)
      .map((entry) => {
        const parcel = db.parcels.find((item) => item.id === entry.parcelId);
        return {
          workEntryId: entry.id,
          farmId: entry.farmId,
          docNo: entry.docNo,
          businessDate: entry.businessDate,
          taskTypeId: entry.taskTypeId,
          taskName: entry.taskName,
          parcelId: entry.parcelId,
          parcelNo: entry.parcelNo,
          productId: parcel?.productId ?? null,
          productName: parcel?.productName ?? null,
          status: entry.status,
        };
      });
    return ok({ items });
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
    const money = seesMoneyOn(request, farmIds);
    // BR-108: the crews with a wage due on the day itself, by what is due by then, at most the crew's balance.
    const today = todayIso();
    const payDay = wageRows(farmIds, today)
      .flatMap((crew) => {
        const due = wageDue(crew, today);
        const sum = due.reduce((total, item) => total + item.open, 0);
        return due.some((item) => item.dueOn === today)
          ? [{ name: crew.partyName, amount: Math.min(sum, Math.abs(crew.amount)) }]
          : [];
      })
      .toSorted((a, b) => b.amount - a.amount);
    const month = today.slice(0, 7);
    const sheet = attendanceReport(farmIds, month, db.workEntries, db.attendanceDays, false);
    const staffDays = sheet.staff.reduce((sum, row) => sum + row.days, 0);
    const crewHeadDays = sheet.dayWage.reduce((sum, row) => sum + row.headDays, 0);
    return ok({
      overdueReceivables: {
        on: overdue.length > 0,
        partyCount: new Set(overdue.map((row) => row.partyId)).size,
        ...(money && {
          amountOpen: overdue.reduce((sum, row) => sum + Number(row.amountOpen ?? 0), 0),
        }),
      },
      belowNorm: { on: belowNorm.length > 0, count: belowNorm.length, days },
      serviceDue: {
        on: serviceDue.length > 0,
        machineCount: new Set(serviceDue.map((row) => row.machineId)).size,
      },
      ...(money && {
        employeeDebt: {
          on: owed > 0,
          amount: owed,
          employeeCount: owedStaff.length,
          wageRowCount: openWages.length,
          partyCount:
            owedStaff.length +
            wageRows(farmIds, today).filter((row) =>
              row.items.some((item) => item.kind === 'WAGE' && item.remaining < 0),
            ).length,
        },
        todayWages: {
          total: payDay.reduce((sum, crew) => sum + crew.amount, 0),
          groupCount: payDay.length,
          names: payDay.map((crew) => crew.name),
        },
      }),
      attendanceMonth: {
        month: farmIds.length > 0 ? month : null,
        workerDays: staffDays + crewHeadDays,
        crewHeadDays,
        staffDays,
      },
    });
  }),
];
