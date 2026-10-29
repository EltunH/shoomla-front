import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import type { SummaryFilters } from '../api/financeApi';
import { useFinanceSummaryQuery } from '../api/useFinanceQueries';
import { isStatusFilter, STATUS_FILTERS, type StatusFilter } from '../eventStatus';
import type { EventFilters } from '../types';
import { EventGroup } from './EventGroup';
import { ExpenseCards } from './ExpenseCards';
import { PayablesStrip } from './PayablesStrip';

/** URL params of the tab's filters (CC: filters live in the URL). */
const P = { q: 'q', status: 'status', category: 'category', from: 'from', to: 'to', year: 'year' };

const STATUS_LABELS: Record<StatusFilter, ParseKeys> = {
  owed: 'finance.status.owed',
  partial: 'finance.status.partial',
  paid: 'finance.status.paid',
  confirmed: 'finance.status.confirmed',
  void: 'finance.status.void',
  retro: 'finance.status.retro',
};

const controlClasses =
  'rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink-2 outline-none focus-visible:border-brand-400 pointer-coarse:text-[16px]';

type ExpensesTabProps = {
  farmId: string | null;
  canWrite: boolean;
};

/**
 * Tab «Məsrəf» (FINANCE_SPEC 2.2, sub-phase 17c): year card, salary card, «Veriləcəklər», filters and the groups
 * «Ödəniləsilər» / «Bütün məsrəflər». Filters go to the backend; totals and counts are its figures.
 */
export function ExpensesTab({ farmId, canWrite }: ExpensesTabProps) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const search = params.get(P.q) ?? '';
  const q = useDebouncedValue(search.trim(), 300);
  const rawStatus = params.get(P.status);
  const status = isStatusFilter(rawStatus) ? rawStatus : null;
  const categoryId = params.get(P.category) ?? '';
  const from = params.get(P.from) ?? '';
  const to = params.get(P.to) ?? '';
  const thisYear = String(new Date().getFullYear());
  const rawYear = params.get(P.year);
  const year = rawYear === 'all' ? null : (rawYear ?? thisYear);
  const setParam = (key: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(key, value);
        else current.delete(key);
        return current;
      },
      { replace: true },
    );
  const clear = () =>
    setParams(
      (current) => {
        for (const key of [P.q, P.status, P.category, P.from, P.to]) current.delete(key);
        return current;
      },
      { replace: true },
    );

  const filters: EventFilters = {
    kind: 'EXPENSE',
    ...(status ? STATUS_FILTERS[status] : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(q ? { q } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };
  const summaryFilters: SummaryFilters = { ...filters, year };
  const summary = useFinanceSummaryQuery(farmId, summaryFilters);
  // On the debounced text: the chip shows the count of the search the backend answered.
  const isFiltered = Boolean(q || status || categoryId || from || to);
  // Payable rows sit in their own group on top for those who can pay them (`canPay`, P:9020-9029).
  const splitsOpen = canWrite;

  if (summary.isError) {
    return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  }
  if (!summary.data) return <ListSkeleton rows={6} />;

  return (
    <div className="flex flex-col gap-[14px]">
      <ExpenseCards
        summary={summary.data}
        year={year}
        onYear={(next) => setParam(P.year, next ?? 'all')}
        canWrite={canWrite}
      />
      <PayablesStrip farmId={farmId} canPay={canWrite} />
      {/* The prototype filter card adds its own 14px under the column gap (P:1772). */}
      <div className="mb-[14px] rounded-card border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setParam(P.q, event.target.value)}
            aria-label={t('finance.expenses.searchLabel')}
            placeholder={t('finance.expenses.search')}
            className={`min-w-[200px] flex-2 ${controlClasses}`}
          />
          <select
            aria-label={t('finance.expenses.statusLabel')}
            value={status ?? ''}
            onChange={(event) => setParam(P.status, event.target.value)}
            className={`min-w-[135px] flex-1 ${controlClasses}`}
          >
            <option value="">{t('finance.expenses.statusAll')}</option>
            {Object.entries(STATUS_LABELS).map(([value, key]) => (
              <option key={value} value={value}>
                {t(key)}
              </option>
            ))}
          </select>
          <select
            aria-label={t('finance.expenses.categoryLabel')}
            value={categoryId}
            onChange={(event) => setParam(P.category, event.target.value)}
            className={`min-w-[150px] flex-1 ${controlClasses}`}
          >
            <option value="">{t('finance.expenses.categoryAll')}</option>
            {summary.data.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={from}
            onChange={(event) => setParam(P.from, event.target.value)}
            aria-label={t('finance.expenses.from')}
            title={t('finance.expenses.from')}
            className={controlClasses}
          />
          <span aria-hidden className="flex-none text-label text-muted">
            —
          </span>
          <input
            type="date"
            value={to}
            onChange={(event) => setParam(P.to, event.target.value)}
            aria-label={t('finance.expenses.to')}
            title={t('finance.expenses.to')}
            className={controlClasses}
          />
          {isFiltered && (
            <span className="flex-none rounded-chip border border-brand-100 bg-brand-50 px-[10px] py-[6px] text-badge font-bold text-brand-700 tnum">
              {t('finance.expenses.results', { count: summary.data.count })}
            </span>
          )}
          {(isFiltered || search) && (
            <button
              type="button"
              onClick={clear}
              className="flex-none rounded-control border border-border bg-surface px-3 py-[7px] text-label font-semibold text-ink-3 hover:bg-canvas"
            >
              {t('common.actions.clear')}
            </button>
          )}
        </div>
      </div>
      {splitsOpen && (
        <EventGroup
          farmId={farmId}
          filters={{ ...filters, open: true, order: 'asc' }}
          title={(count) => t('finance.expenses.openGroup', { count })}
          total={summary.data.openTotal}
          canPay
          canVoid={canWrite}
          hideWhenEmpty
        />
      )}
      <EventGroup
        farmId={farmId}
        filters={splitsOpen ? { ...filters, open: false } : filters}
        title={() => t('finance.expenses.allGroup')}
        // All confirmed expenses, unfiltered, like the prototype's `_allTot` (P:9027).
        total={summary.data.total}
        canPay={false}
        canVoid={canWrite}
      />
    </div>
  );
}
