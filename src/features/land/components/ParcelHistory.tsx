import { History } from 'lucide-react';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/shared/lib/format';
import { Button, Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelHistoryQuery } from '../api/useLandQueries';
import type { Parcel, ParcelHistoryEntry } from '../types';

const ACTION_KEYS = new Map<string, ParseKeys>([
  ['CREATED', 'land.history.actions.CREATED'],
  ['UPDATED', 'land.history.actions.UPDATED'],
  ['ARCHIVED', 'land.history.actions.ARCHIVED'],
  ['RESTORED', 'land.history.actions.RESTORED'],
]);

/**
 * «Tarixçə» from GET /history: land audit rows only. The prototype's merged timeline (plantings, losses, field work)
 * needs a backend feed (LAND_SPEC L-26).
 */
export function ParcelHistory({ parcel }: { parcel: Parcel }) {
  const { t } = useTranslation();
  const history = useParcelHistoryQuery(parcel.farmId, parcel.id);

  const actionTitle = (action: string) => {
    const key = ACTION_KEYS.get(action);
    // Unknown audit actions from a newer backend are shown as sent rather than hidden.
    return key ? t(key) : action;
  };

  return (
    <Card>
      <h2 className="flex items-center gap-2 border-b border-divider px-4 py-3 text-card-title font-bold text-ink">
        <History aria-hidden className="size-4 text-muted" />
        {t('land.history.title')}
      </h2>
      {history.isPending && <ListSkeleton rows={3} />}
      {history.isError && (
        <div className="p-4">
          <ErrorState error={history.error} onRetry={() => void history.refetch()} />
        </div>
      )}
      {history.isSuccess && (
        <HistoryRows
          entries={history.data.pages.flatMap((page) => page.items)}
          actionTitle={actionTitle}
          emptyText={t('land.history.empty')}
        />
      )}
      {history.hasNextPage && (
        <div className="flex justify-center border-t border-divider p-3">
          <Button
            variant="secondary"
            onClick={() => void history.fetchNextPage()}
            disabled={history.isFetchingNextPage}
          >
            {t('common.actions.loadMore')}
          </Button>
        </div>
      )}
    </Card>
  );
}

type HistoryRowsProps = {
  entries: ParcelHistoryEntry[];
  actionTitle: (action: string) => string;
  emptyText: string;
};

function HistoryRows({ entries, actionTitle, emptyText }: HistoryRowsProps) {
  if (entries.length === 0) return <p className="px-4 py-3 text-compact text-muted">{emptyText}</p>;
  return (
    <ul>
      {entries.map((entry) => (
        <li
          key={entry.id}
          className="flex items-center gap-3 border-t border-divider px-4 py-[10px] first:border-t-0"
        >
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-brand-600" />
          <span className="flex-1 text-body font-semibold text-ink-2">
            {actionTitle(entry.action)}
          </span>
          <span className="text-label text-muted">{entry.actorName}</span>
          <span className="text-label text-subtle tnum">{formatDate(entry.at)}</span>
        </li>
      ))}
    </ul>
  );
}
