import { useState } from 'react';
import { useAccess } from '@/features/farm-scope';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { EXPENSE_FIRST, EXPENSE_MORE } from '../api/financeApi';
import { useExpensesQuery, useFinanceCategoriesQuery } from '../api/useFinanceQueries';
import { financePermissions } from '../permissions';
import { EMPTY_FILTERS } from '../records';
import type { ExpenseFilters, ExpenseRow } from '../types';
import { ExpenseTotalCard, SalaryBanner } from './ExpenseCards';
import { ExpenseDetailDialog } from './ExpenseDetailDialog';
import { ExpenseTable } from './ExpenseTable';
import { PayablesStrip } from './PayablesStrip';
import { RecordFilterBar } from './RecordFilterBar';
import { VoidExpenseDialog } from './VoidExpenseDialog';

/**
 * «Məsrəf» (FINANCE_SPEC 2.2, P:1706-1832): the year total, the salary banner, «Veriləcəklər», the filter bar and the
 * rows in two cards like the prototype since 13.07: «Ödəniləsilər» (still owed, oldest first; roles that pay) above
 * «Bütün məsrəflər» (newest first). Every figure, state and remaining amount is the backend's (AN-93, AN-94).
 */
export function ExpenseView({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  // Paying and the salary calculation settle: an archived farm takes them (owner decision 6a).
  const { canSettle: canWrite } = financePermissions(useAccess());
  const [filters, setFilters] = useState<ExpenseFilters>(EMPTY_FILTERS);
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
      <RecordFilterBar
        filters={filters}
        onChange={change}
        categories={options}
        searchPlaceholder={t('finance.expenses.search')}
        searchLabel={t('finance.expenses.searchLabel')}
        searchClass="min-w-[200px]"
        stateClass="min-w-[135px]"
        categoryClass="min-w-[150px]"
        stateName={(state) => t(`finance.expenses.states.${state}`)}
        results={t('finance.expenses.results', { count })}
      />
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
