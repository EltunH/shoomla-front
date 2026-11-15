import { Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '@/shared/lib/format';
import { Button, EmptyState, ErrorState, ListSkeleton } from '@/shared/ui';
import type { usePartiesQuery } from '../api/usePartiesQuery';
import { compareCells, truncate } from '../partyFields';
import { useRegistrySortStore } from '../store/useRegistrySortStore';
import type { Party, PartyType } from '../types';
import { PartyCardList } from './PartyCardList';
import { PartyTable } from './PartyTable';

type PartyListProps = {
  type: PartyType;
  query: ReturnType<typeof usePartiesQuery>;
  isSearching: boolean;
  canWrite: boolean;
  /** The name as the row shows it: «{name} · {orchard}» in «Bütün bağlar» (P:9799). */
  nameOf: (party: Party) => string;
  onOpen: (party: Party) => void;
  onEdit: (party: Party) => void;
};

/** Loading, error and empty states, then table (desktop) or cards (phone), plus "load more". */
export function PartyList({
  type,
  query,
  isSearching,
  canWrite,
  nameOf,
  onOpen,
  onEdit,
}: PartyListProps) {
  const { t } = useTranslation();
  const { sort, setSort } = useRegistrySortStore();

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) {
    return (
      <div className="p-4">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const loaded = query.data.pages.flatMap((page) => page.items);
  // The text each column shows: the sort compares it like the prototype (P:10055-10059).
  const cellText: Record<string, (party: Party) => string> = {
    // The shown (cut) text, like the prototype's cell `v` (P:10055-10059).
    name: (party) => truncate(nameOf(party)),
    kind: (party) =>
      party.type === 'CUSTOMER'
        ? t(`registry.legalForm.${party.legalForm ?? 'none'}`)
        : truncate(party.category),
    phone: (party) => party.phone ?? '—',
    address: (party) => truncate(party.address),
    taxId: (party) => truncate(party.taxId),
    note: (party) => truncate(party.note),
    balance: (party) =>
      party.balance === undefined
        ? '—'
        : party.balance === null
          ? t('registry.balance.none')
          : formatMoney(party.balance),
    status: () => '',
  };
  const active = sort?.tab === type ? sort : null;
  const text = active ? cellText[active.column] : undefined;
  const parties = text
    ? loaded.toSorted((a, b) => (active?.dir === 'desc' ? -1 : 1) * compareCells(text(a), text(b)))
    : loaded;
  // Unsorted → asc → desc → off (P:9760).
  const onSort = (column: string) =>
    setSort(
      active?.column !== column
        ? { tab: type, column, dir: 'asc' }
        : active.dir === 'asc'
          ? { tab: type, column, dir: 'desc' }
          : null,
    );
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
          sort={active}
          onSort={onSort}
          canWrite={canWrite}
          nameOf={nameOf}
          onOpen={onOpen}
          onEdit={onEdit}
        />
      </div>
      <div className="md:hidden">
        <PartyCardList
          parties={parties}
          canWrite={canWrite}
          nameOf={nameOf}
          onOpen={onOpen}
          onEdit={onEdit}
        />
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
