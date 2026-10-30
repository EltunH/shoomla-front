import { isApiError } from '@/shared/api';
import type { ExpenseFilters, ExpenseState, SaleFilters } from './types';

/** Status badge per state (P:8229-8246): paid green, partial orange, owed and void red, «köhnə qeyd» grey. */
export const STATE_TONE = {
  PAID: 'success',
  SETTLED: 'success',
  PARTIAL: 'pending',
  OWED: 'danger',
  VOID: 'danger',
  RETRO: 'neutral',
} as const satisfies Record<ExpenseState, string>;

/** Table head cell of the Məsrəf and Sərmayə lists (P:1798, P:3160). */
export const RECORD_TH =
  'px-2 py-[9px] text-left text-caption font-bold tracking-[0.06em] whitespace-nowrap text-subtle uppercase';

/** The prototype filter controls (P:1776-1789) on the shared control base: 12.5px, 8px 10px, 9px radius. */
export const FILTER_CONTROL =
  'min-h-0 w-auto rounded-control px-[10px] py-2 text-compact text-ink-2';

export const EMPTY_SALE_FILTERS: SaleFilters = {
  q: '',
  channel: null,
  payment: null,
  status: null,
  from: '',
  to: '',
};

export const EMPTY_FILTERS: ExpenseFilters = {
  q: '',
  state: null,
  categoryIds: '',
  from: '',
  to: '',
};

/** The 409 of a void whose cash is spent (P:16078), with the live kassa from its `details`. */
export function spentKassa(error: unknown): { balance: number; farmId: string | null } | null {
  if (!isApiError(error) || error.code !== 'OVERDRAFT') return null;
  const { details } = error;
  if (typeof details !== 'object' || details === null || !('balance' in details)) return null;
  if (typeof details.balance !== 'number') return null;
  const farmId = 'farmId' in details && typeof details.farmId === 'string' ? details.farmId : null;
  return { balance: details.balance, farmId };
}
