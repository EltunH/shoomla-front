import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { ErrorState, Input, ListSkeleton, Select } from '@/shared/ui';
import { EXPENSE_FIRST, EXPENSE_MORE } from '../api/financeApi';
import { useExpensesQuery, useFinanceCategoriesQuery } from '../api/useFinanceQueries';
import { financePermissions } from '../permissions';
import type { ExpenseFilters, ExpenseRow, ExpenseState } from '../types';
import { ExpenseTotalCard, SalaryBanner } from './ExpenseCards';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { ExpenseTable } from './ExpenseTable';
import { PayablesStrip } from './PayablesStrip';
import { VoidExpenseDialog } from './VoidExpenseDialog';

/** Status filter in prototype order (P:9036): veriləcək · qismən · ödənilib · ləğv · köhnə qeyd. */
const STATES: ExpenseState[] = ['OWED', 'PARTIAL', 'PAID', 'VOID', 'RETRO'];
/** The prototype filter controls (P:1776-1789) on the shared control base: 12.5px, 8px 10px, 9px radius. */
const FILTER = 'min-h-0 w-auto rounded-control px-[10px] py-2 text-compact text-ink-2';
const EMPTY: ExpenseFilters = { q: '', state: null, categoryIds: '', from: '', to: '' };

/**
 * «Məsrəf» (FINANCE_SPEC 2.2, P:1706-1832): the year total, the salary banner, «Veriləcəklər», the filter bar and the
 * rows in two cards like the prototype since 13.07: «Ödəniləsilər» (still owed, oldest first; roles that pay) above
 * «Bütün məsrəflər» (newest first). Every figure, state and remaining amount is the backend's (AN-93, AN-94).
 */
