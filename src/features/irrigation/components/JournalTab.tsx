import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { ErrorState, ListSkeleton } from '@/shared/ui';
import {
  isFiltered,
  NO_FILTER,
  searchOf,
  useJournalQuery,
  useJournalSummaryQuery,
  type JournalFilter,
} from '../api/irrigationApi';
import { sumHoursText } from '../format';
import type { JournalRow as Row } from '../schemas';
import { JournalFilters } from './JournalFilters';
import { JournalRow } from './JournalRow';

type JournalTabProps = {
  farmId: string | null;
  farmIds: readonly string[];
  farmNames: Record<string, string>;
  filter: JournalFilter;
  onFilter: (next: Partial<JournalFilter>) => void;
  canWrite: boolean;
  onCancel: (row: Row, parcelName: string) => void;
};

// The dashed boxes of the empty and no-match texts (P:2461-2462).
const emptyBox =
  'rounded-card border border-dashed border-disabled bg-surface text-center text-body text-muted';

/**
 * «Jurnal» (P:2452-2471, P:10378-10439): the year line, the filter bar, the filter line, the rows of the module's logs
 * and the field-work water facts, pages of 30. Every count and sum is the backend's (`…/journal/summary`).
 */
export function JournalTab({
  farmId,
  farmIds,
  farmNames,
  filter,
  onFilter,
  canWrite,
  onCancel,
}: JournalTabProps) {
  const { t } = useTranslation();
  // The search goes to the backend after a pause; the field shows every key at once.
  const q = searchOf(useDebouncedValue(filter.q, 300));
  const asked = { ...filter, q };
  const filtered = isFiltered(asked);
  // The year line does not follow the filters (P:10438): the summary without them.
  const year = useJournalSummaryQuery(farmId, NO_FILTER);
  const sums = useJournalSummaryQuery(farmId, asked, filtered);
  const journal = useJournalQuery(farmId, asked);
  const rows = journal.data?.pages.flatMap((page) => page.items) ?? [];
  const total = journal.data?.pages.at(-1)?.meta.total ?? 0;
  // «Hələ suvarma yazılmayıb» only when the scope has no row at all (P:10437 `irJEmpty` reads the unfiltered list).
  const isEmptyFiltered = filtered && journal.isSuccess && rows.length === 0;
  const unfiltered = useJournalQuery(farmId, NO_FILTER, isEmptyFiltered);
  const scopeIsEmpty = filtered ? unfiltered.data?.pages[0]?.items.length === 0 : rows.length === 0;

  return (
    <>
      {year.data && (
        <div className="mb-3 text-body font-semibold text-ink-2 tabular-nums">
          {t('irrigation.journal.year', {
            year: year.data.year.year ?? '',
            count: year.data.year.count,
            hours: sumHoursText(year.data.year.hoursMilli),
          })}
        </div>
      )}
      <JournalFilters
        farmId={farmId}
        farmIds={farmIds}
        farmNames={farmNames}
        filter={filter}
        onChange={onFilter}
      />
      {filtered && sums.data && (
        // The « · {k} ləğv/gözləyən» part waits for the backend's counts (AN-318).
        <div className="-mt-1 mb-[10px] text-compact font-semibold text-brand-700 tabular-nums">
          {t('irrigation.journal.filtered', {
            count: sums.data.filtered.count,
            hours: sumHoursText(sums.data.filtered.hoursMilli),
          })}
        </div>
      )}
      {journal.isPending ? (
        <ListSkeleton />
      ) : journal.isError ? (
        <ErrorState error={journal.error} onRetry={() => void journal.refetch()} />
      ) : rows.length === 0 ? (
        filtered && unfiltered.isPending ? null : scopeIsEmpty ? (
          <div className={`${emptyBox} p-[30px]`}>{t('irrigation.journal.empty')}</div>
        ) : (
          <div className={`${emptyBox} p-6`}>{t('irrigation.journal.noMatch')}</div>
        )
      ) : (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <ul aria-label={t('irrigation.journal.list')}>
            {rows.map((row) => (
              <JournalRow
                key={`${row.source}-${row.id}`}
                row={row}
                canCancel={canWrite}
                onCancel={onCancel}
              />
            ))}
          </ul>
          {journal.hasNextPage && (
            <button
              type="button"
              disabled={journal.isFetchingNextPage}
              onClick={() => void journal.fetchNextPage()}
              className="min-h-11 w-full cursor-pointer border-t border-divider bg-canvas text-compact font-semibold text-ink-2"
            >
              {t('irrigation.journal.more', { rest: total - rows.length })}
            </button>
          )}
        </div>
      )}
    </>
  );
}
