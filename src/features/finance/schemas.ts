import { z } from 'zod';

// Contract for /v1/finance/* and /v1/accounts/* (backend 3.08 / 3.09 on `main` 62ba099; docs/design/FINANCE_SPEC.md
// section 4, FINANCE_BACKEND.md sections 2-3). Request names come from the backend docs; response names marked
// (inferred) must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Every figure here is the backend's.

/** `EXPENSE` Məsrəf `MS-` (+ salary `MW-`), `CAPEX` Sərmayə `SR-`, `INCOME` sale `GS-` (S8:25, S8:205). */
export const eventKindSchema = z.enum(['EXPENSE', 'CAPEX', 'INCOME']);
/** «Ödənildi / Veriləcək (nisyə) / Köhnə qeyd» (S8:54). */
export const eventPaymentSchema = z.enum(['PAID', 'OWED', 'RETRO']);
export const eventStatusSchema = z.enum(['CONFIRMED', 'VOID']);
/** Where an automatic row comes from (`source_module`, S8:25, S8:200); manual rows are `MANUAL`. Values (inferred). */
export const eventSourceSchema = z.enum([
  'MANUAL',
  'PURCHASE',
  'FIELD_WORK',
  'FUEL',
  'SALE',
  'SALARY',
]);
/** Derived payment state (R-24, never stored): NOT IN BACKEND YET on the event row (docs/API_NEEDS.md AN-93). */
export const paymentStateSchema = z.enum(['UNPAID', 'PARTIAL', 'PAID']);

/**
 * `GET /v1/finance/events` row (S8:54-55): the ledger of manual and automatic records. Names (inferred) from the
 * columns (FINANCE_BACKEND 3.3) except `machineId`, `seasonId`.
 */
export const financeEventSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  docNo: z.string(),
  kind: eventKindSchema,
  businessDate: z.string(),
  categoryId: z.string().nullable(),
  /** Category and party name joins: NOT IN BACKEND YET (docs/API_NEEDS.md AN-94). */
  categoryName: z.string().nullable(),
  partyId: z.string().nullable(),
  partyName: z.string().nullable(),
  /** Qepik. */
  amount: z.number().int(),
  payment: eventPaymentSchema,
  status: eventStatusSchema,
  sourceModule: eventSourceSchema,
  note: z.string().nullable(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  /** Backend-composed line text (scope, material «qty × price»), like the cashbook `description` (S9:177); AN-94. */
  description: z.string().nullish(),
  machineId: z.string().nullable(),
  seasonId: z.string().nullable(),
  voidReason: z.string().nullable(),
  /** AN-93 (inferred): what is paid / still open of an owed record, and its state. */
  paidAmount: z.number().int().nullish(),
  openAmount: z.number().int().nullish(),
  paymentState: paymentStateSchema.nullish(),
  createdAt: z.string(),
});

/**
 * Tab figures (FINANCE_SPEC 2.2): «Ümumi məsrəf» for a year, the group totals and the category options. NOT IN BACKEND
 * YET (docs/API_NEEDS.md AN-95), path `GET /v1/finance/summary` and names (inferred).
 */
export const financeSummarySchema = z.object({
  /** Total of the confirmed records of the kind in `year` (all years when `year` is null). */
  yearTotal: z.number().int(),
  year: z.string().nullable(),
  /** Years with records plus the current one, newest first. */
  years: z.array(z.string()),
  /** All confirmed records of the kind, unfiltered: the «Bütün məsrəflər» total. */
  total: z.number().int(),
  /** Open (unpaid) amount of the records matching the filters: the «Ödəniləsilər» total. */
  openTotal: z.number().int(),
  /** Records of the kind matching the filters (the «N nəticə» chip, P:9036). */
  count: z.number().int(),
  categories: z.array(z.object({ id: z.string(), name: z.string() })),
  /** «Aylıq maaşlar» card: salaried staff of the scope and how many have this month's `MW-`. */
  salary: z.object({
    month: z.string(),
    staffCount: z.number().int(),
    calculatedCount: z.number().int(),
    /** Staff still without this month's `MW-`. */
    leftCount: z.number().int(),
  }),
});

/** Who a payable is owed to (payee kinds `PARTY · WAGE · EMPLOYEE`, S9:174; party types from the registry). */
export const payeeTypeSchema = z.enum(['SUPPLIER', 'LANDOWNER', 'CUSTOMER', 'WAGE', 'EMPLOYEE']);

/** One payee of «Veriləcəklər» (AN-96, inferred): the live owed balance per (payee, farm). */
export const payableSchema = z.object({
  payeeId: z.string(),
  payeeName: z.string(),
  payeeType: payeeTypeSchema,
  farmId: z.string(),
  /** «Bütün bağlar» only. */
  farmName: z.string().nullish(),
  amount: z.number().int(),
  /** Open records behind the balance («· 2 qeyd»). */
  recordCount: z.number().int(),
  /** Days past the earliest open due date; 0 when none is late (R-28). */
  lateDays: z.number().int(),
});

/**
 * «Veriləcəklər» strip (P:1723-1744): the total, the biggest payees and the rest as one figure. NOT IN BACKEND YET
 * (docs/API_NEEDS.md AN-96), path `GET /v1/balances/payables/summary` (inferred).
 */
export const payablesSummarySchema = z.object({
  total: z.number().int(),
  top: z.array(payableSchema),
  rest: z.object({ count: z.number().int(), amount: z.number().int() }),
});
