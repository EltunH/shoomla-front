import type { z } from 'zod';
import type {
  eventKindSchema,
  eventPaymentSchema,
  eventStatusSchema,
  financeEventSchema,
  financeSummarySchema,
  payableSchema,
  payablesSummarySchema,
  paymentStateSchema,
} from './schemas';

export type EventKind = z.infer<typeof eventKindSchema>;
export type EventPayment = z.infer<typeof eventPaymentSchema>;
export type EventStatus = z.infer<typeof eventStatusSchema>;
export type FinanceEvent = z.infer<typeof financeEventSchema>;
export type PaymentState = z.infer<typeof paymentStateSchema>;
export type FinanceSummary = z.infer<typeof financeSummarySchema>;
export type Payable = z.infer<typeof payableSchema>;
export type PayablesSummary = z.infer<typeof payablesSummarySchema>;

/**
 * Query of `GET /v1/finance/events` (S8:54). `q`, `categoryId` (AN-94), `state`, `open` (AN-93) and `order` are NOT IN
 * BACKEND YET (inferred). `state` PAID covers cash-paid and fully settled records.
 */
export type EventFilters = {
  kind?: EventKind;
  payment?: EventPayment;
  status?: EventStatus;
  state?: PaymentState;
  /** true: records with an open amount; false: the others. */
  open?: boolean;
  categoryId?: string;
  q?: string;
  from?: string;
  to?: string;
  /** Business date order; the backend's default is newest first (S0:109). */
  order?: 'asc' | 'desc';
};

/** Sub-tabs of the page (prototype ids, P:16743); Göndərmələr and Saxlama lotları are never built (FINANCE_SPEC 1.1). */
export type FinanceTab = 'gelir' | 'xerc' | 'odenisler' | 'maya' | 'sermaye' | 'ziyan';
