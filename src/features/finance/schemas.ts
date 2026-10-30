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

/** Balance party kinds: registry party types plus wage debts per worker category (`/balances/wages`, W2). */
export const balancePartyTypeSchema = z.enum(['CUSTOMER', 'SUPPLIER', 'LANDOWNER', 'WORKER']);
/** Receivable aging buckets (S9:176). */
export const ageBucketSchema = z.enum(['AGE_0_30', 'AGE_31_60', 'AGE_61_90', 'AGE_OVER_90']);
/** R-38 worker pay schedule with the next pay day: NOT IN BACKEND YET as a balance field (AN-103), names (inferred). */
const scheduleSchema = z
  .object({ period: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']), nextDue: z.string() })
  .nullable();

/**
 * `GET /v1/balances/summary?farmId`: section card totals and the receivable aging chips. NOT IN BACKEND YET
 * (docs/API_NEEDS.md AN-104, AN-103; inter-farm AN-102), path and names (inferred).
 */
export const balanceSummarySchema = z.object({
  today: z.object({
    payable: z.number().int(),
    receivable: z.number().int(),
    payableCount: z.number().int(),
    receivableCount: z.number().int(),
  }),
  receivableExternal: z.number().int(),
  payableExternal: z.number().int(),
  receivableInterFarm: z.number().int(),
  payableInterFarm: z.number().int(),
  receivableAging: z.array(z.object({ bucket: ageBucketSchema, amount: z.number().int() })),
});

const balancePartySchema = z.object({
  partyId: z.string(),
  partyName: z.string(),
  partyType: balancePartyTypeSchema,
  farmId: z.string(),
  farmName: z.string(),
  schedule: scheduleSchema,
});

/**
 * `GET /v1/balances?farmId&side&bucket&type&sort&from&to` (AC-9, S9:176): one row per (party, farm), amounts
 * unsigned. The object wrapper, `types`, `range`, `total` and the filters beyond `side` are AN-104 (inferred).
 */
export const balanceListSchema = z.object({
  items: z.array(
    balancePartySchema.extend({
      amount: z.number().int(),
      lastMovementDate: z.string().nullable(),
      ageBucket: ageBucketSchema,
      /** Most overdue open item; null when nothing is past its due day. */
      overdueDays: z.number().int().nullable(),
    }),
  ),
  total: z.number().int(),
  types: z.array(balancePartyTypeSchema),
  /** The open items whose payment day falls in `from`..`to` (payables). */
  range: z.object({ amount: z.number().int(), count: z.number().int() }).nullable(),
});

const dueRowSchema = balancePartySchema.extend({
  /** Open amount due today or earlier. */
  amount: z.number().int(),
  /** 0 = due today. */
  overdueDays: z.number().int(),
  openCount: z.number().int(),
  /** The party's whole open balance. */
  partyTotal: z.number().int(),
});

/** `GET /v1/balances/today?farmId`: «Bu gün» lists. NOT IN BACKEND YET (docs/API_NEEDS.md AN-103), (inferred). */
export const balancesTodaySchema = z.object({
  payables: z.array(dueRowSchema),
  receivables: z.array(dueRowSchema),
});

/**
 * `GET /v1/balances/{partyId}?farmId` (AC-9, S9:176): the party's open items with `remaining` and `overdueDays`. The
 * summary lines (opening, sales total, payments in) are AN-104 (inferred).
 */
export const partyBalanceSchema = balancePartySchema.omit({ schedule: true }).extend({
  amount: z.number().int(),
  lastMovementDate: z.string().nullable(),
  ageBucket: ageBucketSchema,
  opening: z.object({ amount: z.number().int(), remaining: z.number().int() }).nullable(),
  salesTotal: z.number().int(),
  paymentsIn: z.number().int(),
  items: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['SALE', 'EVENT', 'PURCHASE', 'WAGE']),
      docNo: z.string().nullable(),
      businessDate: z.string(),
      dueDate: z.string().nullable(),
      description: z.string(),
      quantityGram: z.number().int().nullable(),
      remaining: z.number().int(),
      overdueDays: z.number().int().nullable(),
    }),
  ),
});