export function ExpenseView({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { canWrite } = financePermissions(role);
  const [filters, setFilters] = useState<ExpenseFilters>(EMPTY);
  const [payableLimit, setPayableLimit] = useState(EXPENSE_FIRST);
  const [restLimit, setRestLimit] = useState(EXPENSE_FIRST);
  const [open, setOpen] = useState<ExpenseRow | null>(null);
  const [voiding, setVoiding] = useState<ExpenseRow | null>(null);
  const categories = useFinanceCategoriesQuery(farmId, 'EXPENSE');
  // Text and dates are asked once the typing stops (a date input fires on every partial year).
  const q = useDebouncedValue(filters.q.trim(), 300);
  const from = useDebouncedValue(filters.from, 300);
  const to = useDebouncedValue(filters.to, 300);
  const sent: ExpenseFilters = { ...filters, q, from, to };
  // Rows still to pay get their own card only for roles that pay every debt (`_cwCur`, P:9011); Menecer, who pays
  // wage rows only, and the readers see one list.
  const splits = canWrite;
  const payable = useExpensesQuery(farmId, 'PAYABLE', sent, payableLimit, { enabled: splits });
  const rest = useExpensesQuery(farmId, splits ? 'REST' : 'ALL', sent, restLimit);
  const isOn = Object.values(filters).some((value) => value !== '' && value !== null);

  const change = (patch: Partial<ExpenseFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPayableLimit(EXPENSE_FIRST);
    setRestLimit(EXPENSE_FIRST);
  };

  // «Bütün bağlar»: one option per name, carrying the category of every farm (`categoryId` comma list, AN-93).
  const names = [...new Set((categories.data ?? []).map((category) => category.name))];
  const options = names
    .map((name) => ({
      name,
      ids: (categories.data ?? [])
        .filter((category) => category.name === name)
        .map((category) => category.id)
        .join(','),
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name, 'az'));
  const count = rest.data?.matchedTotal ?? 0;

  return (
    <div className="flex flex-col gap-[14px]">
      <ExpenseTotalCard farmId={farmId} />
      <SalaryBanner farmId={farmId} canWrite={canWrite} />
      <PayablesStrip farmId={farmId} />
      {/* The prototype bar has its own 14px bottom margin on top of the gap (P:1774). */}
      <div className="mb-[14px] rounded-card border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="text"
            value={filters.q}
            onChange={(event) => change({ q: event.target.value })}
            aria-label={t('finance.expenses.searchLabel')}
            placeholder={t('finance.expenses.search')}
            className={cn(FILTER, 'min-w-[200px] flex-[2]')}
          />
          <Select
            value={filters.state ?? ''}
            onChange={(event) => {
              const value = event.target.value;
              change({ state: STATES.find((state) => state === value) ?? null });
            }}
            aria-label={t('finance.expenses.stateLabel')}
            className={cn(FILTER, 'min-w-[135px] flex-1')}
          >
            <option value="">{t('finance.expenses.stateAll')}</option>
            {STATES.map((state) => (
              <option key={state} value={state}>
                {t(`finance.expenses.states.${state}`)}
              </option>
            ))}
          </Select>
          <Select
            value={filters.categoryIds}
            onChange={(event) => change({ categoryIds: event.target.value })}
            aria-label={t('finance.expenses.categoryLabel')}
            className={cn(FILTER, 'min-w-[150px] flex-1')}
          >
            <option value="">{t('finance.expenses.categoryAll')}</option>
            {options.map((option) => (
              <option key={option.ids} value={option.ids}>
                {option.name}
              </option>
            ))}
          </Select>
          <Input
            type="date"
            value={filters.from}
            onChange={(event) => change({ from: event.target.value })}
            title={t('finance.expenses.from')}
            aria-label={t('finance.expenses.from')}
            className={FILTER}
          />
          <span aria-hidden className="flex-none text-label text-muted">
            —
          </span>
          <Input
            type="date"
            value={filters.to}
            onChange={(event) => change({ to: event.target.value })}
            title={t('finance.expenses.to')}
            aria-label={t('finance.expenses.to')}
            className={FILTER}
          />
          {isOn && (
            <>
              <span className="flex-none rounded-chip border border-brand-100 bg-brand-50 px-[10px] py-1.5 text-badge font-bold text-brand-700 tnum">
                {t('finance.expenses.results', { count })}
              </span>
              <button
                type="button"
                onClick={() => change(EMPTY)}
                className="flex-none rounded-control border border-border bg-surface px-3 py-[7px] text-label font-semibold text-ink-3 hover:bg-canvas pointer-coarse:min-h-11"
              >
                {t('finance.expenses.clear')}
              </button>
            </>
          )}
        </div>
      </div>
      {(payable.isError || rest.isError) && (
        <ErrorState
          error={payable.error ?? rest.error}
          onRetry={() => {
            void payable.refetch();
            void rest.refetch();
          }}
        />
      )}
      {(rest.isPending || (splits && payable.isPending)) && !rest.isError && (
        <ListSkeleton rows={6} />
      )}
      {splits && payable.data && payable.data.total > 0 && rest.data && (
        <ExpenseTable
          title={t('finance.expenses.payableGroup', { count: payable.data.total })}
          data={payable.data}
          isStale={payable.isPlaceholderData}
          onMore={() => setPayableLimit((limit) => limit + EXPENSE_MORE)}
          onOpen={setOpen}
          onVoid={setVoiding}
        />
      )}
      {/* Waits for «Ödəniləsilər» so the cards do not jump; a failed one does not hide the loaded list. */}
      {rest.data && (!splits || payable.data || payable.isError) && (
        <ExpenseTable
          title={t('finance.expenses.allGroup')}
          data={rest.data}
          isStale={rest.isPlaceholderData}
          onMore={() => setRestLimit((limit) => limit + EXPENSE_MORE)}
          onOpen={setOpen}
          onVoid={setVoiding}
        />
      )}
      {open && <ExpenseDetailDialog row={open} onClose={() => setOpen(null)} />}
      {voiding && <VoidExpenseDialog row={voiding} onClose={() => setVoiding(null)} />}
    </div>
  );
}
