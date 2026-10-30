import type { ExpenseFilters, ExpenseState } from './types';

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

export const EMPTY_FILTERS: ExpenseFilters = {
  q: '',
  state: null,
  categoryIds: '',
  from: '',
  to: '',
};
