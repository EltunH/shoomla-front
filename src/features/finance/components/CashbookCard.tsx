import { BookOpen, Info, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Card, ErrorState, InfoTip, ListSkeleton } from '@/shared/ui';
import { CASHBOOK_SEARCH_MIN } from '../api/financeApi';
import { useCashbookQuery, useCashbookSummaryQuery } from '../api/useFinanceQueries';
import { cashbookVoidOf, useCashbookText } from '../cashbook';
import { useFinancePermissions } from '../permissions';
import { isMissingRoute } from '../records';
import type { CashbookKind, CashbookRow } from '../types';
import { MovementDialog } from './MovementDialog';
import { VoidMovementDialog } from './VoidMovementDialog';

/** Kind chips in prototype order (P:9207); `null` = «Hamısı». */
const CHIPS: (CashbookKind | null)[] = [
  null,
  'SALE',
  'EVENT',
  'PURCHASE',
  'TRANSFER',
  'CASH_OP',
  'OWNER_WITHDRAWAL',
  'PAYMENT_IN',
  'PAYMENT_OUT',
];
/** Chips with an explanation strip: the book is cash only, credit sales and purchases are not in it (P:9210). */
const HINTED: readonly CashbookKind[] = ['SALE', 'PURCHASE'];

const TH = 'py-[10px] text-[11px] font-semibold text-subtle uppercase';

/**
 * «Kassa hərəkətləri» (FINANCE_SPEC 2.3 item 7, P:2166-2187): the one journal of every cash movement of the farm,
 * newest first. Search goes to the backend from 2 letters (`q`), the kind chips send `kind` (pending, owner Q551
 * re-decided b, BR-63); the rows, the count and the «older» line are the backend's answer. Row click opens the
 * movement detail.
 */
