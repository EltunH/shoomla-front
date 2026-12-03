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
