import type { TFunction } from 'i18next';
import { isApiError, type ApiError } from '@/shared/api';
import {
  formatDate,
  formatKg,
  formatMoney,
  formatNumber,
  formatPerKg,
  formatQuantity,
} from '@/shared/lib/format';
import type {
  ExpenseFilters,
  ExpenseState,
  MayaFilters,
  SaleFilters,
  ShipmentLine,
  StorageLotRow,
  WriteOffRow,
} from './types';

/** A Ziyan row's quantity: «N ağac» or «N kq»; empty when the row has none. */
export function writeOffQuantity(t: TFunction, row: WriteOffRow) {
  return row.treeCount !== null
    ? t('finance.writeOffs.treeCount', { count: row.treeCount, n: formatNumber(row.treeCount) })
    : row.quantityMilli !== null
      ? formatQuantity(row.quantityMilli, row.unit)
      : '';
}

/** «qeyddə köhnə ad: A, B» (P:8199, audit F-7): null when the record keeps today's names or the server did not say. */
export const formerNamesText = (t: TFunction, names: string[]) =>
  names.length > 0 ? t('finance.expenses.formerNames', { names: names.join(', ') }) : null;

/** «+X ₼» / «−X ₼» of a net figure (P:12345). */
export const signedMoney = (value: number) =>
  `${value >= 0 ? '+' : '−'}${formatMoney(Math.abs(value))}`;

/** A server percent with one decimal, «42,7» (P:12347). */
export const percentText = (value: number) => String(value).replace('.', ',');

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
  'px-2 py-[9px] text-start text-caption font-bold tracking-[0.06em] whitespace-nowrap text-subtle uppercase';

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

/** Xərc-izahat shows 50 records at a time (P:12455). */
export const MAYA_PAGE = 50;
export const EMPTY_MAYA_FILTERS: MayaFilters = {
  parcelId: '',
  varietyId: '',
  type: '',
  q: '',
  categoryId: '',
};

export const EMPTY_FILTERS: ExpenseFilters = {
  q: '',
  state: null,
  categoryIds: '',
  from: '',
  to: '',
};

/**
 * A void whose cash is spent (P:16078): today's kassa short (OVERDRAFT) or a past day's (HARD_CAP_RETRO, `day` and its
 * `closing`, BE `cash-balance.service.ts:45-50`); a figure null when the answer has none (BR-87; BG6 G-28).
 */
export type SpentKassa = {
  code: 'OVERDRAFT' | 'HARD_CAP_RETRO';
  balance: number | null;
  farmId: string | null;
  day: string | null;
  closing: number | null;
};

/** The block of the check read when a void dialog opens (audit M-18, BR-150), in the 409's shape. */
export const checkedKassa = (
  block:
    | { code: SpentKassa['code']; farmId: string; balance: number; day?: string; closing?: number }
    | null
    | undefined,
): SpentKassa | null =>
  block ? { ...block, day: block.day ?? null, closing: block.closing ?? null } : null;

/** The block from the 409 of the void (the fallback of the check read before it, audit M-18), else null. */
export function spentKassa(error: unknown): SpentKassa | null {
  if (!isApiError(error) || (error.code !== 'OVERDRAFT' && error.code !== 'HARD_CAP_RETRO'))
    return null;
  const details: Record<string, unknown> =
    typeof error.details === 'object' && error.details ? { ...error.details } : {};
  const number = (value: unknown) => (typeof value === 'number' ? value : null);
  const text = (value: unknown) => (typeof value === 'string' ? value : null);
  return {
    code: error.code,
    balance: number(details.balance),
    farmId: text(details.farmId),
    day: text(details.day),
    closing: number(details.closing),
  };
}

/** 409 HARD_CAP_RETRO of a write: the day the kassa would close below zero, with its closing when it is sent. */
export function retroText(t: TFunction, error: unknown): string | null {
  const kassa = spentKassa(error);
  if (kassa?.code !== 'HARD_CAP_RETRO' || kassa.day === null) return null;
  const day = formatDate(kassa.day);
  return kassa.closing === null
    ? t('finance.payment.errors.retroDayNoFigure', { day })
    : t('finance.payment.errors.retroDay', { day, closing: formatMoney(kassa.closing) });
}

/** A backend figure, or «—» when the backend does not send it (owner Q455 note). */
export const moneyText = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : formatMoney(value);

/** The signed amount of a kassa row; one the backend leaves out is «—» without a sign. */
export const kassaMoney = (sign: '+' | '−', value: number | undefined) =>
  value === undefined ? '—' : `${sign}${formatMoney(value)}`;

/** A pending route's 404 (owner Q494 a): its figure or section shows «—», not an error. */
export const isMissingRoute = (error: unknown) => isApiError(error) && error.status === 404;