export function CashbookCard({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<CashbookKind | null>(null);
  const [open, setOpen] = useState<CashbookRow | null>(null);
  const [voiding, setVoiding] = useState<CashbookRow | null>(null);
  // Voids are Sahib and Mühasib (FN-5); a Menecer wage receipt is voided by them too (backend RBAC). A void settles:
  // an archived farm takes it too (owner decision 6a).
  const { canSettle, canWrite, canDelete } = useFinancePermissions();
  // A count's void follows the count (a write, not a settlement: an archived farm counts nothing, F09-1). Every void
  // also needs Maliyyə «Silə bilər» (owner Q580 a; BG1b G-31).
  const mayVoid = (row: CashbookRow) => {
    const target = cashbookVoidOf(row);
    return canDelete && (target === 'count' ? canWrite : target !== null && canSettle);
  };
  const typed = useDebouncedValue(search.trim(), 300);
  // One letter searches nothing (openapi `q` minLength 2): the book stays unfiltered, no result chip.
  const q = typed.length >= CASHBOOK_SEARCH_MIN ? typed : '';
  const book = useCashbookQuery(farmId, { q, kind });
  const sum = useCashbookSummaryQuery(farmId, { q, kind });
  const isPayment = kind === 'PAYMENT_IN' || kind === 'PAYMENT_OUT';
  // The ÖD strip's route is pending (BR-63): its 404 is «—», another failure offers a retry (gate G-4).
  const isSumMissing = sum.isError && isMissingRoute(sum.error);
  const rows = book.data?.items ?? [];
  const total = book.data?.meta.total ?? 0;
  // The backend's row has no farm: the book's farm, or the mock's `farmId` under «Bütün bağlar» (BR-05).
  const farmOf = (row: CashbookRow) => row.farmId ?? farmId;
  const farmName = (row: CashbookRow) => farms.find((farm) => farm.id === farmOf(row))?.name ?? '—';

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-5 py-[14px]">
        <div className="flex items-center gap-1.5">
          <h2 className="flex items-center gap-2 text-card-title font-semibold text-ink">
            <BookOpen aria-hidden className="size-4 text-brand-600" />
            {t('finance.cashbook.title')}
          </h2>
          <InfoTip>{t('finance.cashbook.subtitle')}</InfoTip>
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-[7px]">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('finance.cashbook.searchLabel')}
            placeholder={t('finance.cashbook.search')}
            className="w-[180px] rounded-lg border border-border bg-surface px-[10px] py-[6px] text-label text-ink outline-none placeholder:text-subtle focus-visible:border-brand-400 pointer-coarse:text-[16px]"
          />
          {q && book.data && (
            <span className="flex-none rounded-chip bg-brand-100 px-[10px] py-1 text-badge font-bold text-brand-700 tnum">
              {t('finance.cashbook.results', { count: total })}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-[6px] border-b border-divider px-5 py-[10px]">
        {CHIPS.map((chip) => (
          <button
            key={chip ?? 'all'}
            type="button"
            aria-pressed={kind === chip}
            onClick={() => setKind(chip)}
            className={cn(
              'rounded-lg border px-[10px] py-[5px] text-badge font-semibold',
              kind === chip
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-border bg-surface text-muted',
            )}
          >
            {t(chip ? `finance.cashbook.kinds.${chip}` : 'finance.cashbook.all')}
          </button>
        ))}
      </div>
      {kind && HINTED.includes(kind) && (
        <p className="flex items-start gap-[7px] border-b border-divider bg-canvas px-5 py-2 text-badge leading-normal text-muted">
          <Info aria-hidden className="mt-px size-[13px] flex-none text-subtle" />
          <span>{t(`finance.cashbook.hints.${kind === 'SALE' ? 'SALE' : 'PURCHASE'}`)}</span>
        </p>
      )}
      {isPayment && (!sum.isError || isSumMissing) && (
        // P:2217: the ÖD chips' sum strip, from the backend (AN-105); it keeps its place while the sum loads (gate R2-1).
        <p
          aria-busy={!sum.data && !isSumMissing}
          className="flex items-center gap-2 border-b border-divider bg-canvas px-5 py-[9px]"
        >
          <Wallet aria-hidden className="size-[14px] flex-none text-muted" />
          <span
            className={cn(
              'text-[12.5px] font-bold tnum',
              kind === 'PAYMENT_IN' ? 'text-brand-700' : 'text-danger-strong',
            )}
          >
            {isSumMissing
              ? t(
                  kind === 'PAYMENT_IN'
                    ? 'finance.cashbook.sumInUnknown'
                    : 'finance.cashbook.sumOutUnknown',
                )
              : sum.data
                ? t(kind === 'PAYMENT_IN' ? 'finance.cashbook.sumIn' : 'finance.cashbook.sumOut', {
                    amount: formatMoney(sum.data.amount),
                    count: sum.data.count,
                  })
                : ' '}
          </span>
        </p>
      )}
      {isPayment && sum.isError && !isSumMissing && (
        // Gate G-4: a failed sum says so instead of dropping the strip.
        <ErrorState error={sum.error} onRetry={() => void sum.refetch()} />
      )}
      {book.isError && <ErrorState error={book.error} onRetry={() => void book.refetch()} />}
      {book.isPending && <ListSkeleton rows={6} />}
      {book.data && rows.length === 0 && (
        <p className="px-5 py-[18px] text-compact text-muted">{t('finance.cashbook.empty')}</p>
      )}
      {rows.length > 0 && (
        <>
          {/* Scrolls sideways on a phone (PATTERNS 4: tables scroll), so the amount columns are never cut off. */}
          <div
            className={cn('overflow-x-auto', book.isPlaceholderData && 'opacity-60')}
            aria-busy={book.isPlaceholderData}
          >
            <table className="w-full min-w-[520px] border-collapse">
              <thead>
                <tr className="bg-canvas">
                  <th className={cn(TH, 'w-[92px] px-5 text-start')}>
                    {t('finance.cashbook.date')}
                  </th>
                  <th className={cn(TH, 'px-3 text-start')}>{t('finance.cashbook.description')}</th>
                  <th className={cn(TH, 'w-[110px] px-3 text-start')}>
                    {t('finance.cashbook.kassa')}
                  </th>
                  <th className={cn(TH, 'w-[110px] px-3 text-end')}>{t('finance.cashbook.in')}</th>
                  <th className={cn(TH, 'w-[110px] px-5 text-end')}>{t('finance.cashbook.out')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <CashbookLine
                    // A transfer between two shown farms is one id on two rows (in and out).
                    key={`${row.source}-${row.id}-${row.direction}`}
                    row={row}
                    farmName={farmName(row)}
                    onOpen={() => setOpen(row)}
                    onVoid={mayVoid(row) ? () => setVoiding(row) : null}
                  />
                ))}
              </tbody>
            </table>
          </div>
          {total > rows.length && (
            // Paging metadata, not a money figure: rows beyond this page; a capped total has no exact count.
            <p className="border-t border-divider px-5 py-[10px] text-badge text-subtle">
              {book.data?.meta.totalCapped
                ? t('finance.cashbook.olderMany')
                : t('finance.cashbook.older', { count: total - rows.length })}
            </p>
          )}
        </>
      )}
      {open && (
        <MovementDialog row={open} farmName={farmName(open)} onClose={() => setOpen(null)} />
      )}
      {voiding && farmOf(voiding) && (
        <VoidMovementDialog
          row={voiding}
          farmId={farmOf(voiding) ?? ''}
          farmName={farmName(voiding)}
          onClose={() => setVoiding(null)}
        />
      )}
    </Card>
  );
}

