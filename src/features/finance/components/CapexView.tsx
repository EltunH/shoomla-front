import { Landmark } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Badge, ErrorState, ListSkeleton } from '@/shared/ui';
import { LONG_LIST_FIRST, EXPENSE_MORE } from '../api/financeApi';
import {
  useCapexSummaryQuery,
  useCategoryFilterOptions,
  useExpensesQuery,
} from '../api/useFinanceQueries';
import { EMPTY_FILTERS, RECORD_TH, STATE_TONE, formerNamesText, moneyText } from '../records';
import type { ExpenseFilters, ExpenseRow, ExpenseState } from '../types';
import { CapexCards } from './CapexCards';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { ExpenseRowActions } from './ExpenseTable';
import { RecordFilterBar } from './RecordFilterBar';
import { VoidExpenseDialog } from './VoidExpenseDialog';

/**
 * «Sərmayə» (FINANCE_SPEC 2.5, P:3122-3180): the cards, the filter bar and «Sərmayə qalemləri»: `kind CAPEX` events,
 * purchases and capitalised labour, newest first. Totals, states and the category list are the backend's (AN-94).
 */
export function CapexView({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<ExpenseFilters>(EMPTY_FILTERS);
  const [limit, setLimit] = useState(LONG_LIST_FIRST);
  const [open, setOpen] = useState<ExpenseRow | null>(null);
  const [voiding, setVoiding] = useState<ExpenseRow | null>(null);
  const summary = useCapexSummaryQuery(farmId);
  const fallbackOptions = useCategoryFilterOptions(farmId, 'CAPEX');
  // Text and dates are asked once the typing stops (a date input fires on every partial year).
  const q = useDebouncedValue(filters.q.trim(), 300);
  const from = useDebouncedValue(filters.from, 300);
  const to = useDebouncedValue(filters.to, 300);
  const rows = useExpensesQuery(farmId, 'ALL', { ...filters, q, from, to }, limit, {
    kind: 'CAPEX',
  });
  const data = rows.data;
  const left = data ? data.total - data.items.length : 0;
  const stateName = (state: ExpenseState) =>
    state === 'RETRO' ? t('finance.capex.stateRetro') : t(`finance.expenses.states.${state}`);

  return (
    <div>
      <CapexCards farmId={farmId} summary={summary} />
      <RecordFilterBar
        filters={filters}
        onChange={(patch) => {
          setFilters((current) => ({ ...current, ...patch }));
          setLimit(LONG_LIST_FIRST);
        }}
        // The summary's names hold the «… — anbar alışı» rows too; without it (pending BR-62) the registry's.
        categories={summary.data?.categories ?? fallbackOptions}
        searchPlaceholder={t('finance.capex.search')}
        searchLabel={t('finance.capex.searchLabel')}
        searchClass="min-w-[190px]"
        stateClass="min-w-[130px]"
        categoryClass="min-w-[145px]"
        stateName={stateName}
        results={t('finance.capex.results', {
          shown: data?.matchedTotal ?? '—',
          all: data?.scopeTotal ?? '—',
        })}
      />
      {rows.isError && <ErrorState error={rows.error} onRetry={() => void rows.refetch()} />}
      {rows.isPending && <ListSkeleton rows={6} />}
      {data && (
        <section className="overflow-hidden rounded-card border border-border bg-surface">
          <h2 className="flex items-center gap-2 border-b border-divider px-5 py-[15px] text-[15px] font-semibold text-ink">
            <Landmark aria-hidden className="size-[17px] text-info-accent" />
            {t('finance.capex.title')}
          </h2>
          <div
            className={cn('overflow-x-auto', rows.isPlaceholderData && 'opacity-60')}
            aria-busy={rows.isPlaceholderData}
          >
            {/* Under 820px the prototype's tables size their columns by content on one line (`main table`, P:63). */}
            <table className="w-full min-w-[920px] table-fixed border-collapse max-md:table-auto max-md:whitespace-nowrap">
              <thead>
                <tr className="bg-canvas">
                  <th className={cn(RECORD_TH, 'w-[230px] ps-5')}>
                    {t('finance.capex.colCategory')}
                  </th>
                  <th className={cn(RECORD_TH, 'w-[96px]')}>{t('finance.expenses.colDate')}</th>
                  <th className={cn(RECORD_TH, 'w-[150px]')}>{t('finance.capex.colParty')}</th>
                  <th className={RECORD_TH}>{t('finance.expenses.colDescription')}</th>
                  <th className={cn(RECORD_TH, 'w-[110px] text-center')}>
                    {t('finance.expenses.colStatus')}
                  </th>
                  <th className={cn(RECORD_TH, 'w-[110px] text-center')}>
                    {t('finance.expenses.colAmount')}
                  </th>
                  <th className={cn(RECORD_TH, 'sticky end-0 w-[132px] bg-canvas pe-4 text-end')}>
                    {t('finance.expenses.colActions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <CapexRow
                    key={row.id}
                    row={row}
                    onOpen={() => setOpen(row)}
                    onVoid={() => setVoiding(row)}
                  />
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="px-5 py-[18px] text-compact text-muted">
                {t('finance.expenses.empty')}
              </p>
            )}
          </div>
          {left > 0 && (
            <div className="flex justify-center border-t border-divider px-5 py-[10px]">
              <button
                type="button"
                onClick={() => setLimit((current) => current + EXPENSE_MORE)}
                className="min-h-11 rounded-control border border-border bg-surface px-4 text-compact font-semibold text-ink-2 hover:bg-canvas"
              >
                {t('finance.expenses.more', { count: Math.min(EXPENSE_MORE, left), left })}
              </button>
            </div>
          )}
        </section>
      )}
      {open && <ExpenseDetailDialog row={open} onClose={() => setOpen(null)} />}
      {voiding && <VoidExpenseDialog row={voiding} onClose={() => setVoiding(null)} />}
    </div>
  );
}

function CapexRow({
  row,
  onOpen,
  onVoid,
}: {
  row: ExpenseRow;
  onOpen: () => void;
  onVoid: () => void;
}) {
  const { t } = useTranslation();
  const strike = row.state === 'VOID' && 'line-through opacity-55';
  // The note ends with the names it was written with (P:8199, audit F-7).
  const description = [row.description, formerNamesText(t, row.formerNames)]
    .filter(Boolean)
    .join(' · ');
  return (
    <tr className="border-t border-canvas hover:bg-canvas">
      <td className={cn('py-[10px] pe-2 ps-5', strike)}>
        <span className="block truncate text-body font-medium text-ink-2" title={row.categoryName}>
          {row.categoryName}
        </span>
        <span className="block text-caption text-subtle tnum">{row.docNo ?? '—'}</span>
      </td>
      <td className={cn('px-2 py-[10px] text-label whitespace-nowrap text-muted tnum', strike)}>
        {formatDate(row.businessDate)}
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span className="block truncate text-label text-muted" title={row.partyName ?? undefined}>
          {row.partyName ?? '—'}
        </span>
      </td>
      <td className={cn('px-2 py-[10px]', strike)}>
        <span className="block truncate text-label text-muted" title={description}>
          {description || '—'}
        </span>
      </td>
      <td className={cn('px-2 py-[10px] text-center', strike)}>
        <Badge tone={STATE_TONE[row.state]}>
          {t(`finance.expenses.states.${row.state}`)}
          {row.state === 'PARTIAL' &&
            ` ${t('finance.capex.remaining', { amount: moneyText(row.remaining) })}`}
        </Badge>
      </td>
      <td
        className={cn(
          'px-2 py-[10px] text-center text-body font-semibold whitespace-nowrap text-info tnum',
          strike,
        )}
      >
        {formatMoney(row.amount)}
      </td>
      <ExpenseRowActions
        row={row}
        canPay={row.source !== 'PURCHASE'}
        onOpen={onOpen}
        onVoid={onVoid}
      />
    </tr>
  );
}
