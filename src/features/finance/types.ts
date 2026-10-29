import type { z } from 'zod';
import type {
  eventKindSchema,
  eventPaymentSchema,
  eventStatusSchema,
  financeEventSchema,
} from './schemas';

export type EventKind = z.infer<typeof eventKindSchema>;
export type EventPayment = z.infer<typeof eventPaymentSchema>;
export type EventStatus = z.infer<typeof eventStatusSchema>;
export type FinanceEvent = z.infer<typeof financeEventSchema>;

/** Query of `GET /v1/finance/events` (S8:54). */
export type EventFilters = {
  kind?: EventKind;
  payment?: EventPayment;
  status?: EventStatus;
  from?: string;
  to?: string;
};

/** Sub-tabs of the page (prototype ids, P:16743); Göndərmələr and Saxlama lotları are never built (FINANCE_SPEC 1.1). */
export type FinanceTab = 'gelir' | 'xerc' | 'odenisler' | 'maya' | 'sermaye' | 'ziyan';
