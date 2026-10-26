import { Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, EmptyState, ErrorState, ListSkeleton } from '@/shared/ui';
import type { usePartiesQuery } from '../api/usePartiesQuery';
import type { Party, PartyType } from '../types';
import { PartyCardList } from './PartyCardList';
import { PartyTable } from './PartyTable';

type PartyListProps = {
  type: PartyType;
  query: ReturnType<typeof usePartiesQuery>;
  isSearching: boolean;
  canWrite: boolean;
  onOpen: (party: Party) => void;
  onEdit: (party: Party) => void;
};

/** Loading, error and empty states, then table (desktop) or cards (phone), plus "load more". */
export function PartyList({ type, query, isSearching, canWrite, onOpen, onEdit }: PartyListProps) {
  const { t } = useTranslation();

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) {
    return (
      <div className="p-4">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const parties = query.data.pages.flatMap((page) => page.items);
  if (parties.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon={<Users aria-hidden className="size-[22px]" />}
          title={t(isSearching ? 'registry.noMatches' : 'registry.empty')}
        />
      </div>
    );
  }

  return (
    <>
      <div className="hidden md:block">
        <PartyTable
          type={type}
          parties={parties}
          canWrite={canWrite}
          onOpen={onOpen}
          onEdit={onEdit}
        />
      </div>
      <div className="md:hidden">
        <PartyCardList parties={parties} canWrite={canWrite} onOpen={onOpen} onEdit={onEdit} />
      </div>
      {query.hasNextPage && (
        <div className="flex justify-center border-t border-divider p-3">
          <Button
            variant="secondary"
            className="min-h-11"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {t('common.actions.loadMore')}
          </Button>
        </div>
      )}
    </>
  );
}
