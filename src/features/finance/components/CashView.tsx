import { useState } from 'react';
import { useCurrentUser } from '@/features/auth';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import { useCashAccountsQuery, useCashTotalQuery } from '../api/useFinanceQueries';
import type { InterFarmPair } from '../types';
import { BalanceSections } from './BalanceSections';
import { CashCountDialog } from './CashCountDialog';
import { CashbookCard } from './CashbookCard';
import { KassaCards, type KassaCard } from './KassaCards';

/**
 * Tab «Kassa» (FINANCE_SPEC 2.3, sub-phases 17c-17d): section cards and the picked balance section, the kassa cards and
 * the cashbook. The boxes are every box the user covers (`GET /v1/accounts/cash`); the cards are the farms of the
 * session in the header's scope, named from the session (the answer has no name), a farm without a row «—».
 */
export function CashView({
  farmId,
  canCount,
  onReturn,
}: {
  farmId: string | null;
  canCount: boolean;
  onReturn?: ((pair: InterFarmPair) => void) | undefined;
}) {
  const { farms } = useCurrentUser();
  const accounts = useCashAccountsQuery();
  const isAllFarms = farmId === null;
  const total = useCashTotalQuery(isAllFarms);
  const [counting, setCounting] = useState<KassaCard | null>(null);
  const cards = farms
    .filter((farm) => isAllFarms || farm.id === farmId)
    .map((farm) => ({
      farmId: farm.id,
      farmName: farm.name,
      box: accounts.data?.find((box) => box.farmId === farm.id) ?? null,
    }));
  return (
    <>
      <BalanceSections farmId={farmId} onReturn={onReturn} />
      {accounts.isError && (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      )}
      {accounts.isPending && <ListSkeleton rows={2} />}
      {accounts.data && (
        <KassaCards
          cards={cards}
          total={
            !isAllFarms
              ? undefined
              : total.data
                ? (total.data.cash ?? 'missing')
                : total.isError
                  ? 'missing'
                  : 'loading'
          }
          canCount={canCount}
          onCount={setCounting}
        />
      )}
      {counting && (
        <CashCountDialog
          farmId={counting.farmId}
          farmName={counting.farmName}
          balance={counting.box?.balance ?? null}
          onClose={() => setCounting(null)}
        />
      )}
      <CashbookCard farmId={farmId} />
    </>
  );
}
