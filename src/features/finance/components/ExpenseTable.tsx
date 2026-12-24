import { Eye, X } from 'lucide-react';
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { settling } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { voidsMachinery } from '@/features/machinery';
import { materialPermissions } from '@/features/materials';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';
import { EXPENSE_MORE } from '../api/financeApi';
import { useFinancePermissions } from '../permissions';
import { RECORD_TH, STATE_TONE, formerNamesText, moneyText } from '../records';
import type { ExpenseList, ExpenseRow } from '../types';
import { PayButton } from './BalanceBits';

type ExpenseTableProps = {
  title: ReactNode;
  data: ExpenseList;
  isStale: boolean;
  onMore: () => void;
  onOpen: (row: ExpenseRow) => void;
  onVoid: (row: ExpenseRow) => void;
};

/**
 * One Məsrəf card (FINANCE_SPEC 2.2 item 5, P:1794-1832): header with the group's backend total, the table, and
 * «Daha N göstər (M qalıb)». Row click and the eye open the record detail (F6); «Ödə» opens the payment with this
 * record picked; × voids (F7). Auto field-work rows have no × (voided at the source, S8:89).
 */
export function ExpenseTable({ title, data, isStale, onMore, onOpen, onVoid }: ExpenseTableProps) {
  const { t } = useTranslation();
  const left = data.total - data.items.length;
  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-divider px-5 py-[13px]">
        <h2 className="text-input font-semibold text-ink">{title}</h2>
        <span className="text-input font-bold text-caution tnum">{moneyText(data.groupTotal)}</span>
      </div>
      {/* Scrolls sideways on a phone; the action column stays pinned on the right (P:1797, P:1807). */}
      <div className={cn('overflow-x-auto', isStale && 'opacity-60')} aria-busy={isStale}>
        {/* Under 820px the prototype's tables size their columns by content on one line (`main table`, P:63). */}
        <table className="w-full min-w-[900px] table-fixed border-collapse max-md:table-auto max-md:whitespace-nowrap">
          <thead>
            <tr className="bg-canvas">
              <th className={cn(RECORD_TH, 'ps-5')}>{t('finance.expenses.colParty')}</th>
              <th className={RECORD_TH}>{t('finance.expenses.colDate')}</th>
              <th className={RECORD_TH}>{t('finance.expenses.colCategory')}</th>
              <th className={RECORD_TH}>{t('finance.expenses.colDescription')}</th>
              <th className={cn(RECORD_TH, 'text-center')}>{t('finance.expenses.colStatus')}</th>
              <th className={cn(RECORD_TH, 'text-center')}>{t('finance.expenses.colAmount')}</th>
              <th className={cn(RECORD_TH, 'sticky end-0 bg-canvas pe-4 text-end')}>
                {t('finance.expenses.colActions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((row) => (
              <ExpenseLine
                key={row.id}
                row={row}
                onOpen={() => onOpen(row)}
                onVoid={() => onVoid(row)}
              />
            ))}
          </tbody>
        </table>
        {data.items.length === 0 && (
          <p className="px-5 py-[18px] text-compact text-muted">{t('finance.expenses.empty')}</p>
        )}
      </div>
      {left > 0 && (
        <div className="flex justify-center border-t border-divider px-5 py-[10px]">
          <button
            type="button"
            onClick={onMore}
            className="min-h-11 rounded-control border border-border bg-surface px-4 text-compact font-semibold text-ink-2 hover:bg-canvas"
          >
            {t('finance.expenses.more', { count: Math.min(EXPENSE_MORE, left), left })}
          </button>
        </div>
      )}
    </section>
  );
}

/** «Tərəf · Sənəd» (P:9009): the party and the document number, either alone when the other is missing. */
const partyCell = (row: ExpenseRow) =>
  [row.partyName, row.docNo].filter(Boolean).join(' · ') || '—';

