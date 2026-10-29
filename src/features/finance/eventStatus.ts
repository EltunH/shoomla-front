import type { ParseKeys } from 'i18next';
import type { FinanceEvent } from './types';

type BadgeTone = 'success' | 'neutral' | 'danger' | 'pending';

/** The status badge of a record (prototype `statusBadge`, P:8229-8246; derivation P:9008). */
export type EventStatusView = { key: ParseKeys; tone: BadgeTone };

const VIEW = {
  void: { key: 'finance.status.void', tone: 'danger' },
  retro: { key: 'finance.status.retro', tone: 'neutral' },
  paid: { key: 'finance.status.paid', tone: 'success' },
  partial: { key: 'finance.status.partial', tone: 'pending' },
  owed: { key: 'finance.status.owed', tone: 'danger' },
} as const satisfies Record<string, EventStatusView>;

/** Void, retro, paid in cash or settled, partly paid, owed: from the record and its backend payment state (AN-93). */
export function eventStatusView(event: FinanceEvent): EventStatusView {
  if (event.status === 'VOID') return VIEW.void;
  if (event.payment === 'RETRO') return VIEW.retro;
  if (event.payment === 'PAID' || event.paymentState === 'PAID') return VIEW.paid;
  if (event.paymentState === 'PARTIAL') return VIEW.partial;
  return VIEW.owed;
}

/** «Status — hamısı» options (P:8997) and the backend filter each one is. */
export const STATUS_FILTERS = {
  owed: { state: 'UNPAID' },
  partial: { state: 'PARTIAL' },
  paid: { state: 'PAID' },
  confirmed: { status: 'CONFIRMED' },
  void: { status: 'VOID' },
  retro: { payment: 'RETRO' },
} as const;

export type StatusFilter = keyof typeof STATUS_FILTERS;

export const isStatusFilter = (value: string | null): value is StatusFilter =>
  value !== null && Object.hasOwn(STATUS_FILTERS, value);
