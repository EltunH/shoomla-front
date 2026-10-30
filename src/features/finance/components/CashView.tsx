import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useCashAccountsQuery } from '../api/useFinanceQueries';
import { BalanceSections } from './BalanceSections';
import { CashbookCard } from './CashbookCard';
import { KassaCards } from './KassaCards';

/**
 * Tab «Kassa» (FINANCE_SPEC 2.3, sub-phases 17c-17d): section cards and the picked balance section, the kassa cards and
 * the cashbook.
 */
export function CashView({ farmId, canCount }: { farmId: string | null; canCount: boolean }) {
  const accounts = useCashAccountsQuery(farmId);
  return (
    <>
      <BalanceSections farmId={farmId} />
      {accounts.isError && (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      )}
      {accounts.isPending && <ListSkeleton rows={2} />}
      {accounts.data && <KassaCards accounts={accounts.data} canCount={canCount} />}
      <CashbookCard farmId={farmId} />
    </>
  );
}
