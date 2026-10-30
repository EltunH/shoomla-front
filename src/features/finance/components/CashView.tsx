import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useCashAccountsQuery } from '../api/useFinanceQueries';
import { CashbookCard } from './CashbookCard';
import { KassaCards } from './KassaCards';

/**
 * Tab «Kassa» (FINANCE_SPEC 2.3, sub-phase 17c): the kassa cards and the cashbook. The section cards and balance
 * sections above them («Bu gün», Alacaq / Verəcək) come with 17d.
 */
export function CashView({ farmId, canCount }: { farmId: string | null; canCount: boolean }) {
  const accounts = useCashAccountsQuery(farmId);
  return (
    <>
      {accounts.isError && (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      )}
      {accounts.isPending && <ListSkeleton rows={2} />}
      {accounts.data && <KassaCards accounts={accounts.data} canCount={canCount} />}
      <CashbookCard farmId={farmId} />
    </>
  );
}
