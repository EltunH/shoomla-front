import { ChevronRight } from 'lucide-react';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelHistoryQuery } from '../api/useLandQueries';
import type { Parcel, ParcelHistoryEntry } from '../types';

const ACTION_KEYS = new Map<string, ParseKeys>([
  ['CREATED', 'land.history.actions.CREATED'],
  ['UPDATED', 'land.history.actions.UPDATED'],
  ['ARCHIVED', 'land.history.actions.ARCHIVED'],
  ['RESTORED', 'land.history.actions.RESTORED'],
]);

/**
 * «Tarixçə» inside the kvartal card, collapsed like the prototype (P:570-593). Land audit rows only: the merged
 * timeline with plantings, losses and field work needs a backend feed (LAND_SPEC L-26).
 */
export function ParcelHistory({ parcel }: { parcel: Parcel }) {
  const { t } = useTranslation();
  const history = useParcelHistoryQuery(parcel.farmId, parcel.id);
  const total = history.data?.pages[0]?.meta.total;

  const actionTitle = (action: string) => {
    const key = ACTION_KEYS.get(action);
    // Unknown audit actions from a newer backend are shown as sent rather than hidden.
    return key ? t(key) : action;
  };

  return (
    <details className="group -mt-px border-t border-divider pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-label font-semibold text-ink-3">
        <ChevronRight
          aria-hidden
          className="size-[13px] shrink-0 text-subtle transition-transform group-open:rotate-90 rtl:group-open:-rotate-90"
        />
        {t('land.history.title')}
        {total !== undefined && (
          <span className="text-[11px] font-normal text-subtle">
            {t('land.history.count', { count: total })}
          </span>
        )}
      </summary>
      <div className="mt-2">
        {history.isPending && <ListSkeleton rows={3} />}
        {history.isError && (
          <ErrorState error={history.error} onRetry={() => void history.refetch()} />
        )}
        {history.isSuccess && (
          <HistoryRows
            entries={history.data.pages.flatMap((page) => page.items)}
            actionTitle={actionTitle}
            emptyText={t('land.history.empty')}
          />
        )}
        {history.hasNextPage && (
          <div className="flex justify-center pt-2">
            <Button
              variant="secondary"
              onClick={() => void history.fetchNextPage()}
              disabled={history.isFetchingNextPage}
            >
              {t('common.actions.loadMore')}
            </Button>
          </div>
        )}
      </div>
    </details>
  );
}

type HistoryRowsProps = {
  entries: ParcelHistoryEntry[];
  actionTitle: (action: string) => string;
  emptyText: string;
};

function HistoryRows({ entries, actionTitle, emptyText }: HistoryRowsProps) {
  if (entries.length === 0) return <p className="py-2 text-compact text-muted">{emptyText}</p>;
  return (
    <ul>
      {entries.map((entry) => (
        <li
          key={entry.id}
          className="flex items-center gap-3 border-t border-divider py-[9px] first:border-t-0"
        >
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-brand-600" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-semibold text-ink-2">
              {actionTitle(entry.action)}
            </span>
            {/* The backend's change note under the title (P:625, AN-133). */}
            {entry.note && (
              <span className="mt-px block text-badge leading-[1.45] text-muted">{entry.note}</span>
            )}
          </span>
          <span className="text-label text-muted">{entry.actorName}</span>
          <span className="text-label text-subtle tnum">{formatDate(entry.at)}</span>
        </li>
      ))}
    </ul>
  );
}