type CashbookLineProps = {
  row: CashbookRow;
  farmName: string;
  onOpen: () => void;
  /** A live `ÖD-` receipt, `KS-` operation or count the user may void: the × after the out column (P:2181, Q53 a). */
  onVoid: (() => void) | null;
};

/** The × of a row: its accessible name and title by what it voids. */
const VOID_LABELS = {
  payment: ['finance.voidPayment.button', 'finance.voidPayment.buttonTitle'],
  operation: ['finance.voidPayment.buttonOp', 'finance.voidPayment.buttonOpTitle'],
  count: ['finance.voidPayment.buttonCount', 'finance.voidPayment.buttonCountTitle'],
} as const;

function CashbookLine({ row, farmName, onOpen, onVoid }: CashbookLineProps) {
  const { t } = useTranslation();
  const text = useCashbookText();
  const isVoid = row.status === 'VOID';
  const strike = isVoid && 'line-through opacity-50';
  const labels = VOID_LABELS[cashbookVoidOf(row) ?? 'operation'];
  return (
    <tr className="cursor-pointer border-t border-canvas hover:bg-canvas" onClick={onOpen}>
      <td className={cn('px-5 py-[10px] text-compact whitespace-nowrap text-muted tnum', strike)}>
        {formatDate(row.businessDate)}
      </td>
      <td className="px-3 py-[10px] text-compact text-ink-2">
        {/* The row opens with the keyboard through its description (a button), not the whole <tr>. */}
        {/* Enter / Space click the button; the click bubbles to the row's handler. */}
        <button type="button" className={cn('text-start', strike)}>
          {text(row)}
        </button>
        {isVoid && (
          // A void receipt keeps its amount on this line, not in the columns (`cxNote · amtStr`, P:9190).
          <div className="mt-0.5 text-[11px] text-danger-strong">
            {t('finance.cashbook.voidNote', {
              reason: row.voidReason ?? '',
              amount: formatMoney(row.amount),
            })}
          </div>
        )}
      </td>
      <td className="px-3 py-[10px] text-label whitespace-nowrap text-muted">{farmName}</td>
      <td className="px-3 py-[10px] text-end text-body font-bold whitespace-nowrap text-brand-700 tnum">
        {!isVoid && row.direction === 'IN' && row.amount > 0 && `+${formatMoney(row.amount)}`}
      </td>
      <td className="px-5 py-[10px] text-end text-body font-bold whitespace-nowrap text-danger tnum">
        {!isVoid && row.direction === 'OUT' && row.amount > 0 && `−${formatMoney(row.amount)}`}
        {onVoid && (
          <button
            type="button"
            onClick={(event) => {
              // The row opens the detail; the × opens only the void.
              event.stopPropagation();
              onVoid();
            }}
            aria-label={t(labels[0], { docNo: row.docNo })}
            title={t(labels[1])}
            className="ms-[7px] inline-flex size-[22px] items-center justify-center rounded-[6px] border border-danger-border bg-surface align-middle hover:bg-danger-tint pointer-coarse:size-11"
          >
            <X aria-hidden className="size-[11px] text-danger" />
          </button>
        )}
      </td>
    </tr>
  );
}
