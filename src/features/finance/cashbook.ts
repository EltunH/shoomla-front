import { useTranslation } from 'react-i18next';
import type { CashbookKind, CashbookRow } from './types';

type RowKind = Pick<CashbookRow, 'source' | 'what' | 'direction' | 'amount'>;

/**
 * The row names the app has (`finance.cashbook.whats.*`): the operations, the spend kinds, a cash purchase, a payment
 * by its direction and a count by its result as the backend names them (BE cashbook-kind-label.constant.ts; P:9196),
 * and the mock's pending tara deposit (BR-50).
 */
const WHATS = [
  'OPENING',
  'CASH_IN',
  'CASH_OUT',
  'OWNER_WITHDRAWAL',
  'TRANSFER',
  'EXPENSE',
  'CAPEX',
  'INCOME',
  'PURCHASE',
  'PAYMENT_IN',
  'PAYMENT_OUT',
  'CASH_COUNT',
  'CASH_COUNT_MATCH',
  'CASH_COUNT_IN',
  'CASH_COUNT_OUT',
  'TARA_DEPOSIT',
] as const;
export type CashbookWhat = (typeof WHATS)[number];

const isWhat = (value: string): value is CashbookWhat => WHATS.some((what) => what === value);

/** The name of a row; null for a `what` the app does not know yet (the row then shows the backend's word). */
export function cashbookWhatOf(row: RowKind): CashbookWhat | null {
  if (row.source === 'PAYMENT') return row.direction === 'IN' ? 'PAYMENT_IN' : 'PAYMENT_OUT';
  if (row.source === 'CASH_COUNT') {
    // A count's result is money: a reader without it gets neither the difference nor its side (BE W18 H-7).
    if (row.direction === undefined || row.amount === undefined) return 'CASH_COUNT';
    if (row.amount === 0) return 'CASH_COUNT_MATCH';
    return row.direction === 'IN' ? 'CASH_COUNT_IN' : 'CASH_COUNT_OUT';
  }
  return isWhat(row.what) ? row.what : null;
}

/** «{name} — {description} · {docNo}» (P:9187-9198): the app names the row by its kind, the backend sends the rest. */
export function useCashbookText() {
  const { t } = useTranslation();
  return (row: CashbookRow) => {
    const what = cashbookWhatOf(row);
    const name = what ? t(`finance.cashbook.whats.${what}`) : row.what;
    return `${row.description ? `${name} — ${row.description}` : name} · ${row.docNo}`;
  };
}

/** The chip a row belongs to (P:9207): a count and a tara deposit are «Mədaxil/Məxaric» like the prototype's. */
export function cashbookKindOf(row: RowKind): CashbookKind {
  switch (row.source) {
    case 'PAYMENT':
      return row.direction === 'IN' ? 'PAYMENT_IN' : 'PAYMENT_OUT';
    case 'FIN_EVENT':
      return row.what === 'INCOME' ? 'SALE' : row.what === 'PURCHASE' ? 'PURCHASE' : 'EVENT';
    case 'CASH_COUNT':
      return 'CASH_OP';
    default:
      return row.what === 'TRANSFER' || row.what === 'OWNER_WITHDRAWAL' ? row.what : 'CASH_OP';
  }
}

/**
 * The void a cashbook row offers (Q53 a, Q552 re-decided b): a live `KS-` operation, `ÖD-` receipt or count. A record
 * is voided at its source (Məsrəf, Gəlir), a tara deposit by a counter receipt (owner Q460 a).
 */
export function cashbookVoidOf(
  row: Pick<CashbookRow, 'source' | 'what' | 'status'>,
): 'operation' | 'payment' | 'count' | null {
  if (row.status === 'VOID') return null;
  if (row.source === 'PAYMENT') return 'payment';
  if (row.source === 'CASH_COUNT') return 'count';
  return row.source === 'CASH_OPERATION' && row.what !== 'TARA_DEPOSIT' ? 'operation' : null;
}