const RATE_LIMITED = 429;
/**
 * A preview the backend refused (4xx): the reason shows and the save stays shut. A server error, a lost connection or the
 * rate limit refuses nothing: the save goes and the backend decides (D-j1).
 */
export const isRefusal = (error: unknown): error is ApiError =>
  isApiError(error) && error.status >= 400 && error.status < 500 && error.status !== RATE_LIMITED;

/** A date of a refusal's `details`, null when the answer has none. */
export function refusalDate(error: ApiError, key: string): string | null {
  const { details } = error;
  const value: unknown =
    typeof details === 'object' && details !== null ? Reflect.get(details, key) : null;
  return typeof value === 'string' ? value : null;
}

/** A per-kq figure (₼/kq × 10⁴) without its unit, or «—». */
export const perKgText = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : formatPerKg(value, { unit: false });

/**
 * One cost part of a load or lot card as the prototype's table row (P:16005-16008, P:12259-12260). `isHidden`: the reader
 * has no money, so a missing rate says nothing about the harvest and a missing share nothing about the split.
 */
export function costLineRow(line: ShipmentLine, kg: string, t: TFunction, isHidden: boolean) {
  const row = moneyRow(line, kg, t);
  if (!isHidden) return row;
  return { ...row, ...(line.kind === 'EXPENSE' ? {} : { detail: '—' }), share: '—' };
}

function moneyRow(line: ShipmentLine, kg: string, t: TFunction) {
  switch (line.kind) {
    case 'PRODUCTION':
      // A lot sale's kg outside its lots is «İstehsal — anbardan» with its own kg (P:16214).
      return {
        name: t(
          line.isRest
            ? 'finance.shipments.card.productionRest'
            : 'finance.shipments.card.production',
        ),
        // A backend cost without its rate (BR-61) is no missing harvest: its detail is «—».
        detail:
          line.rateE4 === null
            ? line.amount === null
              ? t('finance.shipments.card.productionMissing')
              : '—'
            : t(
                line.isRest
                  ? 'finance.shipments.card.productionRestDetail'
                  : 'finance.shipments.card.productionDetail',
                {
                  kg: line.quantityGram === undefined ? kg : formatKg(line.quantityGram),
                  rate: formatPerKg(line.rateE4),
                },
              ),
        // A lot sale's rows always show «100%» (P:16214); only the plain production row has «—» without a maya.
        share: line.amount === null && !line.isRest ? '—' : '100%',
        amount: line.amount === null ? '—' : formatMoney(line.amount),
        perKg: perKgText(line.rateE4),
      };
    case 'LOT':
      return {
        name:
          line.lotDocNo === null
            ? t('finance.shipments.card.lotDeleted')
            : t('finance.shipments.card.lotName', { docNo: line.lotDocNo }),
        detail:
          line.rateE4 === null
            ? t('finance.shipments.card.lotMissing')
            : t('finance.shipments.card.lotDetail', {
                kg: formatKg(line.quantityGram),
                rate: formatPerKg(line.rateE4),
              }),
        share: '100%',
        amount: line.amount === null ? '—' : formatMoney(line.amount),
        perKg: perKgText(line.rateE4),
      };
    case 'EXPENSE':
      return {
        name: `${line.docNo} · ${line.categoryName}`,
        detail: [
          line.partyName,
          formatDate(line.businessDate),
          line.payment === 'OWED' && t('finance.shipments.card.owed'),
          line.payment === 'RETRO' && t('finance.shipments.card.retro'),
          line.sharePercent !== null &&
            t('finance.shipments.card.recordTotal', { amount: moneyText(line.recordAmount) }),
        ]
          .filter(Boolean)
          .join(' · '),
        share:
          line.sharePercent === null
            ? '100%'
            : t('finance.shipments.card.share', {
                amount: moneyText(line.recordAmount),
                percent: percentText(line.sharePercent),
              }),
        amount: moneyText(line.amount),
        perKg: perKgText(line.perKgE4),
      };
    case 'TARA':
      return {
        name: t('finance.shipments.card.tara'),
        detail: t('finance.shipments.card.taraDetail', { docNos: line.docNos.join(', ') }),
        share: '—',
        amount: moneyText(line.amount),
        perKg: perKgText(line.perKgE4),
      };
  }
}

/** «{bağ} — öz» / «{tərəf} — kənar» (P:12143); «—» when the backend does not send it (BR-59). */
export const lotLocationText = (t: TFunction, location: StorageLotRow['location']) =>
  location === null
    ? '—'
    : t(location.kind === 'OWN' ? 'finance.lots.locOwn' : 'finance.lots.locExternal', {
        name: location.name,
      });
