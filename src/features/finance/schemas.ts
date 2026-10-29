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
  machineId: z.string().nullable(),
  seasonId: z.string().nullable(),
  voidReason: z.string().nullable(),
  /** AN-93 (inferred): what is paid / still open of an owed record, and its state. */
  paidAmount: z.number().int().nullish(),
  openAmount: z.number().int().nullish(),
  paymentState: paymentStateSchema.nullish(),
  createdAt: z.string(),
});
