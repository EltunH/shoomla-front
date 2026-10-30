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
      /**
       * The farm has a live `OPENING` (FN-h: one per farm); the drawer offers «Açılış qalığı» until then (Q52). NOT IN
       * BACKEND YET (AN-106): without it the option stays hidden and the backend's FN-h decides.
       */
      hasOpening: z.boolean().default(true),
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
  /** The payment receipt behind an `ÖD-` row, for its void (FN-5 `/payments/{id}/cancel`); (inferred). */
  paymentId: z.string().nullable().default(null),
  /** The `KS-` operation behind the row (both rows of a transfer), for its void (FN-5, Q53); (inferred, AN-119). */
  cashOperationId: z.string().nullable().default(null),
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
      /** ADVANCE: a payment's part beyond every open item (R-24). */
      kind: z.enum(['SALE', 'EVENT', 'PURCHASE', 'WAGE', 'ADVANCE']),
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

export const paymentDirectionSchema = z.enum(['IN', 'OUT']);

/**
 * `POST /v1/payments/preview` answer: what the payment modal shows before the save. NOT IN BACKEND YET
 * (docs/API_NEEDS.md AN-96), names (inferred).
 */
export const paymentPreviewSchema = z.object({
  /** The payee's open balance on the payment's side («Qalıq borc», the prototype `payAsk.max`). */
  open: z.number().int(),
  /** Sum of the picked records' remaining; null without targets. */
  targetsRemaining: z.number().int().nullable(),
  /** The amount beyond `open`: it becomes an advance / over-receipt on the payee's balance. */
  overpay: z.number().int(),
  cashBalance: z.number().int(),
  /** R-01: money out over the farm kassa. */
  overdraft: z.object({ balance: z.number().int() }).nullable(),
  /** B10: the payment may not be dated before the debt it pays. */
  minDate: z.string().nullable(),
});

/** `ÖD-` receipt as `POST /v1/payments` / `/payments/wages` / `/{id}/cancel` answer it (AC-4, AC-7); (inferred). */
export const paymentSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  direction: paymentDirectionSchema,
  amount: z.number().int(),
  status: z.enum(['CONFIRMED', 'VOID']),
});

/** A typed manat amount: digits with up to two decimals, comma or point. */
const MONEY = /^\d+([.,]\d{1,2})?$/;
export function isMoney(value: string) {
  return MONEY.test(value.trim());
}

/** Payment modal fields: typed decimals and ids; the backend decides the rest. */
export const paymentFormSchema = z.object({
  amount: z.string().refine((value) => isMoney(value) && Number(value.replace(',', '.')) > 0),
  assignedById: z.string(),
  executedById: z.string().min(1),
  date: z.string().min(1),
  note: z.string(),
});

export const cashOperationKindSchema = z.enum([
  'TRANSFER',
  'OWNER_WITHDRAWAL',
  'CASH_IN',
  'CASH_OUT',
  'OPENING',
]);

/** `POST /v1/cash-operations/preview` answer: the source kassa and R-01 (AN-96, inferred). */
export const cashOperationPreviewSchema = z.object({
  cashBalance: z.number().int(),
  overdraft: z.object({ balance: z.number().int() }).nullable(),
});

/** `KS-` operation as `POST /v1/cash-operations` / `/{id}/cancel` answer it (FN-3, FN-5); names (inferred). */
export const cashOperationSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  op: cashOperationKindSchema,
  amount: z.number().int(),
  status: z.enum(['CONFIRMED', 'VOID']),
});
