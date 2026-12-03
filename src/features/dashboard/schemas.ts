import { z } from 'zod';
import type { ApiSchemas } from '@/shared/api';

// Contract for the İdarə paneli reads (backend `src/modules/dashboard/`, openapi `/v1/dashboard/*`). Every figure is the
// backend's, qəpik integers (K-04); the screen formats only.

const money = z.number().int();

/**
 * `GET /v1/dashboard/summary?farmId=<uuid>|all` (openapi:31960, DTO `dashboard-summary-response.dto.ts:51-85`): the
 * hero (DS1), the debts and the year cards (DS3), the chart's totals (DS4).
 */
export const dashboardSummarySchema = z.object({
  cash: money,
  cashByFarm: z.array(z.object({ farmId: z.string(), balance: money })),
  receivable: z.object({
    total: money,
    parties: money,
    ofWhichNisye: money,
    employeeAdvances: money,
  }),
  payable: z.object({ total: money, parties: money, employees: money, wages: money }),
  /** «Olacaq pul» = cash + receivable.total − payable.total, the backend's (no inter-farm part yet, AN-334). */
  expected: money,
  /** The year of income, expense and profit; null with no farm. */
  year: z.number().int().nullable(),
  income: money,
  expense: money,
  profit: money,
  capexAllYears: money,
}) satisfies z.ZodType<ApiSchemas['DashboardSummaryResponseDTO']>;

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

/** A month figure of the chart: qəpik, null after the current month («no value, not 0», DTO :3). */
const monthMoney = money.nullable();

/**
 * `GET /v1/dashboard/monthly-chart?farmId=<uuid>|all` (openapi:32073, DTO `dashboard-chart-response.dto.ts`): the
 * «Gəlir və xərc · {il}» card (DS4), January .. December of `year`; `year` null and `months` [] with no farm.
 * `netToDate` and `crossMonth` are not backend fields yet (AN-340, AN-341, BR-113): the net shows «—» and the cross
 * mark stays off until the backend sends them.
 */
export const dashboardChartSchema = z.object({
  year: z.number().int().nullable(),
  months: z.array(
    z.object({
      month: z.string(),
      income: monthMoney,
      expense: monthMoney,
      cumulativeIncome: monthMoney,
      cumulativeExpense: monthMoney,
    }),
  ),
  netToDate: money.optional(),
  /** 'YYYY-MM': the first month whose cumulative income reaches the expense after a month below it, January excluded. */
  crossMonth: z.string().nullable().optional(),
}) satisfies z.ZodType<ApiSchemas['DashboardChartResponseDTO']>;

export type DashboardChart = z.infer<typeof dashboardChartSchema>;

/**
 * `GET /v1/dashboard/season-yield?farmId=<uuid>|all` (openapi:32186, DTO `dashboard-season-yield-response.dto.ts`): the
 * «Bu mövsüm yığım — fakt» card (DS5), one row per farm × current season × variety, most grams first. `totalGram` and
 * the rows' `sharePct` are not backend fields yet (AN-342): the head total and the share show «—» until it sends them.
 * `varietyName`, the sort's name as written, is not one either (AN-345): a sort deleted since (owner Q230 b, soft
 * delete) is no longer listed and has no read by id, so its row says «—» until the backend sends it.
 */
export const dashboardSeasonYieldSchema = z.object({
  items: z.array(
    z.object({
      farmId: z.string(),
      productId: z.string(),
      seasonId: z.string(),
      varietyId: z.string(),
      harvestGram: z.number().int(),
      sharePct: z.number().int().optional(),
      varietyName: z.string().optional(),
    }),
  ),
  totalGram: z.number().int().optional(),
}) satisfies z.ZodType<ApiSchemas['DashboardSeasonYieldResponseDTO']>;

export type DashboardSeasonYield = z.infer<typeof dashboardSeasonYieldSchema>;

/** The backend row with what the mock may send apart from it: a kvartal-less import (owner Q173 a, as the journal). */
type DashboardRecentItemDto = Omit<ApiSchemas['DashboardRecentItemDTO'], 'parcelId'> & {
  parcelId: string | null;
};

/**
 * `GET /v1/dashboard/recent-operations?farmId=<uuid>|all&limit=1..20` (openapi:32428, DTO
 * `dashboard-recent-response.dto.ts`): the «Son əməliyyatlar» table (DS5), the journal's own order, cancelled rows too.
 */
export const dashboardRecentSchema = z.object({
  items: z.array(
    z.object({
      workEntryId: z.string(),
      farmId: z.string(),
      docNo: z.string(),
      businessDate: z.string(),
      taskTypeId: z.string(),
      parcelId: z.string().nullable(),
      status: z.enum(['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED']),
    }) satisfies z.ZodType<DashboardRecentItemDto>,
  ),
});

export type DashboardRecentItem = z.infer<typeof dashboardRecentSchema>['items'][number];

/**
 * The «bağlararası» lines of the debt cards (DS3, owner Q665 c): the inter-farm figures of the pending
 * `GET /v1/balances/summary` (BR-62, AN-104; the Kassa cards' read, `features/finance/schemas.ts`), nothing else of it.
 * The real backend has no such route yet (404): the lines show «—».
 */
export const balanceInterFarmSchema = z.object({
  receivableInterFarm: money,
  payableInterFarm: money,
});

/**
 * `GET /v1/dashboard/signals?farmId=<uuid>|all&belowNormDays=0|1|7|30` (openapi:32299, DTO
 * `dashboard-signals-response.dto.ts`): the strip S1 .. S5 (DS2). `attendanceMonth` only for a reader of the tabel.
 */
export const dashboardSignalsSchema = z.object({
  overdueReceivables: z.object({
    on: z.boolean(),
    partyCount: z.number().int(),
    amountOpen: money,
  }),
  belowNorm: z.object({ on: z.boolean(), count: z.number().int(), days: z.number().int() }),
  serviceDue: z.object({ on: z.boolean(), machineCount: z.number().int() }),
  employeeDebt: z.object({
    on: z.boolean(),
    amount: money,
    employeeCount: z.number().int(),
    wageRowCount: z.number().int(),
  }),
  attendanceMonth: z
    .object({
      month: z.string().nullable(),
      workerDays: z.number().int(),
      crewHeadDays: z.number().int(),
      staffDays: z.number().int(),
    })
    .optional(),
}) satisfies z.ZodType<ApiSchemas['DashboardSignalsResponseDTO']>;

export type DashboardSignals = z.infer<typeof dashboardSignalsSchema>;

/**
 * `GET /v1/finance/payroll-today` (openapi `PayrollTodayResponseDTO`), only what S0 reads: whether a wage group is due
 * on the farm's today (`wages[].today`, P:9264). Its total, group count and names are not fields (AN-335).
 */
export const payrollTodayFlagsSchema = z.object({
  wages: z.array(z.object({ today: z.boolean() })),
});
