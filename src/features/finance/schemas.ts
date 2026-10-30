import { z } from 'zod';

// Contract for the finance reads (backend 3.08 / 3.09, PLAN-finance FN-8, M0.4b; FINANCE_SPEC section 4). Names marked
// (inferred) must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Every figure is computed by the backend.

/**
 * `GET /v1/accounts/cash[?farmId]` (FN-8, S9:170): the kassa of each farm, derived from records (FN-c). The object
 * shape is (inferred). `total` is the «Ümumi kassa qalığı» of «Bütün bağlar» and `lastCount` the last kassa count:
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-117, AN-101).
 */
export const cashAccountsSchema = z.object({
  farms: z.array(
    z.object({
      farmId: z.string(),
      farmName: z.string(),
      balance: z.number().int(),
      lastCount: z.object({ date: z.string(), difference: z.number().int() }).nullable(),
    }),
  ),
  total: z.number().int().nullable(),
});

/**
 * Cashbook kinds for the kind chips (P:9207). The backend names the row type `what` (S9:177) without published values:
 * NOT IN BACKEND YET as a filter (docs/API_NEEDS.md AN-105), values (inferred).
 */
export const cashbookKindSchema = z.enum([
  'SALE',
  'EVENT',
  'PURCHASE',
  'TRANSFER',
  'CASH_OP',
  'OWNER_WITHDRAWAL',
  'PAYMENT_IN',
  'PAYMENT_OUT',
]);

/**
 * `GET /v1/accounts/cashbook?farmId&q&kind&page&limit` row (FN-8, S9:177): one live cash movement, newest first;
 * a transfer is two rows. `description` is the backend's text; the other names are (inferred, AN-105).
 */
export const cashbookRowSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  farmName: z.string(),
  businessDate: z.string(),
  kind: cashbookKindSchema,
  description: z.string(),
  docNo: z.string().nullable(),
  partyName: z.string().nullable(),
  assignedByName: z.string().nullable(),
  executedByName: z.string().nullable(),
  note: z.string().nullable(),
  /** Qepik; one of the two is 0. A void receipt keeps its amount (shown struck, P:9190). */
  amountIn: z.number().int(),
  amountOut: z.number().int(),
  /** VOID only for payment receipts, which stay struck (D-22). */
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullable(),
});