function ExpenseLine({
  row,
  onOpen,
  onVoid,
}: {
  row: ExpenseRow;
  onOpen: () => void;
  onVoid: () => void;
}) {
  const { t } = useTranslation();
  const isVoid = row.state === 'VOID';
  const strike = isVoid && 'line-through opacity-55';
  const isPartial = row.state === 'PARTIAL';
  // A partly paid record shows what is left (P:9009); the description says the record's whole amount.
  const shown = isPartial ? row.remaining : row.amount;
  const description = [
    row.description,
    formerNamesText(t, row.formerNames),
    persons(row, t),
    row.state === 'SETTLED' ? t('finance.expenses.settledNote') : null,
    isPartial ? t('finance.expenses.partialNote', { amount: moneyText(row.amount) }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <tr
      className="cursor-pointer border-t border-canvas hover:bg-canvas"
      onClick={onOpen}
      title={t('finance.expenses.rowTitle')}
    >
      <td className={cn('py-[10px] pe-2 ps-5', strike)}>
        <span className="block truncate text-body font-medium text-ink-2" title={partyCell(row)}>
          {partyCell(row)}
        </span>
      </td>
      <td className={cn('px-2 py-[10px] text-label whitespace-nowrap text-muted tnum', strike)}>
        {formatDate(row.businessDate)}
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span className="block truncate text-label text-muted" title={row.categoryName}>
          {row.categoryName}
        </span>
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span className="block truncate text-label text-muted" title={description}>
          {description}
        </span>
      </td>
      <td className={cn('px-2 py-[10px] text-center', strike)}>
        <Badge tone={STATE_TONE[row.state]}>{t(`finance.expenses.states.${row.state}`)}</Badge>
      </td>
      <td
        className={cn(
          'px-2 py-[10px] text-center text-body font-semibold whitespace-nowrap text-ink tnum',
          strike,
        )}
      >
        {moneyText(shown)}
      </td>
      <ExpenseRowActions row={row} canPay onOpen={onOpen} onVoid={onVoid} />
    </tr>
  );
}

/**
 * The pinned action cell of a Məsrəf or Sərmayə row (P:1818-1830, P:3176-3180): «Ödə» with this record picked, the
 * detail, the void. A purchase is voided by the materials writers (Sahib, Menecer; MS §4.1), an event by the finance
 * ones (FN-5); auto field-work rows are voided at the source (S8:89).
 */
export function ExpenseRowActions({
  row,
  canPay,
  hasPayColumn = true,
  onOpen,
  onVoid,
}: {
  row: ExpenseRow;
  /** Sərmayə purchases have no «Ödə» in the row (P:10772). */
  canPay: boolean;
  /** Gəlir rows have only the eye and the × (P:1506-1509). */
  hasPayColumn?: boolean;
  onOpen: () => void;
  onVoid: () => void;
}) {
  const { t } = useTranslation();
  const access = useAccess();
  const { canSettle, canDelete, seesMoney } = useFinancePermissions();
  const { isAllFarms } = useSelectedFarm();
  // A purchase is voided in its orchard too (OQ-2 c). A void settles: an archived farm takes it (owner decision 6a).
  // Each void also needs its module's «Silə bilər» (owner Q580 a; BG1b G-31).
  const purchase = materialPermissions(settling(access));
  const canVoidPurchase = purchase.canWrite && purchase.canDelete && !isAllFarms;
  // A purchase is voided on its own document: a material one in the stock, a lot and a tara record in Maliyyə, a fuel one
  // with Texnika's void (BE MACHINERY VOID).
  const ofPurchase =
    row.sourceModule === 'materials'
      ? canVoidPurchase && row.sourceId !== null
      : row.sourceModule === 'fuel'
        ? voidsMachinery(settling(access)) && !isAllFarms && row.sourceId !== null
        : (row.sourceModule === 'tara' || (row.sourceModule === 'lot' && row.sourceId !== null)) &&
          canSettle &&
          canDelete;
  // Undoing a paid sale, or a material or lot purchase paid from the box, moves the kassa: refused without «Pul
  // məbləğlərini görür» (BE fin-event.service.ts:330, purchase.service.ts:324, lot.service.ts:231). A plain expense is not.
  const movesKassa =
    row.state === 'PAID' &&
    (row.kind === 'INCOME' || row.sourceModule === 'materials' || row.sourceModule === 'lot');
  const canVoid =
    row.state !== 'VOID' &&
    (seesMoney || !movesKassa) &&
    row.source !== 'FIELD_WORK' &&
    (row.source === 'PURCHASE' ? ofPurchase : canSettle && canDelete);
  // What is left is the mock's extra (BR-63): unknown (null) keeps «Ödə», the payment reads the open records.
  const isOwed = (row.state === 'OWED' || row.state === 'PARTIAL') && row.remaining !== 0;
  return (
    // The cell keeps its clicks (and those of the dialogs it opens) from opening the row.
    <td
      className="sticky end-0 border-s border-divider bg-surface py-2 pe-4 ps-2"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-end gap-1.5">
        {hasPayColumn && (
          <span className="flex w-[58px] flex-none justify-end">
            {canPay && isOwed && row.partyId && row.partyType && row.partyOwed !== null && (
              <PayButton
                look="row"
                payee={{
                  partyId: row.partyId,
                  partyName: row.partyName ?? '',
                  partyType: row.partyType,
                  farmId: row.farmId,
                  direction: 'OUT',
                  // The record's own remaining (P:9152, audit M-6), named in the head.
                  open: row.remaining,
                  target: row.id,
                  targetDocNo: row.docNo ?? undefined,
                  // «Tapşıran» opens with the record's own (Q63 b, BW8j2 J2-17).
                  assignedById: row.assignedById ?? undefined,
                }}
              />
            )}
          </span>
        )}
        <span className="flex w-[26px] flex-none justify-center">
          <button
            type="button"
            onClick={onOpen}
            title={t('finance.expenses.view')}
            aria-label={t('finance.expenses.viewOf', { docNo: row.docNo ?? '' })}
            className="flex size-8 flex-none items-center justify-center rounded-[7px] border border-view-border bg-selected hover:brightness-[0.97] pointer-coarse:size-11"
          >
            <Eye aria-hidden className="size-[13px] text-view" />
          </button>
        </span>
        <span className="flex w-[26px] flex-none justify-center">
          {canVoid && (
            <button
              type="button"
              onClick={onVoid}
              title={t('finance.expenses.void')}
              aria-label={t('finance.expenses.voidOf', { docNo: row.docNo ?? '' })}
              className="flex size-8 flex-none items-center justify-center rounded-[7px] border border-danger-border bg-surface hover:bg-danger-tint pointer-coarse:size-11"
            >
              <X aria-hidden className="size-[13px] text-danger" />
            </button>
          )}
        </span>
      </div>
    </td>
  );
}

/** One person in both roles is written once (`_tvOdStr`, P:8948). */
function persons(row: ExpenseRow, t: TFunction) {
  const assigned = row.assignedByName;
  const paid = row.paidByName;
  if (assigned && paid) {
    return assigned === paid
      ? t('finance.expenses.personsSame', { name: assigned })
      : t('finance.expenses.personsBoth', { assigned, paid });
  }
  if (assigned) return t('finance.expenses.personsAssigned', { name: assigned });
  if (paid) return t('finance.expenses.personsPaid', { name: paid });
  return null;
}
